import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { setMediaAdapter } from '../src/admin-station-media-state.js';
import { createTemplateStore, readTemplate, setTemplateAdapter } from '../src/admin-station-template-configuration.js';
import { addTemplateElement, createTemplateWrapper } from '../src/admin-station-template-elements.js';
import { KIT_TEMPLATES } from '../src/admin-station-template-kit.js';
import { createTemplateLibrary } from '../src/admin-station-template-library.js';
import { sentMediaOf } from '../src/admin-station-template-sent-media.js';
import { templateDigest } from '../src/admin-station-template-versions.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { createKitFiles } from '../studio-workspace/kit-files.mjs';
import { kitPlugin, kitTemplates } from '../studio-workspace/kit-plugin.mjs';
import { document, element } from './template-test-dom.mjs';

const ID = 'header-el-bbbbbbbbbbbbbbbb';
const template = (id = ID, words = 'Scuba Diving', settings = {}) => ({
  schema: 'wex-template-configuration@2', id, kind: 'header', ...(id === 'header' ? {} : { name: 'Main header' }),
  roots: [{ id: 'el-aaaaaaaaaaaaaaaa', type: 'div', settings: {}, children: [
    { id: 'el-cccccccccccccccc', type: 'image', settings: {}, children: [] },
    { id: 'el-dddddddddddddddd', type: 'text', content: { kind: 'static', text: words }, settings, children: [] },
  ] }],
});
function storage() {
  const held = new Map();
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
}
/** An editor as it opens, blank. */
function opened(id = ID) {
  const editor = element({ 'data-admin-template-editor': '', 'data-template-id': id, 'data-template-kind': 'header', ...(id === 'header' ? {} : { 'data-template-title': 'Main header' }) });
  editor.append(createTemplateWrapper(document, 'Header'));
  return editor;
}
const words = (editor) => readTemplate(editor).roots[0].children.find(({ type }) => type === 'text')?.content.text;
const shellWith = (adapter) => { const shell = {}; setTemplateAdapter(shell, adapter); return shell; };

test('a sent template is a draft: shown, and stored only by Save or Publish', async () => {
  const site = storage();
  const adapter = createTestTemplateAdapter(site);
  const library = createTemplateLibrary(shellWith(adapter), [template()]);
  await library.load();
  assert.deepEqual(library.templates('header').map(({ name }) => name), ['Main header']);
  assert.equal(library.isStored(ID), false);
  const editor = opened();
  const store = createTemplateStore(editor, adapter, template());
  assert.equal(await store.load(), true);
  assert.deepEqual(readTemplate(editor), template());
  const { saveable, publishable, changed } = store.state();
  assert.deepEqual({ saveable, publishable, changed }, { saveable: false, publishable: true, changed: false });
  // Looking at it wrote nothing.
  assert.equal(site.held.size, 0);
  const result = await store.persist('publish');
  assert.equal(result.ok, true);
  assert.deepEqual(await adapter.load(ID), { template: template(), published: template() });
});

test('what the business saved always wins, and a newer one from WEX changes nothing of it', async () => {
  const adapter = createTestTemplateAdapter(storage());
  await adapter.save(template(ID, 'Our own words'));
  const newer = template(ID, 'Newer from WEX');
  const library = createTemplateLibrary(shellWith(adapter), [newer]);
  await library.load();
  assert.equal(library.templates('header').length, 1);
  assert.equal(library.find(ID).roots[0].children[1].content.text, 'Our own words');
  const editor = opened();
  await createTemplateStore(editor, adapter, newer).load();
  assert.equal(words(editor), 'Our own words');
  // Deleted there, it is what WEX sent again.
  assert.equal(await library.remove(ID), true);
  assert.equal(library.find(ID), newer);
  assert.equal(library.isStored(ID), false);
});

