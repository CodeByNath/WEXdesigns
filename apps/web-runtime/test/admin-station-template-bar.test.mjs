import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [bar, css, formEditor, editor, editorCss] = await Promise.all([
  'admin-station-template-bar.js', 'admin-station-template-bar.css', 'admin-station-template-form-editor.js',
  'admin-station-template-editor.js', 'admin-station-template-editor.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('the top bar holds the devices and Publish, with Undo above Discard and Cancel last in its menu', () => {
  assert.match(bar, /element\.append\(devices, actions\);/);
  // The Editor's heading shows the name; the bar has it for screen readers only.
  assert.doesNotMatch(bar + css, /template-bar__name/);
  assert.match(bar, /setAttribute\('aria-label', `\$\{template/);
  assert.match(bar, /actions\.append\(edit, root\);/);
  assert.match(bar, /\[data-admin-editor-action="discard"\]'\)\?\.before\(undo\);/);
  assert.match(bar, /undo\.hidden = steps === 0;/);
  assert.match(bar, /menu\.append\(cancel\);\s*root\.append\(toggle, menu\);/);
  // The menu always opens, or nothing would leave the editor.
  assert.doesNotMatch(bar, /toggle\.disabled/);
  assert.match(bar, /cancel\.addEventListener\('click', \(\) => \{ closeMenu\(\); leave\(\); \}\);/);
  assert.match(bar, /\['publish', 'Publish'\], \['save', 'Save'\], \['discard', 'Discard'\]/);
  assert.match(bar, /show: \(template\) => \{ element\.hidden = template === null;/);
});

test('the bar is the frame\'s first row, outside what scrolls, and the Editor has no footer', () => {
  assert.match(editor, /content\.before\(formEditor\.bar\);/);
  assert.match(css, /\.wex-admin-template-bar \{[^}]*grid-area: header;[^}]*block-size: var\(--wex-admin-shell-header-size\);/);
  assert.match(css, /\.wex-admin-shell__drawer-action-choices \{\s*inset-block: calc\(100% \+ var\(--wex-space-4\)\) auto;/);
  // Edit and Publish are Small buttons.
  assert.equal((bar.match(/wex-button wex-button--small/g) ?? []).length, 2);
  // Button paddings and gaps are the shared button's own (ADR 0010, ADR 0038): the bar sets none.
  assert.doesNotMatch(css, /padding-(?:block|inline)|\bgap:/);
  assert.doesNotMatch(formEditor, /editor-footer|editorFooter/);
  assert.doesNotMatch(editorCss, /editor-footer/);
});

test('while a template is edited the frame is flush, its handle hidden and the canvas white on Desktop, grey on a device', () => {
  assert.match(editorCss, /@import "\.\/admin-station-template-bar\.css";/);
  assert.match(css, /__surface\[data-admin-drawer-editing\] \{\s*inline-size: 100%;\s*block-size: 100%;\s*padding: 0;/);
  assert.match(css, /> \.wex-admin-modal__frame \{\s*border: 0;\s*border-radius: 0;/);
  assert.match(css, /> \.wex-admin-shell__drawer-mode-control \{\s*display: none;/);
  assert.match(css, /\.wex-admin-template-main \{\s*background: var\(--wex-color-layer-01\);/);
  assert.match(css, /:has\(\[data-template-device="desktop"\]\) \.wex-admin-drawer-main\.wex-admin-template-main \{\s*background: var\(--wex-color-layer-02\);/);
  // The bar is the logo square's blue and shorter than the main Header, the logo square with it.
  assert.match(css, /\.wex-admin-template-bar \{[^}]*background: var\(--wex-color-background-accent\);\s*color: var\(--wex-color-on-accent\);/);
  assert.match(css, /\[data-editor-active\]\) \{\s*--wex-admin-shell-header-size: var\(--wex-space-48\);/);
  // Every flush rule is the editing view's only: the cards view keeps its frame.
  assert.equal((css.match(/data-admin-modal-owner="templates"/g) ?? []).length, (css.match(/\[data-admin-drawer-editing\]/g) ?? []).length);
  assert.doesNotMatch(css.replace(/@media \(max-width: 767px\)/g, ''), /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});

test('Preview leads the Publish menu and shows the page alone, with Edit and Escape going back', async () => {
  const preview = await readFile(new URL('../src/admin-station-template-preview.css', import.meta.url), 'utf8');
  assert.match(editorCss, /@import "\.\/admin-station-template-preview\.css";/);
  assert.ok(bar.indexOf('menu.append(preview);') < bar.indexOf('of EDITOR_ACTIONS)'));
  assert.match(bar, /edit\.addEventListener\('click', leavePreview\);/);
  assert.match(bar, /element\.addEventListener\('keydown', onEscape\);/);
  // Opening or leaving a template always ends the preview.
  assert.match(formEditor, /bar\.setPreview\(false\);/);
  assert.match(preview, /> \.wex-admin-shell__sidebar \{\s*display: none;/);
  assert.match(preview, /\.wex-admin-drawer-connections \{\s*display: none;/);
  assert.match(preview, /outline: 0;\s*opacity: 1;/);
  assert.doesNotMatch(preview, /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});
