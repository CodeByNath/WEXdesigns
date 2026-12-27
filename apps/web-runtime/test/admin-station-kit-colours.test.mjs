import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createFoundationProfileStore, swatchKey } from '../src/admin-station-foundation-profile.js';
import { createTemplateStore } from '../src/admin-station-template-configuration.js';
import { createTemplateWrapper } from '../src/admin-station-template-elements.js';
import { addedColoursIn } from '../src/admin-station-template-sent-colours.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { createKitFiles } from '../studio-workspace/kit-files.mjs';
import { kitColours, kitPlugin, kitTemplates } from '../studio-workspace/kit-plugin.mjs';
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
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(site), [first], VERSIONS);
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
  const alone = createFoundationProfileStore(null, [first], VERSIONS);
  await alone.load();
  assert.deepEqual(alone.swatches('base'), []);
});

test('taking one in stores only that colour, beside what the business has', async () => {
  const adapter = createTestFoundationProfileAdapter(storage());
  const own = colour('#112233', 'Reef', 'reef');
  await adapter.save(profile([own], { accent: '#445566' }));
  await adapter.publish(profile([], { accent: '#445566' }));
  const teal = colour('#038793', 'Teal', 'brand-teal');
  const store = createFoundationProfileStore(adapter, [first, teal], { ...VERSIONS, 'brand-teal': [teal] });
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
  const theirs = createFoundationProfileStore(changed, [newer], VERSIONS);
  await theirs.load();
  assert.equal(theirs.swatch(KEY).value, '#abcdef');
  await theirs.takeIn('publish', [KEY]);
  assert.deepEqual(await changed.load(), { profile: profile([colour('#abcdef')]), published: profile([colour('#abcdef')]) });

  const untouched = createTestFoundationProfileAdapter(storage());
  await untouched.save(profile([first]));
  await untouched.publish(profile([first]));
  const store = createFoundationProfileStore(untouched, [newer], VERSIONS);
  await store.load();
  assert.deepEqual(store.swatch(KEY), newer);
  assert.deepEqual((await untouched.load()).published, profile([first]));
  await store.takeIn('publish', [KEY]);
  assert.deepEqual(await untouched.load(), { profile: profile([newer]), published: profile([newer]) });
});

test('a Foundation that cannot be read or stored is never written over, and stops only what needs it', async () => {
  const broken = { ...createTestFoundationProfileAdapter(storage()), load: async () => { throw new Error('offline'); } };
  const store = createFoundationProfileStore(broken, [first], VERSIONS);
  assert.equal(await store.takeIn('save', [KEY]), false);
  assert.equal(await store.takeIn('save', [swatchKey('reef')]), true);
  assert.equal(await createFoundationProfileStore(createTestFoundationProfileAdapter(storage(), { fail: true }), [first], VERSIONS).takeIn('save', [KEY]), false);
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

test('a build sends the published added colours with their versions, and refuses what would change the website as a whole', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const files = createKitFiles(folder);
  assert.deepEqual(await kitColours(folder), { colours: [], versions: {} });
  await files.write('header', 'published', template());
  await files.writeFoundation('saved', profile([first]));
  await assert.rejects(kitTemplates(folder), /not published in the WEX Studio's Foundation/);
  await files.writeFoundation('published', profile([first]));
  await files.writeFoundation('published', profile([newer]));
  await files.writeFoundation('published', profile([newer]));
  assert.deepEqual(await kitColours(folder), { colours: [newer], versions: VERSIONS });
  assert.equal((await kitTemplates(folder)).length, 1);
  assert.ok((await kitPlugin(folder).load('/x/src/admin-station-template-kit.js')).endsWith(`export const KIT_COLOURS = ${JSON.stringify([newer])};\nexport const KIT_COLOUR_VERSIONS = ${JSON.stringify(VERSIONS)};\n`));
  await files.writeFoundation('published', profile([newer], { accent: '#000000' }));
  await assert.rejects(kitColours(folder), /root colour/);
  await files.writeFoundation('published', { ...profile([newer]), schema: 'wex-foundation-profile@2', settings: { paddings: { desktop: { padding: '8' } } } });
  await assert.rejects(kitColours(folder), /not sent yet/);
});