test('Discard goes back to what was sent, a new name is kept, and work already begun is not replaced', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const editor = opened();
  const store = createTemplateStore(editor, adapter, template());
  await store.load();
  addTemplateElement(editor.children[0], 'text', 'Text');
  assert.equal(store.state().saveable, true);
  store.discard();
  assert.deepEqual(readTemplate(editor), template());
  store.rename('Our header');
  assert.equal(store.state().saveable, false);

  const begun = opened('header');
  addTemplateElement(begun.children[0], 'text', 'Text');
  const own = createTemplateStore(begun, adapter, template('header'));
  assert.equal(await own.load(), true);
  assert.equal(readTemplate(begun).roots[0].children.length, 1);
  assert.equal((await own.persist('save')).ok, true);
});

test('a template that cannot be read is never replaced by the one sent', async () => {
  const adapter = { ...createTestTemplateAdapter(storage()), load: async () => { throw new Error('offline'); } };
  const editor = opened();
  const store = createTemplateStore(editor, adapter, template());
  assert.equal(await store.load(), false);
  assert.equal(words(editor), undefined);
  assert.deepEqual(await store.persist('publish'), { ok: false, error: 'not-loaded' });
});

test('a build sends what is published in the WEX Studio, checked, and nothing that is only saved', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  const folder = join(root, 'test');
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.deepEqual(await kitTemplates(folder), []);
  const files = createKitFiles(folder);
  await files.write(ID, 'saved', template());
  assert.deepEqual(await kitTemplates(folder), []);
  await files.write(ID, 'published', template());
  await files.write(ID, 'saved', template(ID, 'Not ready'));
  assert.deepEqual(await kitTemplates(folder), [template()]);
  const plugin = kitPlugin(folder);
  assert.equal(await plugin.load('/x/src/other.js'), null);
  const built = await import(`data:text/javascript,${encodeURIComponent(await plugin.load('/x/src/admin-station-template-kit.js'))}`);
  assert.deepEqual({ ...built }, { KIT_TEMPLATES: [template()], KIT_VERSIONS: { [ID]: [await templateDigest(template())] }, KIT_CONDITIONS: {},
    KIT_FOUNDATION: { colours: {}, custom: [], settings: {} }, KIT_FOUNDATION_VERSIONS: { colours: {}, settings: {}, custom: {} } });
  // The source itself has none.
  assert.deepEqual(KIT_TEMPLATES, []);

  await files.write(ID, 'published', template(ID, 'x', { desktop: { 'text-color': 'added-reef' } }));
  await assert.rejects(kitTemplates(folder), /not published in the WEX Studio's Foundation/);
  await files.write(ID, 'published', template(ID, 'x', { desktop: { 'text-color': 'no-such' } }));
  await assert.rejects(kitTemplates(folder), /not registered/);
  await writeFile(join(folder, `templates/${ID}.published.json`), JSON.stringify(template('header')));
  await assert.rejects(kitTemplates(folder), /another template/);
});

test('a name given to a website part\'s own record is there when it is opened again', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const named = { ...template('header'), name: 'Main header' };
  await adapter.save(named);
  const editor = opened('header');
  const store = createTemplateStore(editor, adapter);
  await store.load();
  assert.deepEqual(readTemplate(editor), named);
  assert.equal(editor.children[0].getAttribute('data-field-label'), 'Main header');
  assert.equal(store.state().changed, false);
});

/** WEX's first version, its newer one, and the digests of both. */
const first = template();
const newer = template(ID, 'Newer from WEX');
const versions = async () => [await templateDigest(first), await templateDigest(newer)];
const libraryOf = async (adapter, sent = newer) => {
  const library = createTemplateLibrary(shellWith(adapter), [sent], { [ID]: await versions() });
  await library.load();
  return library;
};

test('a business that changed nothing sees the newer version as a draft, and its website keeps the old one until it publishes', async () => {
  const adapter = createTestTemplateAdapter(storage());
  await adapter.save(first);
  await adapter.publish(first);
  const library = await libraryOf(adapter);
  assert.deepEqual(library.templates('header'), [newer]);
  assert.equal(library.isStored(ID), true);
  assert.equal(library.differsFromSent(ID), false);
  const editor = opened();
  const store = createTemplateStore(editor, adapter, newer, await versions());
  await store.load();
  assert.equal(words(editor), 'Newer from WEX');
  const { saveable, publishable, changed } = store.state();
  assert.deepEqual({ saveable, publishable, changed }, { saveable: false, publishable: true, changed: false });
  assert.deepEqual(await adapter.load(ID), { template: first, published: first });
  // Discard goes back to the newer one, not to the one it replaces.
  addTemplateElement(editor.children[0], 'text', 'Text');
  store.discard();
  assert.deepEqual(readTemplate(editor), newer);
  assert.equal((await store.persist('publish')).ok, true);
  assert.deepEqual(await adapter.load(ID), { template: newer, published: newer });
  assert.equal(store.state().publishable, false);
});

