import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { registeredElement, registeredProperties, registeredSections } from '../src/admin-station-element-registration.js';
import { endTyping, templateChangeCount, trackPropertyChange, trackTyping, undoTemplateChange } from '../src/admin-station-template-history.js';
import { choicesOnDevice, countsOnDevice, showTemplateText, TEMPLATE_TEXT } from '../src/admin-station-template-text.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const css = read('admin-station-template-text.css');
const property = (id) => registeredProperties('text').find((each) => each.id === id);

/** Just enough of a Text in a template. */
function text(values = {}) {
  const held = new Map(Object.entries({ 'data-template-element': 'text', ...values }));
  const editor = { dispatchEvent: () => true, querySelectorAll: () => [field] };
  const field = {
    words: null, parentElement: editor,
    getAttribute: (name) => held.get(name) ?? null, setAttribute: (name, value) => { held.set(name, value); }, removeAttribute: (name) => { held.delete(name); },
    closest: () => editor, querySelector: () => field.words,
    append: (holder) => { field.words = holder; holder.remove = () => { field.words = null; }; },
    ownerDocument: { createElement: () => ({ textContent: '' }) },
  };
  return { editor, field };
}

test('Text is one element: its words, a Foundation type, and that type\'s values', () => {
  const sections = [...registeredSections('text', 'settings'), ...registeredSections('text', 'advanced')].filter(({ on }) => !on);
  assert.deepEqual(sections.map(({ title, properties }) => [title, ...properties.map(({ name }) => name)]), [
    ['Content', 'Type'], ['Typography', 'Size', 'Weight', 'Style', 'Line height', 'Align'], ['Appearance', 'Colour'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility'],
  ]);
  assert.equal(registeredElement('text').content, 'text');
  // The types are those of the Foundation page, by its names.
  const page = read('admin-station-foundation.js');
  assert.equal(property('type').choices.length, 12);
  for (const { name } of property('type').choices) assert.ok(page.includes(`'${name}'`), name);
});

test('every choice is drawn by a rule of its own from its registered token, never a typed value', () => {
  // The Layout every element shares is drawn with a div's.
  const drawn = `${css}\n${read('admin-station-template-properties.css')}`;
  for (const { id, choices } of registeredProperties('text').filter(({ id, devices }) => devices === 'follow' && id !== 'menu-place')) {
    for (const { code, token } of choices) {
      const rule = drawn.split('\n').find((line) => line.includes(`[data-template-${id}="${code}"]`));
      assert.ok(rule, `${id} ${code}`);
      if (token) assert.ok(rule.includes(`var(${token})`), `${id} ${code}`);
    }
  }
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\d(?:px|rem|em)\b/i);
  assert.match(read('admin-station-template-editor.css'), /@import "\.\/admin-station-template-text\.css";/);
});

test('a type offers only the weights it has, on each device, and one it does not have is not in effect', () => {
  const { editor, field } = text({ 'data-template-on-desktop-type': 'heading-large', 'data-template-on-desktop-weight': 'semibold', 'data-template-on-mobile-type': 'body-large' });
  const weights = (device) => choicesOnDevice(field, property('weight'), device).map(({ code }) => code);
  assert.deepEqual(weights('tablet'), ['light', 'regular', 'semibold']);
  assert.deepEqual(weights('mobile'), ['light', 'regular']);
  assert.equal(countsOnDevice(field, property('text-color'), 'mobile', 'added-b1'), true);
  for (const [device, shown] of [['desktop', 'semibold'], ['mobile', null]]) {
    field.setAttribute('data-template-weight', 'semibold');
    showTemplateText(editor, device);
    assert.equal(field.getAttribute('data-template-weight'), shown);
  }
  // It is Heading Large until a type is chosen, in the rules as in the registration.
  assert.deepEqual(choicesOnDevice(text().field, property('weight'), 'desktop').map(({ code }) => code), ['light', 'regular', 'semibold']);
  assert.equal(property('type').base, 'heading-large');
  assert.match(css, /\[data-template-element="text"\] \{[^}]*font-size: var\(--wex-admin-template-foundation-heading-large-size, var\(--wex-type-heading-large-font-size\)\);/);
});

test('the words are drawn as text, and what is typed in one go is one step', () => {
  const { editor, field } = text();
  for (const words of ['H', 'He', 'He<b>']) trackTyping(field, TEMPLATE_TEXT, words);
  showTemplateText(editor, 'desktop');
  assert.equal(field.words.textContent, 'He<b>');
  assert.equal(templateChangeCount(editor), 1);
  endTyping(field);
  trackTyping(field, TEMPLATE_TEXT, 'Hello');
  trackPropertyChange(field, 'data-template-on-desktop-size', '24');
  trackTyping(field, TEMPLATE_TEXT, 'Hello there');
  assert.equal(templateChangeCount(editor), 4);
  const back = () => { undoTemplateChange(editor); return field.getAttribute(TEMPLATE_TEXT); };
  assert.deepEqual([back(), back(), back(), back()], ['Hello', 'Hello', 'He<b>', null]);
  showTemplateText(editor, 'desktop');
  assert.equal(field.words, null);
  assert.doesNotMatch(read('admin-station-template-text.js'), /innerHTML/);
  // Leaving the field and saving both end it.
  assert.match(read('admin-station-template-text.js'), /onTyped: \(\) => endTyping\(field\)/);
  // Nothing here is the form set's field.
  for (const name of ['text', 'media', 'link']) assert.doesNotMatch(read(`admin-station-template-${name}.js`), /outlined-field/);
  assert.match(read('admin-station-template-form-editor.js'), /if \(selected\) endTyping\(selected\);\s*const writing = store\.persist/);
});

test('the words\' box has a fixed height the user can stretch, the same when focused', () => {
  const sheet = read('admin-station-property-controls.css');
  assert.match(sheet, /__lines > textarea \{[^}]*resize: vertical;/);
  assert.match(sheet, /__lines:focus-within::before \{ content: none; \}/);
  assert.match(read('admin-station-template-text.js'), /named: false,[^\n]*lines: 4,/);
});
