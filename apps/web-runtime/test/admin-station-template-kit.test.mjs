import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createTemplateStore, readTemplate, setTemplateAdapter } from '../src/admin-station-template-configuration.js';
import { addTemplateElement, createTemplateWrapper } from '../src/admin-station-template-elements.js';
import { KIT_TEMPLATES } from '../src/admin-station-template-kit.js';
import { createTemplateLibrary } from '../src/admin-station-template-library.js';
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
  const folder = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  assert.deepEqual(await kitTemplates(folder), []);
  const files = createKitFiles(folder);
  await files.write(ID, 'saved', template());
  assert.deepEqual(await kitTemplates(folder), []);
  await files.write(ID, 'published', template());
  await files.write(ID, 'saved', template(ID, 'Not ready'));
  assert.deepEqual(await kitTemplates(folder), [template()]);
  const plugin = kitPlugin(folder);
  assert.equal(await plugin.load('/x/src/other.js'), null);
  assert.equal(await plugin.load('/x/src/admin-station-template-kit.js'), `export const KIT_TEMPLATES = ${JSON.stringify([template()])};\n`);
  // The source itself has none.
  assert.deepEqual(KIT_TEMPLATES, []);

  await files.write(ID, 'published', template(ID, 'x', { desktop: { 'text-color': 'added-reef' } }));
  await assert.rejects(kitTemplates(folder), /added in the WEX Studio/);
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