test('the order in which a host gives the keys back does not make a version the business\'s own', async () => {
  const turned = (value) => (Array.isArray(value) ? value.map(turned) : typeof value === 'object' && value !== null
    ? Object.fromEntries(Object.entries(value).reverse().map(([key, held]) => [key, turned(held)])) : value);
  const adapter = createTestTemplateAdapter(storage());
  await adapter.save(turned(first));
  assert.deepEqual((await libraryOf(adapter)).find(ID), newer);
});

test('a business that changed its copy keeps it, may take WEX\'s, and can go back until it saves', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const own = { ...template(ID, 'Our own words'), name: 'Our header' };
  await adapter.save(own);
  await adapter.publish(own);
  const library = await libraryOf(adapter);
  assert.deepEqual(library.find(ID), own);
  assert.equal(library.differsFromSent(ID), true);
  const editor = opened();
  const store = createTemplateStore(editor, adapter, newer, await versions());
  // Not before the business's own is there to go back to.
  store.takeSent();
  assert.equal(words(editor), undefined);
  await store.load();
  assert.equal(words(editor), 'Our own words');
  store.takeSent();
  assert.deepEqual(readTemplate(editor), newer);
  assert.equal(store.state().changed, true);
  assert.deepEqual(await adapter.load(ID), { template: own, published: own });
  store.discard();
  assert.deepEqual(readTemplate(editor), own);
  assert.equal(store.state().changed, false);
  store.takeSent();
  const saved = await store.persist('save');
  assert.equal(saved.ok, true);
  library.keep(saved.template);
  assert.equal(library.differsFromSent(ID), false);
  assert.deepEqual(await adapter.load(ID), { template: newer, published: own });
});

test('a changed copy, even only its name, and one that cannot be told are the business\'s own', async (t) => {
  const adapter = createTestTemplateAdapter(storage());
  await adapter.save({ ...first, name: 'Another name' });
  assert.equal((await libraryOf(adapter)).find(ID).name, 'Another name');
  await adapter.save(first);
  const none = createTemplateLibrary(shellWith(adapter), [newer]);
  await none.load();
  assert.deepEqual(none.find(ID), first);
  t.mock.method(globalThis.crypto.subtle, 'digest', async () => { throw new Error('not here'); });
  const editor = opened();
  const store = createTemplateStore(editor, adapter, newer, ['sha256-x']);
  assert.equal(await store.load(), true);
  assert.equal(words(editor), 'Scuba Diving');
});

test('the kit keeps every version published, once each, also when the template is deleted', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  const folder = join(root, 'test');
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = createKitFiles(folder);
  await files.write(ID, 'saved', template(ID, 'Not published'));
  for (const each of [first, newer, first]) await files.write(ID, 'published', each);
  assert.deepEqual(await files.versions(ID), await versions());
  await files.remove(ID);
  assert.deepEqual(await files.list(), []);
  assert.deepEqual(await files.versions(ID), await versions());
  // A file changed by hand is not a version WEX published.
  await files.write(ID, 'published', first);
  await writeFile(join(folder, `templates/${ID}.published.json`), JSON.stringify(template(ID, 'By hand')));
  await assert.rejects(kitPlugin(folder).load('/x/src/admin-station-template-kit.js'), /was not published in the WEX Studio/);
});

