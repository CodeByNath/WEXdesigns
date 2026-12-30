import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { registeredElement, registeredProperties, registeredSections } from '../src/admin-station-element-registration.js';
import { systemIconNames } from '../src/admin-station-system-icons.js';
import { imageValue, showTemplateMedia, storableImage, TEMPLATE_IMAGE, templateImage } from '../src/admin-station-template-media.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const css = read('admin-station-template-media.css');
const shared = read('admin-station-template-properties.css');
const sections = (type) => [...registeredSections(type, 'settings'), ...registeredSections(type, 'advanced')].filter(({ on }) => !on).map(({ title, properties }) => [title, ...properties.map(({ name }) => name)]);

function node(values = {}) {
  const held = new Map(Object.entries(values));
  const drawn = new Map();
  return {
    drawn, style: { setProperty: (name, value) => { drawn.set(name, value); }, removeProperty: (name) => { drawn.delete(name); } },
    children: [], getAttribute: (name) => held.get(name) ?? null, setAttribute: (name, value) => { held.set(name, value); },
    append(child) { this.children.push(child); }, replaceChildren(...next) { this.children = next; }, remove() { this.removed = true; },
  };
}

test('Image and Icon have their settings, each choice with a rule of its own', () => {
  assert.deepEqual(sections('image'), [['Content', 'Source', 'Width', 'Height', 'Shape', 'Fit'], ['Appearance', 'Radius', 'Shadow'], ['Border', 'Width', 'Colour'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility']]);
  assert.deepEqual(sections('icon'), [['Content', 'Choose icon', 'Align', 'Size', 'Rotate', 'On hover'], ['Appearance', 'Colour', 'Colour', 'Background', 'Padding', 'Radius'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility']]);
  assert.equal(registeredElement('image').content, 'image');
  for (const { id, choices } of ['image', 'icon'].flatMap(registeredProperties).filter(({ id, devices }) => devices === 'follow' && id !== 'menu-place')) {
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

test('an Image has only the width and height the user typed, and none to begin with', () => {
  const [width, height] = ['image-width', 'image-height'].map((id) => registeredProperties('image').find((property) => property.id === id));
  assert.deepEqual([width.units, height.units, width.choices, height.choices, width.devices], [['px', 'pct'], ['px'], [], [], 'follow']);
  const image = node({ 'data-template-element': 'image' });
  Object.assign(image, { querySelector: () => null });
  const show = () => { showTemplateMedia({ querySelectorAll: () => [image] }); return [...image.drawn.values()]; };
  assert.deepEqual(show(), []);
  image.setAttribute('data-template-image-width', '50pct');
  image.setAttribute('data-template-image-height', '120px');
  assert.deepEqual(show(), ['50%', '120px']);
  // What is no size is never handed to the stylesheet.
  image.setAttribute('data-template-image-width', '50%;color:red');
  assert.deepEqual(show(), ['120px']);
  for (const side of ['width', 'height']) assert.ok(css.includes(`var(--wex-admin-template-image-${side})`), side);
});

test('a size is a slider with a field and its unit, and the picture is chosen from a wide preview', () => {
  const controls = read('admin-station-property-controls.js');
  assert.match(controls, /slider\.type = 'range'/);
  assert.match(controls, /SLIDER_END = Object\.freeze\(\{ px: 1440, pct: 100, deg: 360 \}\)/);
  assert.match(controls, /createSizeField[\s\S]*createSmallSelect\(document, `\$\{label\} unit`/);
  assert.match(read('admin-station-property-controls.css'), /property-size__slider::-webkit-slider-thumb \{[^}]*--wex-tab-navigation-editor-selected-background/);
  assert.match(shared, /\[data-property-size\] > \.wex-admin-property-size \{ grid-column: 1 \/ -1; \}/);
  assert.match(css, /image-content__preview \{[^}]*aspect-ratio: 21 \/ 9/);
});

test('an Icon looks as an Image does: a wide preview, and a typed size and turn', () => {
  const [icon, size, turn, hover] = ['icon', 'icon-size', 'icon-rotate', 'icon-hover-color'].map((id) => registeredProperties('icon').find((property) => property.id === id));
  assert.deepEqual([icon.control, icon.base, size.base, size.units, turn.units, hover.hoverOf], ['preview', 'star', '24px', ['px'], ['deg'], 'icon-color']);
  // Its size with nothing typed is the token the stylesheet draws.
  assert.match(css, /--wex-admin-template-icon-size: var\(--wex-icon-size-24\);/);
  const field = node({ 'data-template-element': 'icon' });
  Object.assign(field, { querySelector: () => null });
  const show = () => { showTemplateMedia({ querySelectorAll: () => [field] }); return [...field.drawn.entries()]; };
  assert.deepEqual(show(), []);
  field.setAttribute('data-template-icon-size', '48px');
  field.setAttribute('data-template-icon-rotate', '45deg');
  assert.deepEqual(show(), [['--wex-admin-template-icon-size', '48px'], ['--wex-admin-template-icon-rotate', '45deg']]);
  assert.match(css, /rotate: var\(--wex-admin-template-icon-rotate\);/);
  assert.equal(css.split('\n').filter((line) => line.includes('[data-template-icon-hover-color') && line.includes(']:hover >')).length, 19);
  // The two previews are drawn alike, but an icon stands on a checkerboard: it has no background of its own.
  const drawn = (sheet, name) => new RegExp(`\\.${name} \\{([^}]*)\\}`).exec(sheet)[1];
  const mine = drawn(read('admin-station-property-controls.css'), 'wex-admin-property-preview__trigger');
  const images = drawn(css, 'wex-admin-template-image-content__preview');
  for (const rule of ['aspect-ratio', 'border', 'border-radius']) {
    const value = (body) => new RegExp(`\\n  ${rule}: ([^;]*);`).exec(body)[1];
    assert.equal(value(mine), value(images), rule);
  }
  assert.match(mine, /background: repeating-conic-gradient\(var\(--wex-color-light\) /);
});
