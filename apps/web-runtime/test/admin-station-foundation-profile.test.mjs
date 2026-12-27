import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { hexToHsv, hsvToHex, inkFor, parseHex } from '../src/admin-station-colour-math.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';

// The store imports the schema package by name, which resolves to its build.
const { createFoundationProfileStore } = await import('../src/admin-station-foundation-profile.js');

const memory = () => { const items = new Map(); return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) }; };

/** One finished change, as the picker records it. */
const change = (store, name, value) => { const before = store.value(name); store.preview(name, value); store.commit(name, before); };

test('colour conversions read short and long HEX and round trip', () => {
  assert.equal(parseHex(' 754BF0 '), '#754bf0');
  assert.equal(parseHex('#fff'), '#ffffff');
  for (const value of ['', '#12', 'red', '#1234567']) assert.equal(parseHex(value), null);
  for (const hex of ['#000000', '#ffffff', '#0f62fe', '#f1c21b', '#24a148', '#da1e28', '#754bf0']) assert.equal(hsvToHex(hexToHsv(hex)), hex);
  assert.equal(inkFor('#ffffff'), 'black');
  assert.equal(inkFor('#f1c21b'), 'black');
  assert.equal(inkFor('#000000'), 'white');
  assert.equal(inkFor('#0f62fe'), 'white');
});

test('each colour has its own undo steps, and reset returns the WEX value', () => {
  const store = createFoundationProfileStore(null);
  change(store, 'accent', '#111111');
  change(store, 'accent', '#222222');
  change(store, 'black', '#333333');
  store.undo('accent');
  assert.equal(store.value('accent'), '#111111');
  assert.equal(store.value('black'), '#333333');
  store.reset('accent');
  assert.equal(store.value('accent'), null);
  assert.deepEqual(store.profile().colours, { black: '#333333' });
  store.undo('accent');
  assert.equal(store.value('accent'), '#111111');
  store.undo('accent');
  assert.equal(store.value('accent'), null);
  assert.equal(store.canUndo('accent'), false);
});

test('without a host adapter nothing is reported as saved or publishable', async () => {
  const store = createFoundationProfileStore(null);
  assert.equal(await store.save('accent'), 'unchanged');
  change(store, 'accent', '#754bf0');
  assert.equal(store.isDirty('accent'), true);
  assert.equal(store.isPublishable('accent'), false);
  assert.equal(await store.save('accent'), 'unsaved');
  assert.equal(await store.publish('accent'), 'unsaved');
});

const stored = (storage, key) => JSON.parse(storage.getItem(key)).colours;

test('save and publish write one colour record, and a new session reads them back', async () => {
  const storage = memory();
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  assert.equal(await store.save('accent'), 'unchanged');
  change(store, 'accent', '#754bf0');
  change(store, 'black', '#111111');
  assert.equal(await store.save('accent'), 'saved');
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile'), { accent: '#754bf0' });
  assert.equal(store.isDirty('accent'), false);
  assert.equal(store.isDirty('black'), true);
  assert.equal(store.isPublishable('accent'), true);
  assert.equal(await store.publish('accent'), 'published');
  assert.equal(store.isPublishable('accent'), false);
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile-published'), { accent: '#754bf0' });

  const next = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  await next.load();
  assert.deepEqual(next.profile(), { schema: 'wex-foundation-profile@1', colours: { accent: '#754bf0' } });
  assert.equal(next.isPublishable('accent'), false);
  next.reset('accent');
  assert.equal(next.isDirty('accent'), true);
  assert.equal(await next.publish('accent'), 'published');
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile'), {});
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile-published'), {});
});

test('an added swatch is its own record: undone, saved and published alone, and read back', async () => {
  const storage = memory();
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  const added = { id: 'a1', group: 'base', name: 'Brand', value: '#754bf0' };
  change(store, 'custom:a1', added);
  change(store, 'black', '#111111');
  assert.deepEqual(store.swatches('base'), [added]);
  assert.deepEqual(store.swatches('system'), []);
  assert.equal(await store.publish('custom:a1'), 'published');
  assert.deepEqual(JSON.parse(storage.getItem('wex-fixture-foundation-profile')), { schema: 'wex-foundation-profile@1', colours: {}, custom: [added] });
  assert.equal(store.isDirty('custom:a1'), false);
  assert.equal(store.isDirty('black'), true);
  change(store, 'custom:a1', { ...added, name: 'Brand 2' });
  assert.equal(store.isDirty('custom:a1'), true);
  store.undo('custom:a1');
  assert.equal(store.isDirty('custom:a1'), false);
  store.undo('custom:a1');
  assert.deepEqual(store.swatches('base'), []);

  const next = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  await next.load();
  assert.deepEqual(next.swatches('base'), [added]);
});

test('discard goes back to what was last saved, or to nothing when nothing was saved', async () => {
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(memory()));
  change(store, 'accent', '#754bf0');
  await store.save('accent');
  change(store, 'accent', '#111111');
  store.discard('accent');
  assert.equal(store.value('accent'), '#754bf0');
  assert.equal(store.isDirty('accent'), false);
  change(store, 'custom:a1', { id: 'a1', group: 'base', name: 'Draft', value: '#222222' });
  store.discard('custom:a1');
  assert.deepEqual(store.swatches('base'), []);
});

