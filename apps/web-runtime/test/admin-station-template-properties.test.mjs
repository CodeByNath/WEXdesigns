import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { propertiesByDevice, registeredSections } from '../src/admin-station-element-registration.js';
import { breakPoints } from '../src/admin-station-break-points.js';
import { colourPresets } from '../src/admin-station-foundation.js';
import { systemIconNames } from '../src/admin-station-system-icons.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const css = read('admin-station-template-properties.css');
const visibility = read('admin-station-template-visibility.css');
const source = read('admin-station-template-properties.js') + read('admin-station-property-sections.js');
const controls = read('admin-station-property-controls.js');
/** What has a meaning only on a Header's Main wrapper or in a Menu is tested in `website-scroll.test.mjs`. */
const everywhere = (type, tab) => registeredSections(type, tab).filter(({ on }) => !on);
const sections = [...everywhere('div', 'settings'), ...everywhere('div', 'advanced')];
const properties = sections.flatMap((section) => section.properties);
const choices = (name) => properties.find(({ id }) => id === name).choices;
const codes = (name) => choices(name).map(({ code }) => code);

test('a div has its properties in sections', () => {
  assert.deepEqual(sections.map(({ title, properties: rows }) => [title, ...rows.map(({ name }) => name)]), [
    ['Content', 'Element', 'Width', 'Content width', 'Padding', 'Side padding', 'Overflow'],
    ['Items', 'Direction', 'Justify', 'Align', 'Wrap', 'Column gap', 'Row gap'], ['Appearance', 'Background', 'Radius', 'Shadow'],
    ['Border', 'Width', 'Colour'], ['Layout', 'Align self', 'Size', 'Order'], ['Visibility', 'Visibility'],
  ]);
  assert.deepEqual(codes('direction'), ['row', 'column', 'row-reverse', 'column-reverse']);
  assert.deepEqual(codes('tag'), ['div', 'header', 'footer', 'main', 'article', 'section', 'aside', 'nav', 'a']);
  assert.deepEqual(codes('overflow'), ['visible', 'hidden', 'scroll', 'auto']);
  // 0 and None come first: they take away what a wider device has.
  for (const name of ['radius', 'shadow', 'border']) assert.equal(codes(name)[0], 'none');
  for (const name of ['padding', 'column-gap', 'row-gap']) assert.equal(codes(name)[0], '0');
  assert.deepEqual(codes('wrap'), ['no-wrap', 'wrap']);
});

test('the Foundation page and the registration name the colours and widths alike', () => {
  assert.deepEqual(choices('background').map(({ code, name }) => [code, name]), colourPresets.map((preset) => [...preset]));
  assert.deepEqual(choices('width').slice(1).map(({ name }) => name), breakPoints.slice(0, 2).map(([, device, width]) => `${device} ${parseInt(width, 10)}`));
});

