import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createFoundationProfileStore, settingsKey } from '../src/admin-station-foundation-profile.js';
import { targetsOfRow, withSetting } from '../src/admin-station-foundation-settings.js';
import { foundationProperties, foundationTargets, foundationValues, settingOnDevice } from '../src/admin-station-foundation-values.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';

const [SAVED, PUBLISHED] = ['wex-fixture-foundation-profile', 'wex-fixture-foundation-profile-published'];
const memory = () => { const held = new Map(); return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } }; };
const stored = (storage, key) => JSON.parse(storage.getItem(key));
function choose(store, target, device, property, code) {
  const before = store.settings(target);
  store.preview(settingsKey(target), withSetting(before, device, property, code));
  store.commit(settingsKey(target), before);
}

test('each row sets what the registration names; the others stay unconnected', () => {
  const ids = (name) => targetsOfRow(name).map(({ id }) => id);
  assert.deepEqual(ids('Heading Large'), ['heading-large']);
  assert.deepEqual(ids('Paddings'), ['main-wrapper', 'div']);
  assert.deepEqual(ids('Gaps'), ['items']);
  for (const name of ['IBM Plex Sans', 'Content Width', 'Border', 'Break Points']) assert.deepEqual(ids(name), [], name);
  const weights = (id) => foundationProperties(foundationTargets.find((target) => target.id === id)).find((property) => property.id === 'weight').choices.map(({ code }) => code);
  assert.deepEqual([weights('heading-large'), weights('navigation-small'), weights('body-large')], [['light', 'regular', 'semibold'], ['semibold'], ['light', 'regular']]);
});

test('a choice is kept for its device and leaves no empty level; what is not registered here stays', () => {
  const later = { all: { later: 'x' } };
  assert.deepEqual(withSetting(later, 'mobile', 'size', '32'), { ...later, mobile: { size: '32' } });
  assert.deepEqual(withSetting({ ...later, mobile: { size: '32' } }, 'mobile', 'size', null), later);
  assert.equal(withSetting({ desktop: { padding: '8' } }, 'desktop', 'padding', null), null);
  assert.equal(withSetting(null, 'desktop', 'padding', null), null);
});

test('a smaller device follows the wider ones, and what is not registered draws nothing', () => {
  const held = { desktop: { size: '48' }, mobile: { size: '32' } };
  assert.deepEqual(settingOnDevice(held, 'size', 'tablet'), { value: '48', from: 'desktop' });
  assert.deepEqual(settingOnDevice(held, 'size', 'mobile'), { value: '32', from: 'mobile' });
  const drawn = (settings, device = 'desktop') => foundationValues(settings, device).filter(([, value]) => value);
  assert.deepEqual(drawn({ 'heading-large': held }, 'tablet'), [['heading-large-size', 'var(--wex-type-size-48)'], ['heading-large-line-height', 'normal']]);
  assert.deepEqual(drawn({ later: { desktop: { size: '48' } }, 'body-large': { desktop: { weight: 'semibold', size: '47' } } }), []);
  assert.deepEqual(drawn({ div: { desktop: { padding: '0' } } }), [['div-padding', '0px']]);
  // 0 is the one choice without a token.
  for (const target of foundationTargets) for (const { choices } of foundationProperties(target)) for (const { code, token } of choices) assert.ok(token || code === '0', `${target.id} ${code}`);
});

test('settings are saved and published on their own, as version 2, and stay it when the last is taken back', async () => {
  const storage = memory();
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  store.preview('accent', '#754bf0');
  choose(store, 'heading-large', 'desktop', 'size', '48');
  assert.equal(await store.save(settingsKey('heading-large')), 'saved');
  assert.deepEqual(stored(storage, SAVED), { schema: 'wex-foundation-profile@2', colours: {}, settings: { 'heading-large': { desktop: { size: '48' } } } });
  assert.equal(storage.getItem(PUBLISHED), null);
  assert.equal(await store.publish(settingsKey('heading-large')), 'published');
  store.reset(settingsKey('heading-large'));
  assert.equal(await store.publish(settingsKey('heading-large')), 'published');
  for (const key of [SAVED, PUBLISHED]) assert.deepEqual(stored(storage, key), { schema: 'wex-foundation-profile@2', colours: {} });
  // A profile without any is still version 1.
  const plain = memory();
  const colours = createFoundationProfileStore(createTestFoundationProfileAdapter(plain));
  colours.preview('accent', '#754bf0');
  await colours.save('accent');
  assert.equal(stored(plain, SAVED).schema, 'wex-foundation-profile@1');
});

test('the targets of one row are written together, undone last first, and reset as one step', async () => {
  const storage = memory();
  const adapter = createTestFoundationProfileAdapter(storage);
  let writes = 0;
  const store = createFoundationProfileStore({ ...adapter, save: (profile) => { writes += 1; return adapter.save(profile); } });
  const [main, div] = [settingsKey('main-wrapper'), settingsKey('div')];
  choose(store, 'main-wrapper', 'desktop', 'padding', '16');
  choose(store, 'div', 'mobile', 'padding', '4');
  assert.ok(store.lastStep(div) > store.lastStep(main));
  assert.equal(await store.save(main, div), 'saved');
  assert.equal(writes, 1);
  assert.deepEqual(stored(storage, SAVED).settings, { 'main-wrapper': { desktop: { padding: '16' } }, div: { mobile: { padding: '4' } } });
  store.reset(main, div);
  assert.equal(store.lastStep(main), store.lastStep(div));
  assert.deepEqual([store.settings('main-wrapper'), store.settings('div')], [null, null]);
  store.undo(main); store.undo(div);
  assert.deepEqual([store.isDirty(main), store.isDirty(div)], [false, false]);
  choose(store, 'div', 'mobile', 'padding', '8');
  store.discard(div);
  assert.deepEqual(store.settings('div'), { mobile: { padding: '4' } });
});

test('a write the host refuses keeps the settings unsaved, and the same choices in another order are no change', async () => {
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(memory(), { fail: true }));
  choose(store, 'items', 'desktop', 'row-gap', '4');
  assert.equal(await store.publish(settingsKey('items')), 'failed');
  assert.equal(store.isDirty(settingsKey('items')), true);
  store.preview(settingsKey('items'), { desktop: { 'row-gap': '4', 'column-gap': '8' } });
  store.commit(settingsKey('items'), { desktop: { 'column-gap': '8', 'row-gap': '4' } });
  store.undo(settingsKey('items'));
  assert.equal(store.canUndo(settingsKey('items')), false);
});

test('the settings open in the Modal with the shared section, rows and controls, and never write a token', () => {
  const source = readFileSync(new URL('../src/admin-station-foundation-settings.js', import.meta.url), 'utf8');
  assert.match(source, /openAdminModalEditor\(shell, \{ owner: `foundation-settings-\$\{name\}`/);
  assert.match(source, /createPropertyControl\(document, property,/);
  assert.match(source, /createSection\(document, title,/);
  assert.doesNotMatch(source, /\.style\b|setProperty|innerHTML|createElement\('(?:input|select|button)'\)/);
});
