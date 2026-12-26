import assert from 'node:assert/strict';
import test from 'node:test';
import { applyTemplate, createTemplateStore, isTemplateAdapter, readTemplate } from '../src/admin-station-template-configuration.js';
import { addTemplateElement, createTemplateElementId, moveTemplateElement, removeTemplateElement, templateElementId } from '../src/admin-station-template-elements.js';
import { linkMeetsAnother } from '../src/admin-station-template-link.js';
import { templateChangeCount, trackPropertyChange, undoTemplateChange } from '../src/admin-station-template-history.js';
import { deviceAttribute, separateAttribute } from '../src/admin-station-template-responsive.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';

/** Just enough of a DOM for a template: a tree of elements with attributes. */
const document = { createElement: () => element(), createElementNS: () => element(), createTextNode: (text) => ({ text }) };
function element(attributes = {}) {
  const held = new Map(Object.entries(attributes));
  const kebab = (key) => `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  const self = {
    ownerDocument: document, parentElement: null, childNodes: [],
    dataset: new Proxy({}, { set: (_, key, value) => { held.set(kebab(key), String(value)); return true; }, get: (_, key) => held.get(kebab(key)) }),
    get children() { return self.childNodes.filter((node) => node.getAttribute); },
    getAttribute: (name) => held.get(name) ?? null,
    hasAttribute: (name) => held.has(name),
    setAttribute: (name, value) => { held.set(name, String(value)); },
    removeAttribute: (name) => { held.delete(name); },
    toggleAttribute: (name, on) => { if (on) held.set(name, ''); else held.delete(name); },
    append: (...nodes) => nodes.forEach((node) => self.insertBefore(node, null)),
    insertBefore: (node, before) => {
      node.remove?.();
      self.childNodes.splice(before ? self.childNodes.indexOf(before) : self.childNodes.length, 0, node);
      if (node.getAttribute) node.parentElement = self;
    },
    replaceChildren: (...nodes) => { self.childNodes.forEach((node) => { if (node.getAttribute) node.parentElement = null; }); self.childNodes = []; self.append(...nodes); },
    remove: () => { if (self.parentElement) self.parentElement.childNodes = self.parentElement.childNodes.filter((node) => node !== self); self.parentElement = null; },
    contains: (other) => { for (let at = other; at; at = at.parentElement) if (at === self) return true; return false; },
    closest: () => { for (let at = self; at; at = at.parentElement) if (at.hasAttribute('data-admin-template-editor')) return at; return null; },
    querySelector: () => self.children[0] ?? null,
    querySelectorAll: () => self.children,
    dispatchEvent: () => true,
  };
  return self;
}
function header(id = 'header') {
  const editor = element({ 'data-admin-template-editor': '', 'data-template-id': id, 'data-template-kind': 'header' });
  const root = element({ 'data-field-name': createTemplateElementId() });
  editor.append(root);
  return { editor, root };
}
function storage() {
  const held = new Map();
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
}
const padding = deviceAttribute('desktop', 'padding');

test('an element has a permanent identity of its own, kept when it is moved and when its removal is undone', () => {
  const { editor, root } = header();
  const [a, b] = [addTemplateElement(root, 'div', 'Div'), addTemplateElement(root, 'text', 'Text')];
  const id = templateElementId(b);
  assert.match(id, /^el-[a-z2-7]{16}$/);
  assert.notEqual(id, templateElementId(a));
  moveTemplateElement(b, a, null);
  assert.equal(readTemplate(editor).root.children[0].children[0].id, id);
  removeTemplateElement(b);
  undoTemplateChange(editor);
  assert.equal(readTemplate(editor).root.children[0].children[0].id, id);
  assert.equal(new Set(Array.from({ length: 1000 }, createTemplateElementId)).size, 1000);
});

test('a template is read as its elements and choices, and builds the same canvas again', () => {
  const { editor, root } = header();
  const div = addTemplateElement(root, 'div', 'Div');
  addTemplateElement(div, 'image', 'Image');
  root.setAttribute('data-template-tag', 'header');
  div.setAttribute(padding, '64');
  div.setAttribute(deviceAttribute('mobile', 'padding'), '0');
  div.setAttribute(separateAttribute('tablet', 'visibility'), 'hide');
  // What the shown device comes to is not kept.
  div.setAttribute('data-template-padding', '64');
  const template = readTemplate(editor);
  assert.deepEqual(template.root.settings, { all: { tag: 'header' } });
  assert.deepEqual(template.root.children[0].settings, { desktop: { padding: '64' }, tablet: { visibility: 'hide' }, mobile: { padding: '0' } });
  assert.deepEqual(template.root.children[0].children.map(({ type }) => type), ['image']);
  const other = header();
  other.root.setAttribute(padding, '8');
  applyTemplate(other.editor, template);
  assert.deepEqual(readTemplate(other.editor), template);
  assert.equal(templateChangeCount(other.editor), 0);
});

test('an Image is kept with its picture, once the host has it', () => {
  const { editor, root } = header();
  const field = addTemplateElement(root, 'image', 'Image');
  field.setAttribute('data-template-image', JSON.stringify({ src: 'blob:x', alt: '' }));
  assert.equal(readTemplate(editor).root.children[0].content, undefined);
  field.setAttribute('data-template-image', JSON.stringify({ src: 'https://media.example/a.jpg', alt: 'A' }));
  const template = readTemplate(editor);
  assert.deepEqual(template.root.children[0].content, { kind: 'static', image: { src: 'https://media.example/a.jpg', alt: 'A' } });
  const other = header();
  applyTemplate(other.editor, template);
  assert.deepEqual(readTemplate(other.editor), template);
});

test('a Text is kept with its words, and without a weight its type does not have', () => {
  const { editor, root } = header();
  const field = addTemplateElement(root, 'text', 'Text');
  field.setAttribute('data-template-text', 'One\nTwo');
  field.setAttribute(deviceAttribute('desktop', 'type'), 'body-large');
  field.setAttribute(deviceAttribute('desktop', 'weight'), 'semibold');
  const [kept] = readTemplate(editor).root.children;
  assert.deepEqual([kept.content, kept.settings], [{ kind: 'static', text: 'One\nTwo' }, { desktop: { type: 'body-large' } }]);
  const other = header();
  applyTemplate(other.editor, readTemplate(editor));
  assert.deepEqual(readTemplate(other.editor), readTemplate(editor));
  assert.equal(other.root.children[0].getAttribute('data-template-text'), 'One\nTwo');
});

test('Save and Publish keep a template that opens again, and are offered only when there is something to write', async () => {
  const kept = storage();
  const first = header();
  const store = createTemplateStore(first.editor, createTestTemplateAdapter(kept));
  await store.load();
  assert.deepEqual(store.state(), { saveable: false, publishable: false, canUndo: false, changed: false, busy: false });
  const div = addTemplateElement(first.root, 'div', 'Div');
  trackPropertyChange(div, padding, '24');
  assert.equal((await store.persist('save')).ok, true);
  assert.deepEqual(store.state(), { saveable: false, publishable: true, canUndo: true, changed: false, busy: false });

  // Another page: the saved one opens, its identities kept, and it can still be published. A host may reorder keys.
  const [key] = [...kept.held.keys()];
  const { root, kind, ...rest } = JSON.parse(kept.held.get(key));
  kept.held.set(key, JSON.stringify({ root, kind, ...rest }));
  const second = header();
  const reopened = createTemplateStore(second.editor, createTestTemplateAdapter(kept));
  assert.equal(await reopened.load(), true);
  assert.deepEqual(readTemplate(second.editor), readTemplate(first.editor));
  assert.deepEqual(reopened.state(), { saveable: false, publishable: true, canUndo: false, changed: false, busy: false });
  assert.equal((await reopened.persist('publish')).ok, true);
  assert.equal(reopened.state().publishable, false);
});

test('Discard goes back to what was last saved, also past a save or an undo', async () => {
  const { editor, root } = header();
  const store = createTemplateStore(editor, createTestTemplateAdapter(storage()));
  trackPropertyChange(root, padding, '8');
  await store.persist('save');
  trackPropertyChange(root, padding, '64');
  store.discard();
  assert.equal(root.getAttribute(padding), '8');
  trackPropertyChange(root, padding, '16');
  undoTemplateChange(editor);
  assert.equal(store.state().changed, false);
});

test('a failed write keeps every change; without an adapter nothing is said to be saved', async () => {
  for (const [adapter, error] of [[createTestTemplateAdapter(storage(), { fail: true }), 'persistence-failed'], [null, 'adapter-unavailable'],
    [{ load: async () => ({ template: null, published: null }), save: async () => ({ persisted: false }), publish: async () => null }, 'persistence-failed']]) {
    const { editor, root } = header();
    const store = createTemplateStore(editor, adapter);
    trackPropertyChange(root, padding, '8');
    assert.deepEqual(await store.persist('publish'), { ok: false, error });
    assert.deepEqual(store.state(), { saveable: true, publishable: true, canUndo: true, changed: true, busy: false });
  }
  assert.equal(isTemplateAdapter({ load() {}, save() {} }), false);
});

test('a stored template that cannot be read, or came after a change, is never written over', async () => {
  const kept = storage();
  const source = header();
  const saving = createTemplateStore(source.editor, createTestTemplateAdapter(kept));
  trackPropertyChange(source.root, padding, '8');
  await saving.persist('save');
  const [key] = [...kept.held.keys()];
  const good = kept.held.get(key);
  // Not registered, or another template.
  for (const bad of [good.replace('"8"', '"9"'), good.replace('"id":"header"', '"id":"footer"'), '{}']) {
    assert.notEqual(bad, good);
    kept.held.set(key, bad);
    const { editor, root } = header();
    const store = createTemplateStore(editor, createTestTemplateAdapter(kept));
    assert.equal(await store.load(), false);
    trackPropertyChange(root, padding, '64');
    assert.deepEqual(await store.persist('save'), { ok: false, error: 'not-loaded' });
    assert.equal(kept.held.get(key), bad);
    // Once it can be read, discarding the changes lets it open.
    kept.held.set(key, good);
    assert.equal(await store.load(), false);
    store.discard();
    assert.equal(await store.load(), true);
    assert.equal(root.getAttribute(padding), '8');
  }
});

test('an Image\'s typed width and height are saved for their device and open again', async () => {
  const kept = storage();
  const first = header();
  const image = addTemplateElement(first.root, 'image', 'Image');
  const store = createTemplateStore(first.editor, createTestTemplateAdapter(kept));
  await store.load();
  trackPropertyChange(image, deviceAttribute('desktop', 'image-width'), '320px');
  trackPropertyChange(image, deviceAttribute('desktop', 'image-height'), '120px');
  trackPropertyChange(image, deviceAttribute('mobile', 'image-width'), '100pct');
  assert.equal((await store.persist('save')).ok, true);
  const second = header();
  assert.equal(await createTemplateStore(second.editor, createTestTemplateAdapter(kept)).load(), true);
  assert.deepEqual(readTemplate(second.editor).root.children[0].settings, { desktop: { 'image-width': '320px', 'image-height': '120px' }, mobile: { 'image-width': '100pct' } });
});

test('a Div, a Text, an Image and an Icon keep their link, once it is one that is safe to follow', () => {
  const { editor, root } = header();
  const fields = ['text', 'image', 'icon', 'div'].map((type) => addTemplateElement(root, type, type));
  const links = () => readTemplate(editor).root.children.map(({ link }) => link);
  assert.deepEqual(links(), [undefined, undefined, undefined, undefined]);
  fields.forEach((field) => trackPropertyChange(field, 'data-template-link', '/contact'));
  assert.deepEqual(links(), ['/contact', '/contact', '/contact', '/contact']);
  const second = header();
  applyTemplate(second.editor, readTemplate(editor));
  assert.equal(second.root.children[2].getAttribute('data-template-link'), '/contact');
  trackPropertyChange(fields[0], 'data-template-link', 'javascript:alert(1)');
  assert.deepEqual(links(), [undefined, '/contact', '/contact', '/contact']);
  undoTemplateChange(editor);
  assert.equal(links()[0], '/contact');
});

test('a link inside another is said to be so', () => {
  const linked = (around, inside) => ({ hasAttribute: () => true, parentElement: { closest: () => around }, querySelector: () => inside });
  assert.deepEqual([linkMeetsAnother(linked(null, null)), linkMeetsAnother(linked({}, null)), linkMeetsAnother(linked(null, {}))], [false, true, true]);
});