test('every choice is drawn by a rule of its own from its registered token, never a typed value', () => {
  // The Element looks the same whichever it is.
  assert.doesNotMatch(css, /data-template-tag/);
  for (const { id, choices: each } of properties.filter(({ devices }) => devices === 'follow')) {
    for (const { code, token } of each) {
      const rules = css.split('\n').filter((line) => line.includes(`[data-template-${id}="${code}"]`));
      assert.ok(rules.length, `${id} ${code}`);
      if (token) assert.ok(rules.some((rule) => rule.includes(`var(${token})`)), `${id} ${code} ${token}`);
    }
  }
  assert.match(visibility, /\[data-template-visibility="hide"\]/);
  // The Owner-approved Round choice is the same 9999px pill as the shrunk Header (ADR 0046).
  assert.match(css, /\[data-template-radius="round"\] \{ border-radius: 9999px; \}/);
  for (const each of [css.replace('border-radius: 9999px;', ''), visibility, read('admin-station-property-controls.css')]) assert.doesNotMatch(each, /#[0-9a-f]{3,8}\b|\d(?:px|rem|em)\b/i);
  assert.doesNotMatch(source + controls, /\.style\b/);
});

test('the Editor lists no property or choice of its own; the registration and the shared controls are the only ones', () => {
  assert.doesNotMatch(source, /choices: \[|'Padding'|'Radius'|createElement\('button'\);[\s\S]*role', 'menu/);
  // The controls know no template, storage or history.
  assert.doesNotMatch(controls, /admin-station-template|data-template|trackPropertyChange/);
  for (const { choices: each } of properties) for (const { icon } of each) if (icon) assert.ok(systemIconNames.has(icon), icon);
  assert.deepEqual(propertiesByDevice('separate'), ['visibility']);
});

test('a row is a name and a small WEX control, and every div has the same set, the Main wrapper being one', () => {
  // The Search Input Small's field with the Dropdown Menu Small, or buttons on the Editor track.
  assert.match(controls, /'wex-search-input wex-search-input--small wex-admin-property-select'/);
  assert.match(controls, /'wex-dropdown-menu--small wex-admin-property-select__menu'/);
  assert.match(controls, /'wex-admin-editor-control__item'/);
  assert.deepEqual(properties.filter(({ control }) => control === 'buttons').map(({ id }) => id), ['direction', 'wrap', 'radius', 'border', 'align-self', 'flex-size', 'order']);
  assert.match(controls, /\[DEFAULT, \.\.\.choices\]/);
  // Each section is the Editor's accordion, open at first, and stays as it was left; no line under the last.
  assert.match(source, /'wex-admin-accordion__header wex-type-navigation-small-semibold'/);
  assert.match(source, /const closed = new Set\(\);/);
  assert.match(source, /if \(!closed\.delete\(key\)\) closed\.add\(key\);/);
  assert.match(css, /\.wex-admin-template-section:last-child \{\s*border-block-end: 0;/);
  // Its chevron starts on the content line, level with the rows below it.
  assert.match(css, /\.wex-admin-accordion__header > svg \{\s*margin-inline-start: calc\(-1 \* var\(--wex-space-4\)\);/);
  // Elements are added in Layers and on the canvas (a plus and rows here were tried and taken out).
  assert.doesNotMatch(source + css, /createTemplateElementMenu|template-content(?!-width)/);
  const editor = read('admin-station-template-form-editor.js');
  assert.match(editor, /createTemplateProperties\(document, selected, devices, tab, colours\.choices\(\)\)/);
  // One set of rules draws both, never the wrapper alone, but for the padding each has by default.
  assert.doesNotMatch(css, /^\.wex-admin-template-(?:canvas|body-element)(?::not\(\[data-template-(?!padding\])|\[)/m);
  // Its icon takes no room once it holds elements: its padding is all the room there is.
  assert.match(css, /__placeholder \{\s*display: none;/);
  assert.doesNotMatch(css, /padding-block-start: (?:calc|var)/);
  // Going back draws the Editor again, so the dropdowns show the values put back.
  assert.match(editor, /layers\.replaceChildren\(\);\s*drawSettings\(\);/);
});

test('every element has the same Layout and Visibility in Advanced, and the one around it lays it out', () => {
  const shared = everywhere('div', 'advanced');
  assert.deepEqual(shared.map(({ title }) => title), ['Layout', 'Visibility']);
  for (const type of ['text', 'image', 'icon']) assert.deepEqual(everywhere(type, 'advanced'), shared, type);
  // Each differs by device, and None takes away what a wider device has.
  for (const { devices } of shared[0].properties) assert.equal(devices, 'follow');
  for (const name of ['flex-size', 'order']) assert.equal(codes(name)[0], 'none');
  // Without a flex parent none of them would show, so an element that holds any lays them out.
  assert.equal(css.split(':is(.wex-admin-template-canvas, .wex-admin-template-body-element):has(> .wex-admin-template-body-element)').length, 3);
  // A Width's own margins do not keep it from its place.
  assert.match(css, /:not\(\[data-template-direction\^="row"\]\) > \.wex-admin-template-body-element\[data-template-align-self\] \{ margin-inline: 0; \}/);
});

test('Visibility is the Editor\'s own On / Off switch for each device, its words size 12', () => {
  assert.deepEqual(choices('visibility').map(({ code, name }) => [code, name]), [['show', 'On'], ['hide', 'Off']]);
  assert.match(controls, /if \(control === 'switch'\) return createSwitch\(/);
  assert.match(visibility, /> \.wex-admin-field-status \{[^}]*font-size: var\(--wex-type-size-12\);/);
});

test('Default is the Foundation\'s own spacing: page padding on the Main wrapper alone, 8 in a Div, the grid gap between, unless the business set its own', () => {
  const rule = (start) => css.split('\n').filter((line) => line.startsWith(start) && line.includes(':not([data-template-padding])'));
  assert.match(rule('.wex-admin-template-canvas')[0], /padding: var\(--wex-admin-template-foundation-main-wrapper-padding, var\(--wex-space-8\)\); --wex-admin-template-padding-inline: var\(--wex-admin-template-side-padding, var\(--wex-admin-template-foundation-main-wrapper-padding, var\(--wex-layout-page-padding\)\)\);/);
  assert.match(rule('.wex-admin-modal:has([data-template-device="mobile"])')[0], /padding-inline: var\(--wex-admin-template-side-padding, var\(--wex-admin-template-foundation-main-wrapper-padding, var\(--wex-layout-page-padding-compact\)\)\);/);
  assert.match(rule('.wex-admin-template-body-element')[0], /\[data-template-element="div"\] \{ --wex-admin-template-padding: var\(--wex-admin-template-foundation-div-padding, var\(--wex-space-8\)\);/);
  assert.match(css, /flex-direction: column;\s*gap: var\(--wex-admin-template-foundation-items-row-gap, var\(--wex-layout-grid-gap\)\) var\(--wex-admin-template-foundation-items-column-gap, var\(--wex-layout-grid-gap\)\);/);
});
