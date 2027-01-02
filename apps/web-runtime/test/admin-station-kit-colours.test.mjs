import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createFoundationProfileStore, settingsKey, swatchKey } from '../src/admin-station-foundation-profile.js';
import { createTemplateStore } from '../src/admin-station-template-configuration.js';
import { createTemplateWrapper } from '../src/admin-station-template-elements.js';
import { addedColoursIn } from '../src/admin-station-template-sent-colours.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { createKitFiles } from '../studio-workspace/kit-files.mjs';
import { kitFoundation, kitPlugin, kitTemplates } from '../studio-workspace/kit-plugin.mjs';
import { document, element } from './template-test-dom.mjs';

const colour = (value, name = 'Pink', id = 'brand-pink') => ({ id, group: 'base', name, value });
const first = colour('#ff2781');
const newer = colour('#ff2d69');
const VERSIONS = { 'brand-pink': [first, newer] };
const KEY = swatchKey('brand-pink');
const profile = (custom, colours = {}) => ({ schema: 'wex-foundation-profile@1', colours, ...(custom.length ? { custom } : {}) });
const storage = () => { const held = new Map(); return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } }; };
const template = (code = 'added-brand-pink') => ({ schema: 'wex-template-configuration@2', id: 'header', kind: 'header', roots: [{
  id: 'el-aaaaaaaaaaaaaaaa', type: 'div', settings: { desktop: { background: 'dark' } }, children: [
    { id: 'el-bbbbbbbbbbbbbbbb', type: 'div', settings: { desktop: { background: code }, mobile: { background: code } }, children: [] }] }] });

test('a sent colour is a draft: offered, never written by looking, and no root colour is touched', async () => {
  const site = storage();
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(site), { custom: [first] }, { custom: VERSIONS });
  assert.equal(await store.load(), true);
  assert.deepEqual(store.swatches('base'), [first]);
  assert.deepEqual([store.isKept(KEY), store.isDirty(KEY)], [true, true]);
  assert.deepEqual(store.profile().colours, {});
  assert.equal(site.held.size, 0);
  // A change to it goes back to what was sent.
  store.preview(KEY, colour('#000000'));
  store.commit(KEY, first);
  store.discard(KEY);
  assert.deepEqual(store.swatch(KEY), first);
  // Without a host there is nothing to send to.
  const alone = createFoundationProfileStore(null, { custom: [first] }, { custom: VERSIONS });
  await alone.load();
  assert.deepEqual(alone.swatches('base'), []);
});

test('taking one in stores only that colour, beside what the business has', async () => {
  const adapter = createTestFoundationProfileAdapter(storage());
  const own = colour('#112233', 'Reef', 'reef');
  await adapter.save(profile([own], { accent: '#445566' }));
  await adapter.publish(profile([], { accent: '#445566' }));
  const teal = colour('#038793', 'Teal', 'brand-teal');
  const store = createFoundationProfileStore(adapter, { custom: [first, teal] }, { custom: { ...VERSIONS, 'brand-teal': [teal] } });
  assert.equal(await store.takeIn('save', [KEY, swatchKey('reef')]), true);
  assert.deepEqual(await adapter.load(), { profile: profile([own, first], { accent: '#445566' }), published: profile([], { accent: '#445566' }) });
  assert.equal(await store.takeIn('publish', [KEY, swatchKey('reef')]), true);
  // The business's own colour was not asked to be published.
  assert.deepEqual((await adapter.load()).published, profile([first], { accent: '#445566' }));
  assert.equal(store.isDirty(swatchKey('brand-teal')), true);
});

test('the business\'s own value always wins; one it never changed follows WEX\'s newer one', async () => {
  const changed = createTestFoundationProfileAdapter(storage());
  await changed.save(profile([colour('#abcdef')]));
  const theirs = createFoundationProfileStore(changed, { custom: [newer] }, { custom: VERSIONS });
  await theirs.load();
  assert.equal(theirs.swatch(KEY).value, '#abcdef');
  await theirs.takeIn('publish', [KEY]);
  assert.deepEqual(await changed.load(), { profile: profile([colour('#abcdef')]), published: profile([colour('#abcdef')]) });

  const untouched = createTestFoundationProfileAdapter(storage());
  await untouched.save(profile([first]));
  await untouched.publish(profile([first]));
  const store = createFoundationProfileStore(untouched, { custom: [newer] }, { custom: VERSIONS });
  await store.load();
  assert.deepEqual(store.swatch(KEY), newer);
  assert.deepEqual((await untouched.load()).published, profile([first]));
  await store.takeIn('publish', [KEY]);
  assert.deepEqual(await untouched.load(), { profile: profile([newer]), published: profile([newer]) });
});