/** As the kit names a file, and as a business has it. */
const kitFile = `https://media.wex.invalid/wex-media/ms-${'a'.repeat(16)}/md-${'b'.repeat(16)}.webp`;
const ownFile = `https://business.example/wp-content/uploads/wex-media/ms-${'c'.repeat(16)}/md-${'d'.repeat(16)}.webp`;
const pictured = (src, text) => {
  const made = template(ID, text);
  made.roots[0].children[0] = { ...made.roots[0].children[0], content: { kind: 'static', image: { src, alt: 'A manta ray' } }, link: src };
  return made;
};
/** A business whose media library says this of the files that came with a kit. */
function business(adapter, open) {
  const shell = { ownerDocument: { baseURI: 'https://business.example/studio/' } };
  setTemplateAdapter(shell, adapter);
  const none = async () => { throw new Error('not asked'); };
  setMediaAdapter(shell, { ...Object.fromEntries(['find', 'get', 'upload', 'change', 'bin', 'restore', 'remove', 'publish', 'unpublish', 'addFolder', 'changeFolder', 'removeFolder'].map((name) => [name, none])), open });
  return shell;
}
const answer = (kit) => async () => ({ contract: 'wex-media@1', may: ['look'], stores: true, most: { image: 1, video: 1, document: 1 }, folders: [], ...(kit ? { kit } : {}) });

test('what WEX sent with pictures arrives with the business\'s own, links too, and is known again there', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const [old, now] = [pictured(kitFile, 'First'), pictured(kitFile, 'Second')];
  const versions = { [ID]: [await templateDigest(old), await templateDigest(now)] };
  const shell = business(adapter, answer({ [kitFile]: ownFile }));
  const open = async () => { const library = createTemplateLibrary(shell, [now], versions); await library.load(); return library; };
  const library = await open();
  assert.deepEqual([library.find(ID), library.withheld()], [pictured(ownFile, 'Second'), []]);
  const editor = opened();
  const store = createTemplateStore(editor, adapter, now, versions[ID], undefined, () => sentMediaOf(shell));
  await store.load();
  assert.deepEqual(readTemplate(editor), pictured(ownFile, 'Second'));
  assert.equal((await store.persist('publish')).ok, true);
  assert.deepEqual(await adapter.load(ID), { template: pictured(ownFile, 'Second'), published: pictured(ownFile, 'Second') });
  // The version before, stored with the business's own addresses, is still WEX's and not a change of the business.
  await adapter.save(pictured(ownFile, 'First'));
  assert.deepEqual((await open()).find(ID), pictured(ownFile, 'Second'));
  // Another picture is the business's choice, and stays.
  const chosen = pictured(ownFile.replace('md-dd', 'md-ee'), 'First');
  await adapter.save(chosen);
  assert.deepEqual((await open()).find(ID), chosen);
  assert.equal((await open()).differsFromSent(ID), true);
});

test('without its files what WEX sent is not shown and is named; the business\'s own always is', async () => {
  const sent = pictured(kitFile, 'Second');
  const versions = { [ID]: [await templateDigest(pictured(kitFile, 'First')), await templateDigest(sent)] };
  for (const open of [answer(null), answer({}), answer({ [kitFile]: ownFile.replace('https:', 'http:') }), async () => { throw new Error('closed'); }]) {
    const adapter = createTestTemplateAdapter(storage());
    const shell = business(adapter, open);
    const library = createTemplateLibrary(shell, [sent, template('header', 'No picture')], versions);
    await library.load();
    assert.deepEqual([library.find(ID), library.withheld().map(({ id }) => id), library.find('header')], [null, [ID], template('header', 'No picture')]);
    const editor = opened();
    const store = createTemplateStore(editor, adapter, sent, versions[ID], undefined, () => sentMediaOf(shell));
    assert.equal(await store.load(), true);
    store.takeSent();
    assert.doesNotMatch(JSON.stringify(readTemplate(editor)), /invalid/);
    await adapter.save(pictured(ownFile, 'First'));
    await library.load();
    assert.deepEqual(library.find(ID), pictured(ownFile, 'First'));
  }
  const bare = createTemplateLibrary(shellWith(createTestTemplateAdapter(storage())), [sent], versions);
  await bare.load();
  assert.equal(bare.withheld().length, 1);
});
