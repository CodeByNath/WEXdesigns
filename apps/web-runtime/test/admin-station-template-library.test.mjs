import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyTemplate, createTemplateStore, readTemplate, setTemplateAdapter } from '../src/admin-station-template-configuration.js';
import { addTemplateElement, createTemplateWrapper, duplicateTemplateElement, insertTemplateElements, moveTemplateElement, removeTemplateElement, renameTemplateElement, swapTemplateElements, templateLayerName, templatePlaceOf, templateWrappersIn } from '../src/admin-station-template-elements.js';
import { templateChangeCount, undoTemplateChange } from '../src/admin-station-template-history.js';
import { layerLanding } from '../src/admin-station-template-layer-drag.js';
import { answersPlacing } from '../src/admin-station-template-layers.js';
import { COMPONENT_KIND, copyOfTemplate, createTemplateLibrary, elementsFrom, PAGE_KIND, relatedTemplates, sectionsFrom, templateFrom } from '../src/admin-station-template-library.js';
import { renderTemplate } from '../src/website/render-template.js';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { document, element } from './template-test-dom.mjs';

const read = (name) => readFileSync(new URL(`../src/admin-station-template-${name}`, import.meta.url), 'utf8');

/** A template with this many Main wrappers. */
function page(count = 1) {
  const editor = element({ 'data-admin-template-editor': '', 'data-template-id': 'header', 'data-template-kind': 'header' });
  const wrappers = Array.from({ length: count }, () => createTemplateWrapper(document, 'Header'));
  editor.append(...wrappers);
  return { editor, wrappers };
}
/** Every identity in a template. */
const idsOf = (template) => {
  const all = (item) => [item.id, ...item.children.flatMap(all)];
  return template.roots.flatMap(all);
};
/** Its elements as their types only. */
const shape = ({ type, children }) => (children.length ? [type, children.map(shape)] : type);
function storage() {
  const held = new Map();
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
}

test('Main wrappers have no number, change places among themselves, and the last one stays', () => {
  const { editor, wrappers: [a, b, c] } = page(3);
  const text = addTemplateElement(a, 'text', 'Text');
  assert.deepEqual([a, b, c].map(templateLayerName), ['Main wrapper', 'Main wrapper', 'Main wrapper']);
  assert.equal(swapTemplateElements(a, c), true);
  assert.deepEqual(templateWrappersIn(editor), [c, b, a]);
  assert.equal(moveTemplateElement(a, editor, c), true);
  assert.deepEqual(templateWrappersIn(editor), [a, c, b]);
  // Never inside another, and no element beside one.
  assert.equal(moveTemplateElement(a, b, null), false);
  assert.equal(moveTemplateElement(text, editor, null), false);
  assert.equal(swapTemplateElements(a, text), false);
  undoTemplateChange(editor);
  undoTemplateChange(editor);
  assert.deepEqual(templateWrappersIn(editor), [a, b, c]);
  removeTemplateElement(c);
  assert.deepEqual(templateWrappersIn(editor), [a, b]);
});

test('two elements swap wherever they are, as one step, unless one holds the other', () => {
  const { editor, wrappers: [root, other] } = page(2);
  const div = addTemplateElement(root, 'div', 'Div');
  const inside = addTemplateElement(div, 'text', 'Text');
  const image = addTemplateElement(other, 'image', 'Image');
  const steps = templateChangeCount(editor);
  assert.equal(swapTemplateElements(div, inside), false);
  assert.equal(swapTemplateElements(inside, image), true);
  assert.deepEqual([image.parentElement, inside.parentElement], [div, other]);
  assert.equal(templateChangeCount(editor), steps + 1);
  undoTemplateChange(editor);
  assert.deepEqual([image.parentElement, inside.parentElement], [other, div]);
});

