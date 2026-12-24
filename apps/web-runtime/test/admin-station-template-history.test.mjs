import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { trackFieldChange } from '../src/admin-station-field-history.js';
import { noteLayoutChange, templateChangeCount, trackElementChange, undoAllTemplateChanges, undoTemplateChange } from '../src/admin-station-template-history.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

/** Just enough of an element: children, attributes, and the editor every one belongs to. */
function node(editor, placeholder = null) {
  const attributes = new Map([['data-field-name', 'x']]);
  const self = {
    childNodes: placeholder ? [placeholder] : [], sent: [],
    getAttribute: (name) => attributes.get(name) ?? null,
    hasAttribute: (name) => attributes.has(name),
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
    toggleAttribute: (name, on) => (on ? attributes.set(name, '') : attributes.delete(name)),
    append: (child) => { self.childNodes.push(child); },
    drop: (child) => { self.childNodes = self.childNodes.filter((other) => other !== child); },
    replaceChildren: (...nodes) => { self.childNodes = nodes; },
    insertBefore: (child) => { self.drop(child); self.append(child); },
    querySelector: () => placeholder,
    querySelectorAll: () => self.childNodes.filter((child) => child !== placeholder),
    closest: () => editor ?? self,
    dispatchEvent: (event) => self.sent.push(event.detail),
  };
  return self;
}

test('adding, changing and removing an element are steps, undone latest first', () => {
  const editor = node(null);
  const placeholder = node(editor);
  const div = node(editor, placeholder);
  const text = node(editor);
  trackElementChange([div], () => { placeholder.setAttribute('hidden', ''); div.append(text); });
  assert.deepEqual(editor.sent.at(-1), { steps: 1, restored: false });
  trackFieldChange(div, () => text.setAttribute('data-field-position', 'center'));
  noteLayoutChange(editor, div);
  // Reported again without a new step (a drag), it stays one.
  noteLayoutChange(editor, div);
  trackElementChange([div], () => { div.drop(text); placeholder.removeAttribute('hidden'); });
  assert.equal(templateChangeCount(editor), 3);

  assert.equal(undoTemplateChange(editor), true);
  assert.deepEqual(div.childNodes, [placeholder, text]);
  assert.equal(placeholder.hasAttribute('hidden'), true);
  assert.equal(text.getAttribute('data-field-position'), 'center');
  undoTemplateChange(editor);
  assert.equal(text.getAttribute('data-field-position'), null);
  // A new change after a step back is a step again.
  trackFieldChange(div, () => text.setAttribute('data-field-alignment', 'center'));
  noteLayoutChange(editor, div);
  assert.equal(templateChangeCount(editor), 2);

  undoAllTemplateChanges(editor);
  assert.deepEqual(div.childNodes, [placeholder]);
  assert.equal(placeholder.hasAttribute('hidden'), false);
  assert.equal(templateChangeCount(editor), 0);
  assert.equal(undoTemplateChange(editor), false);
});

test('moving an element from one parent to another is one step, its shared row and both parents put back', () => {
  const editor = node(null);
  const from = node(editor, node(editor));
  const to = node(editor, node(editor));
  const text = node(editor);
  text.setAttribute('data-field-row', 'first');
  from.append(text);
  trackElementChange([from, to], () => { from.drop(text); to.append(text); text.removeAttribute('data-field-row'); });
  assert.equal(templateChangeCount(editor), 1);
  undoTemplateChange(editor);
  assert.equal(from.childNodes.includes(text), true);
  assert.equal(to.childNodes.includes(text), false);
  assert.equal(text.getAttribute('data-field-row'), 'first');
  assert.equal(templateChangeCount(editor), 0);
});

test('the template editor uses its own history for the bar, the layers and going back', () => {
  // Adding, removing and moving, for the Layers tab and the canvas alike.
  assert.equal((read('admin-station-template-elements.js').match(/  trackElementChange\(/g) ?? []).length, 3);
  assert.doesNotMatch(read('admin-station-template-layers.js') + read('admin-station-template-canvas.js'), /trackElementChange|\.append\(element\)|field\.remove\(\)/);
  assert.match(read('admin-station-template-bar.js'), /!form \|\| templateChangeCount\(form\) === 0/);
  const formEditor = read('admin-station-template-form-editor.js');
  assert.match(formEditor, /noteLayoutChange\(editor, event\.target\);/);
  assert.match(formEditor, /bar\.onUndo\(\(\) => goBack\(undoTemplateChange\)\);/);
  assert.match(formEditor, /bar\.onDiscard\(\(\) => goBack\(undoAllTemplateChanges\)\);/);
  // An undone element cannot stay selected.
  assert.match(formEditor, /if \(!editor\.contains\(selected\)\) \{/);
});