test('a Foundation that cannot be read or stored is never written over, and stops only what needs it', async () => {
  const broken = { ...createTestFoundationProfileAdapter(storage()), load: async () => { throw new Error('offline'); } };
  const store = createFoundationProfileStore(broken, { custom: [first] }, { custom: VERSIONS });
  assert.equal(await store.takeIn('save', [KEY]), false);
  assert.equal(await store.takeIn('save', [swatchKey('reef')]), true);
  assert.equal(await createFoundationProfileStore(createTestFoundationProfileAdapter(storage(), { fail: true }), { custom: [first] }, { custom: VERSIONS }).takeIn('save', [KEY]), false);
});

test('a template is stored only after the colours it uses', async () => {
  assert.deepEqual(addedColoursIn(template()), ['brand-pink']);
  assert.deepEqual(addedColoursIn(template('accent')), []);
  const adapter = createTestTemplateAdapter(storage());
  const open = async (keep) => {
    const editor = element({ 'data-admin-template-editor': '', 'data-template-id': 'header', 'data-template-kind': 'header' });
    editor.append(createTemplateWrapper(document, 'Header'));
    const store = createTemplateStore(editor, adapter, template(), [], keep);
    await store.load();
    return store;
  };
  assert.deepEqual(await (await open(async () => false)).persist('publish'), { ok: false, error: 'persistence-failed' });
  assert.deepEqual(await adapter.load('header'), { template: null, published: null });
  const asked = [];
  const store = await open(async (action, given) => { asked.push([action, addedColoursIn(given), (await adapter.load('header')).template]); return true; });
  assert.equal((await store.persist('publish')).ok, true);
  assert.deepEqual(asked, [['publish', ['brand-pink'], null]]);
});

const HEADING = settingsKey('heading-large');
const [bold, light] = [{ desktop: { weight: 'semibold' } }, { desktop: { weight: 'light' } }];
const second = (settings, colours = {}) => ({ schema: 'wex-foundation-profile@2', colours, ...(settings ? { settings } : {}) });

test('base colours and settings arrive as drafts, each by itself, and only their own Save and Publish store them', async () => {
  const adapter = createTestFoundationProfileAdapter(storage());
  await adapter.save(profile([], { black: '#101010' }));
  const kit = { colours: { accent: '#ff2781', black: '#000011' }, custom: [first], settings: { 'heading-large': bold } };
  const versions = { colours: { accent: ['#ff2781'], black: ['#000011'] }, custom: VERSIONS, settings: { 'heading-large': [bold] } };
  const store = createFoundationProfileStore(adapter, kit, versions);
  await store.load();
  assert.deepEqual([store.value('accent'), store.value('black'), store.settings('heading-large')], ['#ff2781', '#101010', bold]);
  assert.deepEqual([store.isDirty('accent'), store.isPublishable(HEADING), store.isDirty('black')], [true, true, false]);
  assert.deepEqual(await adapter.load(), { profile: profile([], { black: '#101010' }), published: null });
  // A template takes along the added colours it uses, never what would change the whole website.
  await store.takeIn('publish', [KEY]);
  assert.deepEqual((await adapter.load()).published, profile([first]));
  assert.equal(await store.publish(HEADING), 'published');
  assert.deepEqual((await adapter.load()).published, { ...second({ 'heading-large': bold }), custom: [first] });
  // A change goes back to what was sent.
  store.preview('accent', '#123456');
  store.commit('accent', '#ff2781');
  store.discard('accent');
  assert.equal(store.value('accent'), '#ff2781');
});