test('a layer clicked is the place: what is there makes room, and an empty Div takes it in', () => {
  const { wrappers: [root] } = page();
  const [text, div, icon] = [addTemplateElement(root, 'text', 'Text'), addTemplateElement(root, 'div', 'Div'), addTemplateElement(root, 'icon', 'Icon')];
  assert.deepEqual(templatePlaceOf(icon, text), { parent: root, before: text });
  assert.deepEqual(templatePlaceOf(icon, div), { parent: div, before: null });
  // From before it, it goes after it, so a move to the next one is a move too.
  assert.deepEqual([templatePlaceOf(text, icon), templatePlaceOf(div, icon)], [{ parent: root, before: null }, { parent: root, before: null }]);
  // The last one is already where the Main wrapper would put it.
  assert.deepEqual([answersPlacing('move', icon, root), answersPlacing('move', text, root)], [false, true]);
  assert.equal(answersPlacing('move', div, div), false);
  assert.equal(answersPlacing('swap', icon, text), true);
  // The only Main wrapper has nowhere to go.
  assert.equal([text, div, icon].some((other) => answersPlacing('move', root, other) || answersPlacing('swap', root, other)), false);
  const [first, second] = page(2).wrappers;
  assert.equal(answersPlacing('move', first, second) && answersPlacing('swap', first, second), true);
  const { parent, before } = templatePlaceOf(first, second);
  assert.equal(moveTemplateElement(first, parent, before), true);
  assert.deepEqual(templateWrappersIn(parent), [second, first]);
});

test('a layer is renamed by its label only, which goes with it wherever it is moved, copied, saved and undone', () => {
  const { editor, wrappers: [root] } = page();
  const div = addTemplateElement(root, 'div', 'Div');
  const id = div.getAttribute('data-field-name');
  const steps = templateChangeCount(editor);
  renameTemplateElement(div, '  Main menu ');
  assert.deepEqual([templateLayerName(div), templateChangeCount(editor)], ['Main menu', steps + 1]);
  renameTemplateElement(root, 'Top bar');
  const template = readTemplate(editor);
  const [kept] = template.roots;
  assert.deepEqual([kept.label, kept.children[0].label, kept.children[0].id, kept.children[0].type], ['Top bar', 'Main menu', id, 'div']);
  const other = page();
  applyTemplate(other.editor, template);
  assert.deepEqual(readTemplate(other.editor), template);
  assert.equal(templateLayerName(duplicateTemplateElement(div)), 'Main menu');
  undoTemplateChange(editor);
  undoTemplateChange(editor);
  assert.equal(templateLayerName(root), 'Main wrapper');
  // Empty, or what it is called anyway, is no name of its own.
  for (const none of ['', 'Div']) {
    renameTemplateElement(div, 'Menu');
    renameTemplateElement(div, none);
    assert.equal(readTemplate(editor).roots[0].children[0].label, undefined);
  }
  assert.doesNotMatch(renderTemplate(template).html, /Main menu|Top bar/);
});

test('a duplicate stands right after it, with identities of its own', () => {
  const { editor, wrappers: [root] } = page();
  const div = addTemplateElement(root, 'div', 'Div');
  addTemplateElement(div, 'text', 'Text').setAttribute('data-template-text', 'Trips');
  addTemplateElement(root, 'icon', 'Icon');
  const copy = duplicateTemplateElement(div);
  assert.equal(root.children.indexOf(copy), root.children.indexOf(div) + 1);
  const template = readTemplate(editor);
  assert.equal(template.roots[0].children[1].children[0].content.text, 'Trips');
  assert.equal(new Set(idsOf(template)).size, idsOf(template).length);
  duplicateTemplateElement(root);
  assert.equal(templateWrappersIn(editor).length, 2);
});

test('a saved Div and what is made from it are copies: nothing of it is shared', () => {
  const { editor, wrappers: [root] } = page();
  const div = addTemplateElement(root, 'div', 'Div');
  div.setAttribute('data-template-link', '/trips');
  const words = addTemplateElement(div, 'text', 'Text');
  words.setAttribute('data-template-text', 'Trips');
  const saved = templateFrom(div, COMPONENT_KIND, 'Main menu');
  assert.deepEqual([saved.kind, saved.name, saved.roots.map(shape)], [COMPONENT_KIND, 'Main menu', [['div', [['div', ['text']]]]]]);
  const before = JSON.stringify(saved);
  // Used inside a Div it is the saved Div alone, with its link; as a section it keeps its Main wrapper.
  insertTemplateElements(root, div, elementsFrom(document, saved));
  assert.deepEqual(readTemplate(editor).roots.map(shape), [['div', [['div', ['text']], ['div', ['text']]]]]);
  assert.equal(root.children.at(-2).getAttribute('data-template-link'), '/trips');
  insertTemplateElements(editor, null, sectionsFrom(document, saved, 'Header'));
  const now = readTemplate(editor);
  assert.equal(now.roots.length, 2);
  const all = [...idsOf(now), ...idsOf(saved)];
  assert.equal(new Set(all).size, all.length);
  words.setAttribute('data-template-text', 'Changed');
  assert.equal(JSON.stringify(saved), before);
  undoTemplateChange(editor);
  assert.equal(templateWrappersIn(editor).length, 1);
});

