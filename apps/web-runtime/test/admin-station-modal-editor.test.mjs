import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const { modalActionChoices } = await import('../src/admin-station-modal-editor.js');
const [modal, modalCss, editorCss, entryCss] = await Promise.all([
  'admin-station-modal-editor.js', 'admin-station-modal-editor.css', 'admin-station-colour-editor.css', 'admin-station.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

const offered = (state) => modalActionChoices(state).map(({ action, disabled }) => (disabled ? `(${action})` : action));

test('footer actions follow the Drawer order of next action', () => {
  assert.deepEqual(offered({ dirty: false, publishable: false, resettable: false }), ['(publish)']);
  assert.deepEqual(offered({ dirty: false, publishable: false, resettable: true }), ['reset', '(publish)']);
  assert.deepEqual(offered({ dirty: true, publishable: false, resettable: true }), ['save', 'reset', '(publish)']);
  assert.deepEqual(offered({ dirty: true, publishable: true, resettable: true }), ['publish', 'save', 'reset']);
  assert.deepEqual(offered({ dirty: false, publishable: true, resettable: true }), ['publish', 'reset']);
});

test('the modal is built from the Drawer header, footer and menus, with three modes from three dots', () => {
  for (const name of ['drawer-header wex-admin-modal__header', 'drawer-header-label', 'drawer-header-menu-list', 'drawer-footer wex-admin-modal__footer', 'drawer-action-menu', 'drawer-action-choices']) {
    assert.ok(modal.includes(`wex-admin-shell__${name}`), name);
  }
  assert.match(modal, /\['default', 'Default'\], \['wide', 'Wide'\], \['full', 'Full width'\]/);
  assert.match(modal, /createMoreActionIcon\(document\)/);
  assert.match(modal, /createSystemIcon\(document, 'chevron-left'\)/);
  assert.match(modal, /createSystemIcon\(document, 'x'\)/);
});

test('sizes are composed from WEX spacing, and styles stay in CSS', () => {
  assert.match(modalCss, /--wex-admin-modal-inline-size: calc\(var\(--wex-space-64\) \* 9 \+ var\(--wex-space-4\)\);/);
  assert.match(modalCss, /--wex-admin-modal-inline-size: calc\(var\(--wex-space-64\) \* 11 \+ var\(--wex-space-16\)\);/);
  assert.match(modalCss, /\* 11 \/ 14/);
  assert.match(modalCss, /var\(--wex-overlay-glass-background\)/);
  assert.match(editorCss, /grid-template-columns: repeat\(9, var\(--wex-space-32\)\);/);
  for (const css of [modalCss, editorCss]) assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(/i);
  assert.doesNotMatch(modal, /\.style\b|setProperty|setAttribute\('style'|innerHTML/);
  for (const file of ['modal-editor', 'colour-editor']) assert.match(entryCss, new RegExp(`@import "\\./admin-station-${file}\\.css";`));
});
