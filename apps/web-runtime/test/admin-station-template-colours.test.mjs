import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inkFor } from '../src/admin-station-colour-math.js';
import { foundationProfileStoreFor, setFoundationProfileAdapter, swatchKey } from '../src/admin-station-foundation-profile.js';
import { createTemplateColours } from '../src/admin-station-template-colours.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';

const css = readFileSync(new URL('../src/admin-station-template-properties.css', import.meta.url), 'utf8');

/** Just enough of an element: attributes and the properties set on it. */
class HTMLElement {
  constructor(values = {}) { this.held = new Map(Object.entries(values)); this.properties = new Map(); }
  get style() { return { setProperty: (name, value) => this.properties.set(name, value), removeProperty: (name) => this.properties.delete(name) }; }
  getAttribute(name) { return this.held.get(name) ?? null; }
  setAttribute(name, value) { this.held.set(name, value); }
  removeAttribute(name) { this.held.delete(name); }
}
globalThis.HTMLElement = HTMLElement;

test('a changed colour and an added one reach the divs, and go when they are taken back', () => {
  const shell = new HTMLElement();
  const main = new HTMLElement();
  const store = foundationProfileStoreFor(shell);
  const colours = createTemplateColours(shell, main);
  const changed = new HTMLElement({ 'data-template-background': 'accent' });
  const added = new HTMLElement({ 'data-template-background': 'added-b1', 'data-template-border-color': 'added-s1' });
  const editor = { querySelectorAll: () => [changed, added] };
  colours.show(editor, 'desktop');
  assert.deepEqual([main.properties.size, changed.getAttribute('data-template-ink'), colours.choices()], [0, null, []]);

  store.preview('accent', '#ffee00');
  store.preview(swatchKey('s1'), { id: 's1', group: 'system', name: 'Note', value: '#00ff00' });
  store.preview(swatchKey('b1'), { id: 'b1', group: 'base', name: 'Brand', value: '#220044' });
  colours.show(editor, 'desktop');
  assert.deepEqual([...main.properties], [['--wex-admin-template-colour-accent', '#ffee00']]);
  assert.equal(changed.getAttribute('data-template-ink'), inkFor('#ffee00'));
  // Base colours first, as on the Foundation page.
  assert.deepEqual(colours.choices(), [{ code: 'added-b1', name: 'Brand' }, { code: 'added-s1', name: 'Note' }]);
  assert.deepEqual([...added.properties], [['--wex-admin-template-added-background', '#220044'], ['--wex-admin-template-added-border', '#00ff00']]);
  assert.equal(added.getAttribute('data-template-ink'), 'white');

  store.preview('accent', null);
  store.preview(swatchKey('b1'), null);
  colours.show(editor, 'desktop');
  assert.equal(main.properties.size, 0);
  assert.deepEqual([...added.properties.keys()], ['--wex-admin-template-added-border']);
  assert.deepEqual([changed, added].map((field) => field.getAttribute('data-template-ink')), [null, null]);
});

test('an added colour is offered once it is saved', async () => {
  const shell = new HTMLElement();
  const held = new Map();
  setFoundationProfileAdapter(shell, createTestFoundationProfileAdapter({ getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } }));
  const store = foundationProfileStoreFor(shell);
  const colours = createTemplateColours(shell, new HTMLElement());
  store.preview(swatchKey('b1'), { id: 'b1', group: 'base', name: 'Brand', value: '#220044' });
  assert.deepEqual(colours.choices(), []);
  await store.save(swatchKey('b1'));
  assert.deepEqual(colours.choices(), [{ code: 'added-b1', name: 'Brand' }]);
  assert.equal(await store.remove(swatchKey('b1')), true);
  assert.deepEqual(colours.choices(), []);
});

test('the business\'s colours are drawn in place of the token, which stays without them, and never change a WEX colour', () => {
  for (const colour of ['accent', 'light-grey', 'red-light']) assert.ok(css.includes(`var(--wex-admin-template-colour-${colour}, var(--wex-color-${colour}))`));
  for (const border of ['subtle', 'primary', 'strong', 'interactive']) assert.ok(css.includes(`var(--wex-admin-template-border-${border}, var(--wex-color-border-${border}))`));
  assert.match(css, /\[data-template-background\^="added-"\] \{ background: var\(--wex-admin-template-added-background, transparent\); \}/);
  // An added colour is never taken from a div around it.
  assert.match(css, /--wex-admin-template-added-background: initial;\s*--wex-admin-template-added-border: initial;/);
  const source = readFileSync(new URL('../src/admin-station-template-colours.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /'--wex-color-/);
});