test('a Main wrapper with choices of its own stays around what it holds', () => {
  const { wrappers: [root] } = page();
  addTemplateElement(root, 'text', 'Text');
  root.setAttribute('data-template-tag', 'header');
  assert.equal(elementsFrom(document, templateFrom(root, 'header', 'A'))[0].children.some((child) => child.getAttribute('data-template-element') === 'text'), true);
});

test('a template of several Main wrappers and a name opens again as it was, over fewer or more', () => {
  const { editor, wrappers: [, second] } = page(2);
  editor.setAttribute('data-template-title', 'Landing header');
  addTemplateElement(second, 'icon', 'Icon');
  const template = readTemplate(editor);
  assert.equal(template.name, 'Landing header');
  for (const count of [1, 3]) {
    const other = page(count);
    other.editor.setAttribute('data-template-title', 'Landing header');
    applyTemplate(other.editor, template);
    assert.deepEqual(readTemplate(other.editor), template);
  }
});

test('the library lists what the host has, leaves out what it cannot read, and adds only what was confirmed', async () => {
  const kept = storage();
  const adapter = createTestTemplateAdapter(kept);
  const { wrappers: [root] } = page();
  const shell = {};
  setTemplateAdapter(shell, adapter);
  const first = createTemplateLibrary(shell);
  assert.equal(await first.save(templateFrom(root, 'header', 'Landing')), true);
  assert.equal(await first.save(templateFrom(root, PAGE_KIND, 'Home')), true);
  const again = createTemplateLibrary(shell);
  let drawn = 0;
  again.onChange(() => { drawn += 1; });
  await again.load();
  assert.deepEqual([again.templates().length, again.templates('header')[0].name, drawn], [2, 'Landing', 1]);
  const [good] = again.templates('header');
  const odd = {};
  setTemplateAdapter(odd, { ...adapter, list: async () => [good, { ...good, id: 'other', roots: [] }, null, { ...good, id: 'third', roots: [{ ...good.roots[0], type: 'video' }] }], save: async () => ({ persisted: false }) });
  const strict = createTemplateLibrary(odd);
  await strict.load();
  assert.deepEqual(strict.templates().map(({ id }) => id), [good.id]);
  assert.equal(await strict.save(templateFrom(root, 'header', 'No')), false);
  assert.equal(strict.templates().length, 1);
  // A host that has no list, or none at all.
  const bare = createTemplateLibrary({});
  await bare.load();
  assert.deepEqual([bare.templates(), await bare.save(good)], [[], false]);
});

