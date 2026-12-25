import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { TEMPLATE_SECTIONS } from '../src/admin-station-template-properties.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const foundation = (name) => readFileSync(new URL(`../../../packages/wex/src/foundations/${name}.css`, import.meta.url), 'utf8');
const css = read('admin-station-template-properties.css');
const source = read('admin-station-template-properties.js');
const properties = TEMPLATE_SECTIONS.flatMap(([, rows]) => rows);
const codes = (name) => properties.find(({ property }) => property === name).choices.map(([code]) => code);

test('the Main wrapper has its eight properties in three sections, each with the Foundation\'s values only', () => {
  assert.deepEqual(TEMPLATE_SECTIONS.map(([title, rows]) => [title, ...rows.map(({ name }) => name)]), [
    ['Layout', 'Width', 'Padding', 'Gap'], ['Appearance', 'Background', 'Radius', 'Shadow'], ['Border', 'Width', 'Colour'],
  ]);
  const spaces = [...foundation('spacing').matchAll(/--wex-space-(\d+):/g)].map(([, size]) => size);
  assert.deepEqual(codes('padding'), spaces);
  assert.deepEqual(codes('gap'), spaces);
  assert.deepEqual(codes('width'), ['full', '1440', '1200']);
  assert.equal(codes('background').length, 18);
  const colours = foundation('colour') + foundation('chromatic-tokens.generated');
  for (const colour of codes('background')) assert.match(colours, new RegExp(`--wex-color-${colour}:`));
  for (const colour of codes('border-color')) assert.match(colours, new RegExp(`--wex-color-border-${colour}:`));
});

test('every choice is drawn by a rule of its own from a WEX token, never a typed value', () => {
  for (const { property, choices } of properties) {
    for (const [code] of choices) assert.ok(css.includes(`[data-template-${property}="${code}"]`), `${property} ${code}`);
  }
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\d(?:px|rem|em)\b/i);
  assert.doesNotMatch(source, /\.style\b/);
});

test('a row is a name and a small WEX control, and only the Main wrapper is filled', () => {
  // The Search Input Small's field with the Dropdown Menu Small, or buttons on the Editor track.
  assert.match(source, /'wex-search-input wex-search-input--small wex-admin-template-select'/);
  assert.match(source, /'wex-dropdown-menu--small wex-admin-template-select__menu'/);
  assert.match(source, /'wex-admin-editor-control__item'/);
  assert.deepEqual(properties.filter(({ buttons }) => buttons).map(({ property }) => property), ['radius', 'border']);
  assert.match(source, /\[\[DEFAULT, 'Default'\], \.\.\.choices\]/);
  // Each section is the Editor's accordion, open at first, and stays as it was left; no line under the last.
  assert.match(source, /'wex-admin-accordion__header wex-type-navigation-small-semibold'/);
  assert.match(source, /const closed = new Set\(\);/);
  assert.match(source, /if \(!closed\.delete\(title\)\) closed\.add\(title\);/);
  assert.match(css, /\.wex-admin-template-section:last-child \{\s*border-block-end: 0;/);
  // Its chevron starts on the content line, level with the rows below it.
  assert.match(css, /\.wex-admin-accordion__header > svg \{\s*margin-inline-start: calc\(-1 \* var\(--wex-space-4\)\);/);
  // Elements are added in Layers and on the canvas (a plus and rows here were tried and taken out).
  assert.doesNotMatch(source + css, /createTemplateElementMenu|template-content/);
  const editor = read('admin-station-template-form-editor.js');
  assert.match(editor, /if \(!content \|\| !selected \|\| selected\.parentElement !== form\(\)\) return;/);
  // Going back draws the Editor again, so the dropdowns show the values put back.
  assert.match(editor, /layers\.replaceChildren\(\);\s*drawContent\(\);/);
});