test('a newer base colour or setting takes the place of an untouched one only, and one WEX put back goes back', async () => {
  const versions = { colours: { accent: ['#ff2781', '#ff2d69'] }, settings: { 'heading-large': [bold, light] } };
  const open = async (settings, accent, kit) => {
    const adapter = createTestFoundationProfileAdapter(storage());
    await adapter.save(second(settings, { accent }));
    await adapter.publish(second(settings, { accent }));
    const store = createFoundationProfileStore(adapter, kit, versions);
    await store.load();
    return { adapter, store };
  };
  const newest = { colours: { accent: '#ff2d69' }, settings: { 'heading-large': light } };
  const untouched = await open({ 'heading-large': bold }, '#ff2781', newest);
  assert.deepEqual([untouched.store.value('accent'), untouched.store.settings('heading-large')], ['#ff2d69', light]);
  const own = { ...bold, mobile: { weight: 'light' } };
  const changed = await open({ 'heading-large': own }, '#abcdef', newest);
  assert.deepEqual([changed.store.value('accent'), changed.store.settings('heading-large')], ['#abcdef', own]);

  const back = await open({ 'heading-large': bold }, '#ff2781', {});
  assert.deepEqual([back.store.value('accent'), back.store.settings('heading-large'), back.store.isDirty('accent')], [null, null, true]);
  back.store.preview('accent', '#123456');
  back.store.commit('accent', null);
  back.store.discard('accent');
  assert.equal(back.store.value('accent'), null);
  assert.deepEqual((await back.adapter.load()).published, second({ 'heading-large': bold }, { accent: '#ff2781' }));
  assert.equal(await back.store.publish('accent', HEADING), 'published');
  assert.deepEqual(await back.adapter.load(), { profile: second(), published: second() });
  const kept = await open({ 'heading-large': own }, '#abcdef', {});
  assert.deepEqual([kept.store.value('accent'), kept.store.settings('heading-large')], ['#abcdef', own]);
  // A business that never had one is offered nothing.
  const none = createFoundationProfileStore(createTestFoundationProfileAdapter(storage()), {}, versions);
  await none.load();
  assert.deepEqual([none.value('accent'), none.isDirty('accent'), none.isPublishable(HEADING)], [null, false, false]);
});

test('a build sends the published Foundation with every version of it, and refuses one the WEX Studio did not publish', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  const folder = join(root, 'test');
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = createKitFiles(folder);
  const none = { colours: {}, custom: [], settings: {} };
  assert.deepEqual(await kitFoundation(folder), { foundation: none, versions: { colours: {}, custom: {}, settings: {} } });
  await files.write('header', 'published', template());
  await files.writeFoundation('saved', profile([first]));
  await assert.rejects(kitTemplates(folder), /not published in the WEX Studio's Foundation/);
  await files.writeFoundation('published', profile([first]));
  await files.writeFoundation('published', profile([newer]));
  await files.writeFoundation('published', profile([newer]));
  assert.deepEqual(await kitFoundation(folder), { foundation: { ...none, custom: [newer] }, versions: { colours: {}, custom: VERSIONS, settings: {} } });
  assert.equal((await kitTemplates(folder)).length, 1);

  await files.writeFoundation('published', { ...profile([newer], { accent: '#000000' }), schema: 'wex-foundation-profile@2', settings: { 'heading-large': bold } });
  const versions = { colours: { accent: ['#000000'] }, settings: { 'heading-large': [bold] }, custom: VERSIONS };
  const foundation = { colours: { accent: '#000000' }, custom: [newer], settings: { 'heading-large': bold } };
  assert.deepEqual(await kitFoundation(folder), { foundation, versions });
  const { KIT_FOUNDATION, KIT_FOUNDATION_VERSIONS } = await import(`data:text/javascript,${encodeURIComponent(await kitPlugin(folder).load('/x/src/admin-station-template-kit.js'))}`);
  assert.deepEqual([KIT_FOUNDATION, KIT_FOUNDATION_VERSIONS], [foundation, versions]);

  // Put back to the WEX value: no longer in the kit, and its versions stay.
  await files.writeFoundation('published', profile([newer]));
  assert.deepEqual(await kitFoundation(folder), { foundation: { ...none, custom: [newer] }, versions });

  const byHand = (record) => writeFile(join(folder, 'foundation.published.json'), JSON.stringify(record));
  await byHand(profile([newer], { accent: '#010101' }));
  await assert.rejects(kitFoundation(folder), /accent, which was not published/);
  await byHand(second({ 'heading-large': { desktop: { weight: 'heaviest' } } }));
  await assert.rejects(kitFoundation(folder), /not registered/);
});