test('a dragged layer lands before, after or inside the row it is over, never where it is or inside itself', () => {
  const { editor, wrappers: [root, second] } = page(2);
  const [text, div, icon] = [addTemplateElement(root, 'text', 'Text'), addTemplateElement(root, 'div', 'Div'), addTemplateElement(root, 'icon', 'Icon')];
  const inside = addTemplateElement(div, 'text', 'Text');
  // Beside what holds nothing: its upper or lower half.
  assert.deepEqual(layerLanding(icon, text, 0.2, false), { parent: root, before: text });
  assert.deepEqual(layerLanding(icon, text, 0.8, false), { parent: root, before: div });
  assert.deepEqual(layerLanding(text, icon, 0.8, false), { parent: root, before: null });
  // A Div: before it, inside it, and after it, or first in it while it is open.
  assert.deepEqual(layerLanding(icon, div, 0.1, true), { parent: root, before: div });
  assert.deepEqual(layerLanding(icon, div, 0.5, true), { parent: div, before: null });
  assert.deepEqual(layerLanding(icon, div, 0.9, true), { parent: div, before: inside });
  assert.deepEqual(layerLanding(text, div, 0.9, false), { parent: root, before: icon });
  // A Main wrapper takes an element in, at any height of its row.
  assert.deepEqual([0.1, 0.5, 0.9].map((at) => layerLanding(text, second, at, true)), Array(3).fill({ parent: second, before: null }));
  // Main wrappers only beside each other.
  assert.deepEqual(layerLanding(root, second, 0.9, true), { parent: editor, before: null });
  assert.deepEqual([layerLanding(second, text, 0.1, false), layerLanding(root, second, 0.1, true)], [null, null]);
  // Where it is already, or inside itself.
  assert.deepEqual([layerLanding(text, text, 0.5, false), layerLanding(text, div, 0.1, true), layerLanding(div, inside, 0.9, false), layerLanding(icon, root, 0.5, true)], [null, null, null, null]);
  const { parent, before } = layerLanding(icon, inside, 0.1, false);
  assert.equal(moveTemplateElement(icon, parent, before), true);
  assert.deepEqual(div.children.filter((child) => child.hasAttribute('data-template-element')), [icon, inside]);
  // The press of a finger scrolls the list, and Escape puts all back.
  const drag = read('layer-drag.js');
  assert.match(drag, /event\.pointerType === 'touch'/);
  assert.match(drag, /event\.key !== 'Escape'/);
});

