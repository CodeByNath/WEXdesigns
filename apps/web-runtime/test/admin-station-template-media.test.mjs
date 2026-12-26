import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { registeredElement, registeredProperties, registeredSections } from '../src/admin-station-element-registration.js';
import { systemIconNames } from '../src/admin-station-system-icons.js';
import { imageValue, showTemplateMedia, storableImage, TEMPLATE_IMAGE, templateImage } from '../src/admin-station-template-media.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const css = read('admin-station-template-media.css');
const shared = read('admin-station-template-properties.css');
const sections = (type) => [...registeredSections(type, 'settings'), ...registeredSections(type, 'advanced')].map(({ title, properties }) => [title, ...properties.map(({ name }) => name)]);

function node(values = {}) {
  const held = new Map(Object.entries(values));
  return {
    children: [], getAttribute: (name) => held.get(name) ?? null, setAttribute: (name, value) => { held.set(name, value); },
    append(child) { this.children.push(child); }, replaceChildren(...next) { this.children = next; }, remove() { this.removed = true; },
  };
}

test('Image and Icon have their settings, each choice with a rule of its own', () => {
  assert.deepEqual(sections('image'), [['Content', 'Width', 'Shape', 'Fit'], ['Appearance', 'Radius', 'Shadow'], ['Border', 'Width', 'Colour'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility']]);
  assert.deepEqual(sections('icon'), [['Content', 'Icon', 'Size', 'Align'], ['Appearance', 'Colour', 'Background', 'Padding', 'Radius'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility']]);
  assert.equal(registeredElement('image').content, 'image');
  for (const { id, choices } of ['image', 'icon'].flatMap(registeredProperties).filter(({ devices }) => devices === 'follow')) {
    for (const { code, token } of choices) {
      const rule = (css + shared).split('\n').find((line) => line.includes(`[data-template-${id}="${code}"]`));
      assert.ok(rule, `${id} ${code}`);
      if (token) assert.ok(rule.includes(`var(${token})`), `${id} ${code}`);
    }
  }
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\d(?:px|rem|em)\b/i);
  const icons = registeredProperties('icon').find(({ id }) => id === 'icon').choices;
  for (const { code, icon } of icons) assert.ok(code === icon && systemIconNames.has(icon), code);
});

test('only a picture the host has stored can be saved', () => {
  const image = (src) => node({ 'data-template-element': 'image', [TEMPLATE_IMAGE]: imageValue({ src, alt: 'Reef' }) });
  assert.deepEqual(storableImage(image('https://media.example/reef.jpg')), { src: 'https://media.example/reef.jpg', alt: 'Reef' });
  for (const src of ['blob:http://localhost/1', 'http://media.example/a.jpg', 'javascript:alert(1)']) assert.equal(storableImage(image(src)), null, src);
  assert.equal(templateImage(node({ 'data-template-element': 'image' })), null);
});

test('the picture and the icon chosen are shown', () => {
  const document = { createElement: () => node(), createElementNS: () => node() };
  const image = node({ 'data-template-element': 'image', [TEMPLATE_IMAGE]: imageValue({ src: 'https://media.example/a.jpg', alt: 'A' }) });
  const icon = node({ 'data-template-element': 'icon', 'data-template-icon': 'cart' });
  const holder = node();
  Object.assign(image, { ownerDocument: document, querySelector: () => image.children[0] ?? null });
  Object.assign(icon, { ownerDocument: document, querySelector: () => holder });
  const editor = { querySelectorAll: () => [image, icon] };
  showTemplateMedia(editor);
  assert.deepEqual(['src', 'alt'].map((name) => image.children[0].getAttribute(name)), ['https://media.example/a.jpg', 'A']);
  assert.equal(holder.getAttribute('data-icon'), 'cart');
  image.getAttribute = (name) => (name === 'data-template-element' ? 'image' : null);
  icon.getAttribute = (name) => (name === 'data-template-element' ? 'icon' : null);
  showTemplateMedia(editor);
  assert.equal(image.children[0].removed, true);
  assert.equal(holder.getAttribute('data-icon'), 'star');
});