test('removing a swatch takes it from the saved and published profiles, and a rejected write keeps it', async () => {
  const storage = memory();
  const adapter = createTestFoundationProfileAdapter(storage);
  const store = createFoundationProfileStore(adapter);
  const kept = { id: 'a1', group: 'base', name: 'Kept', value: '#754bf0' };
  const gone = { id: 'b2', group: 'base', name: 'Gone', value: '#111111' };
  change(store, 'custom:a1', kept);
  change(store, 'custom:b2', gone);
  await store.publish('custom:a1');
  await store.publish('custom:b2');
  change(store, 'black', '#222222');
  assert.equal(await store.remove('custom:b2'), true);
  assert.deepEqual(store.swatches('base'), [kept]);
  assert.equal(store.canUndo('custom:b2'), false);
  for (const key of ['wex-fixture-foundation-profile', 'wex-fixture-foundation-profile-published']) {
    assert.deepEqual(JSON.parse(storage.getItem(key)), { schema: 'wex-foundation-profile@1', colours: {}, custom: [kept] });
  }

  const rejecting = createFoundationProfileStore(createTestFoundationProfileAdapter(storage, { fail: true }));
  await rejecting.load();
  assert.equal(await rejecting.remove('custom:a1'), false);
  assert.deepEqual(rejecting.swatches('base'), [kept]);

  // A swatch the host never held needs no write.
  change(rejecting, 'custom:c3', { ...gone, id: 'c3' });
  assert.equal(await rejecting.remove('custom:c3'), true);
});

test('a rejected write fails, and a profile that cannot be read is never overwritten', async () => {
  const rejecting = createFoundationProfileStore(createTestFoundationProfileAdapter(memory(), { fail: true }));
  change(rejecting, 'accent', '#754bf0');
  assert.equal(await rejecting.save('accent'), 'failed');
  assert.equal(await rejecting.publish('accent'), 'failed');
  assert.equal(rejecting.isDirty('accent'), true);
  let writes = 0;
  const write = async () => { writes += 1; return { persisted: true, revision: 1 }; };
  const unreadable = createFoundationProfileStore({ load: async () => { throw new Error('offline'); }, save: write, publish: write });
  change(unreadable, 'accent', '#754bf0');
  assert.equal(await unreadable.publish('accent'), 'failed');
  assert.equal(writes, 0);
});

test('the picker uses no inline CSS, and the profile never writes a token', async () => {
  const sources = await Promise.all([
    'admin-station-colour-picker.js', 'admin-station-colour-editor.js', 'admin-station-modal-editor.js', 'admin-station-colour-math.js', 'admin-station-foundation-profile.js', 'admin-station-foundation.js', 'admin-station-mode-handle.js',
  ].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));
  sources.forEach((source) => assert.doesNotMatch(source, /\.style\b|setProperty|setAttribute\('style'|innerHTML|adoptedStyleSheets|localStorage/));
  const css = await readFile(new URL('../src/admin-station-colour-picker.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|--wex-[a-z-]+:/i);
});

const settings = { 'heading-large': { desktop: { size: '48' } }, 'later-target': { all: { 'later-property': 'later' } } };

test('a version 2 record keeps its settings and its version when a colour is saved or published', async () => {
  const storage = memory();
  const [savedKey, publishedKey] = ['wex-fixture-foundation-profile', 'wex-fixture-foundation-profile-published'];
  storage.setItem(savedKey, JSON.stringify({ schema: 'wex-foundation-profile@2', colours: {}, settings }));
  storage.setItem(publishedKey, JSON.stringify({ schema: 'wex-foundation-profile@1', colours: {} }));
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  await store.load();
  change(store, 'accent', '#754bf0');
  assert.equal(await store.publish('accent'), 'published');
  assert.deepEqual(JSON.parse(storage.getItem(savedKey)), { schema: 'wex-foundation-profile@2', colours: { accent: '#754bf0' }, settings });
  // What was only saved is never published with a colour.
  assert.deepEqual(JSON.parse(storage.getItem(publishedKey)), { schema: 'wex-foundation-profile@1', colours: { accent: '#754bf0' } });
  assert.deepEqual(store.profile().settings, settings);
});

test('a version 2 record without settings stays version 2, and one never read is not written over', async () => {
  const storage = memory();
  const key = 'wex-fixture-foundation-profile';
  storage.setItem(key, JSON.stringify({ schema: 'wex-foundation-profile@2', colours: {} }));
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  change(store, 'accent', '#754bf0');
  assert.equal(await store.save('accent'), 'saved');
  assert.deepEqual(JSON.parse(storage.getItem(key)), { schema: 'wex-foundation-profile@2', colours: { accent: '#754bf0' } });
  const later = JSON.stringify({ schema: 'wex-foundation-profile@3', colours: {} });
  storage.setItem(key, later);
  const older = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  change(older, 'accent', '#111111');
  assert.equal(await older.save('accent'), 'failed');
  assert.equal(storage.getItem(key), later);
});

test('the Foundation page and the registration name the same types, and the fixtures\' settings are registered as they say', async () => {
  const { elementRegistration } = await import('../src/admin-station-element-registration.js');
  const { unregisteredInFoundation } = await import('@weerax/schemas');
  const source = await readFile(new URL('../src/admin-station-foundation.js', import.meta.url), 'utf8');
  const targets = elementRegistration.foundation;
  assert.equal(targets.length, 15);
  for (const { name, fixed } of targets) if (fixed) assert.ok(source.includes(`'${name}'`), name);
  const { records } = JSON.parse(await readFile(new URL('../../../docs/integration/foundation-profile-fixtures.json', import.meta.url), 'utf8'));
  for (const { name, accepted, registered = true, record } of records) if (accepted) assert.equal(unregisteredInFoundation(record, elementRegistration).length === 0, registered, name);
});