test('the Editor has Layers, Editor and Templates, the pages are inside Editor, and a place is chosen by a click, on a layer or on the page', () => {
  const editor = read('form-editor.js');
  assert.match(editor, /\[\['layers', 'Layers'\], \['general', 'Editor'\], \['templates', 'Templates'\]\]/);
  // One chosen there opens there; a new template made before it is kept.
  assert.match(editor, /open: \(id\) => \{ staying = true; site\.openPage\(id\); \}/);
  assert.match(editor, /showTab\(stay \? 'general' : 'layers'\);/);
  assert.match(read('editor.js'), /title: 'Pages', pages: true, items: placesOf\('Page'\)/);
  const canvas = read('canvas.js');
  assert.match(canvas, /if \(placing\) \{ pointPlacing\(event\); answerPlacing\(\); return; \}/);
  assert.match(canvas, /main\.setAttribute\('data-template-placing', action\);/);
  assert.match(read('layers.js'), /for \(const button of row\.querySelectorAll\('button'\)\) button\.inert = true;/);
  // Nothing is dimmed in Preview, whatever is selected.
  assert.match(read('preview.css'), /\.wex-admin-template-body-element > \* \{\s*outline: 0;\s*opacity: 1;/);
  // The rest at 50%, and full again for what is pointed at.
  assert.match(read('shelf.css'), /\.wex-admin-template-main\[data-template-placing\] \.wex-admin-template-body-element > :not\(\.wex-admin-template-body-element\) \{\s*opacity: 0\.5;/);
});

test('the Templates tab has the kind that is open first, then Components, then the rest, and no pages', () => {
  const saved = [['footer', 'a'], [COMPONENT_KIND, 'b'], [PAGE_KIND, 'c'], ['header', 'd'], ['header', 'e']].map(([kind, id]) => ({ kind, id }));
  const kinds = [[COMPONENT_KIND, 'Components'], ['header', 'Header'], ['footer', 'Footer'], ['hero', 'Hero']];
  const listed = (open) => relatedTemplates(saved, open, kinds).map(({ title, templates }) => [title, templates.map(({ id }) => id).join('')]);
  assert.deepEqual(listed('header'), [['Header', 'de'], ['Components', 'b'], ['Footer', 'a']]);
  assert.deepEqual(listed('footer'), [['Footer', 'a'], ['Components', 'b'], ['Header', 'de']]);
  // A kind with none of its own, and a page, start with Components.
  for (const open of ['hero', PAGE_KIND, null]) assert.deepEqual(listed(open).map(([title]) => title), ['Components', 'Header', 'Footer']);
});

test('saving a website part makes no template in the Templates tab; Save as Template does', async () => {
  const { editor, wrappers: [root] } = page();
  addTemplateElement(root, 'text', 'Text');
  const shell = {};
  setTemplateAdapter(shell, createTestTemplateAdapter(storage()));
  const store = createTemplateStore(editor, createTestTemplateAdapter(storage()));
  const library = createTemplateLibrary(shell);
  const listed = () => relatedTemplates(library.templates(), 'header', [['header', 'Header']]).flatMap(({ templates }) => templates.map(({ name }) => name));
  const saved = await store.persist('save');
  assert.equal(saved.ok, true);
  library.keep(saved.template);
  assert.equal(library.find('header'), saved.template);
  // What was built is in that one record.
  assert.equal(saved.template.id, 'header');
  assert.deepEqual(saved.template.roots.map(shape), [['div', ['text']]]);
  assert.deepEqual(listed(), []);
  await library.save(templateFrom(root, 'header', 'Landing'));
  assert.deepEqual(listed(), ['Landing']);
});

test('a card renames, copies and deletes a stored template, and only what the host confirmed', async () => {
  const adapter = createTestTemplateAdapter(storage());
  const { editor, wrappers: [root] } = page();
  addTemplateElement(root, 'text', 'Text');
  const shell = {};
  setTemplateAdapter(shell, adapter);
  const library = createTemplateLibrary(shell);
  const made = templateFrom(root, 'header', 'Landing');
  await library.save(made);
  await adapter.publish(made);
  const copy = copyOfTemplate(made, 'Landing copy');
  assert.equal(await library.save(copy), true);
  // Its own identities throughout, and the same build.
  assert.notEqual(copy.id, made.id);
  assert.equal(idsOf(copy).some((id) => idsOf(made).includes(id)), false);
  assert.deepEqual(copy.roots.map(shape), made.roots.map(shape));
  await library.save({ ...made, name: 'Home' });
  assert.deepEqual(library.templates('header').map(({ name }) => name), ['Home', 'Landing copy']);
  // Deleted, it is gone from the host too, the published one with it.
  assert.deepEqual([library.canRemove, await library.remove(made.id)], [true, true]);
  assert.deepEqual(await adapter.load(made.id), { template: null, published: null });
  const again = createTemplateLibrary(shell);
  await again.load();
  assert.deepEqual(again.templates().map(({ id }) => id), [copy.id]);
  // Refused, or by a host that cannot delete, it stays.
  const refusing = {};
  setTemplateAdapter(refusing, { ...adapter, remove: async () => { throw new Error('no'); } });
  const kept = createTemplateLibrary(refusing);
  await kept.load();
  assert.deepEqual([await kept.remove(copy.id), kept.templates().length], [false, 1]);
  const { remove, ...without } = adapter;
  const older = {};
  setTemplateAdapter(older, without);
  const unable = createTemplateLibrary(older);
  assert.deepEqual([typeof remove, unable.canRemove, await unable.remove(copy.id)], ['function', false, false]);
  // An open one takes the new name in, and what else changed in it stays unsaved.
  const store = createTemplateStore(editor, adapter);
  await store.persist('save');
  addTemplateElement(root, 'div', 'Div');
  store.rename('Main');
  assert.deepEqual([readTemplate(editor).name, store.state().changed], ['Main', true]);
  undoTemplateChange(editor);
  assert.equal(store.state().changed, false);
});

test('a card has one three dots menu, and its trash can asks before it deletes', () => {
  const card = read('card.js');
  // The trash can and the menu's Delete ask the one question, on its own over the page.
  assert.match(card, /remove\.addEventListener\('click', \(\) => askDelete\(remove\)\);/);
  assert.match(card, /text: 'Delete', disabled: !canDelete, run: \(\) => askDelete\(menu\.button\)/);
  assert.match(card, /This cannot be undone\./);
  assert.match(card, /remove\.disabled = !canDelete;/);
  const question = read('question.js');
  assert.match(question, /action\('danger', button\)/);
  assert.match(question, /dialog\.showModal\(\);[\s\S]*cancel\.focus\(\);/);
  // The menu may stand outside the card.
  assert.doesNotMatch(read('editor.css'), /\.wex-admin-template-card \{[^}]*overflow/);
});
