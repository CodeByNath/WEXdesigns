import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const { modalActionChoices } = await import('../src/admin-station-modal-editor.js');
const [modal, modalCss, editorCss, entryCss] = await Promise.all([
  'admin-station-modal-editor.js', 'admin-station-modal-editor.css', 'admin-station-colour-editor.css', 'admin-station.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

const offered = (state) => modalActionChoices(state).map(({ action, disabled }) => (disabled ? `(${action})` : action));

test('footer actions follow the Drawer editor order, with Publish disabled while there is nothing to publish', () => {
  assert.deepEqual(offered({ dirty: false, publishable: false, saveable: true }), ['(publish)']);
  assert.deepEqual(offered({ dirty: true, publishable: false, saveable: true }), ['save', 'discard', '(publish)']);
  assert.deepEqual(offered({ dirty: true, publishable: true, saveable: true }), ['publish', 'save', 'discard']);
  assert.deepEqual(offered({ dirty: false, publishable: true, saveable: true }), ['publish']);
  assert.deepEqual(offered({ dirty: true, publishable: false, saveable: false }), ['(save)', 'discard', '(publish)']);
});

test('the modal is built like the Drawer: header, options menu, footer with Undo, and the left handle', () => {
  for (const name of ['drawer-header wex-admin-modal__header', 'drawer-header-icon', 'drawer-header-label', 'drawer-header-menu-list', 'drawer-footer wex-admin-modal__footer', 'drawer-action-menu', 'drawer-action-choices', 'drawer-mode-control']) {
    assert.ok(modal.includes(`wex-admin-shell__${name}`), name);
  }
  assert.match(modal, /\['publish', 'Publish'\], \['save', 'Save'\], \['discard', 'Discard'\]/);
  assert.match(modal, /cancel\.textContent = 'Cancel';/);
  // Undo goes back one step; Discard reverts the session. Both are offered.
  assert.match(modal, /'Undo last change'\);[\s\S]*footerActions\.append\(undo, actionRoot\);/);
  assert.doesNotMatch(modal + modalCss, /data-admin-modal-step|chevron-right|focusStep/);
  assert.match(modal, /undo\.disabled = busy \|\| !state\.canUndo;/);
  assert.match(modal, /MENU_LABELS = \{ reset: 'Reset', remove: 'Remove' \}/);
  assert.match(modal, /const MODES = \['default', 'wide', 'full'\];/);
  assert.match(modal, /mountModeHandle\(handle, \{[\s\S]*edges: 2,/);
  assert.match(modal, /closest\('\[data-sidebar-control\], \.wex-admin-shell__sidebar-tab--group'\)/);
  assert.match(modalCss, /\.wex-admin-modal \{[^}]*z-index: 1;\s*grid-area: main;/);
  for (const glyph of ['chevron-left', 'x']) assert.ok(modal.includes(`'${glyph}'`), glyph);
  assert.match(modal, /createMoreActionIcon\(document\)/);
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
