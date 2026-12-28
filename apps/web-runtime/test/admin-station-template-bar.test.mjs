import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [bar, css, formEditor, editor, editorCss] = await Promise.all([
  'admin-station-template-bar.js', 'admin-station-template-bar.css', 'admin-station-template-form-editor.js',
  'admin-station-template-editor.js', 'admin-station-template-editor.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('the top bar holds the devices and a split button: Publish, and a menu that does not list it', () => {
  assert.match(bar, /element\.append\(devices, actions\);/);
  // The Editor's heading shows the name; the bar has it for screen readers only.
  assert.doesNotMatch(bar + css, /template-bar__name/);
  assert.match(bar, /setAttribute\('aria-label', `\$\{template/);
  assert.match(bar, /actions\.append\(eye, edit, root\);/);
  assert.match(bar, /root\.append\(publish, toggle, menu\);/);
  // Publish acts at once and is disabled until something changed; Save, Undo and Discard are offered then too.
  assert.match(bar, /publish\.addEventListener\('click', \(\) => \{\s*closeMenu\(\);\s*persist\('publish'\);/);
  // Told only once the host has confirmed it, or that it failed.
  assert.match(formEditor, /const result = await writing;[\s\S]*?ADMIN_TEMPLATE_SAVE_EVENT : ADMIN_TEMPLATE_PUBLISH_EVENT[\s\S]*?ADMIN_TEMPLATE_PERSIST_FAILED_EVENT/);
  assert.match(bar, /publish\.disabled = !state\?\.publishable \|\| state\.busy;\s*save\.hidden = !state\?\.saveable \|\| state\.busy;\s*undo\.hidden = !state\?\.canUndo;\s*discardAll\.hidden = !state\?\.changed \|\| state\.busy;/);
  assert.match(bar, /menuItem\('Preview'\);\s*const save = menuItem\('Save'\);\s*const conditions = menuItem\('Display Conditions'\);\s*const undo = menuItem\('Undo'\);\s*const discardAll = menuItem\('Discard'\);\s*const cancel = menuItem\('Cancel'\);/);
  assert.doesNotMatch(bar, /menuItem\('Publish'\)/);
  // The menu always opens, or nothing would leave the editor.
  assert.doesNotMatch(bar, /toggle\.disabled/);
  assert.match(bar, /cancel\.addEventListener\('click', \(\) => \{ closeMenu\(\); leave\(\); \}\);/);
  assert.match(bar, /show: \(template\) => \{ element\.hidden = template === null;/);
});

test('the bar is the frame\'s first row, outside what scrolls, and the Editor has no footer', () => {
  assert.match(editor, /content\.before\(formEditor\.bar\);/);
  assert.match(css, /\.wex-admin-template-bar \{[^}]*grid-area: header;[^}]*block-size: var\(--wex-admin-shell-header-size\);/);
  assert.match(css, /\.wex-admin-shell__drawer-action-choices \{\s*inset-block: calc\(100% \+ var\(--wex-space-4\)\) auto;/);
  // The eye, Edit, Publish and its chevron are Small buttons.
  assert.equal((bar.match(/wex-button wex-button--small/g) ?? []).length, 4);
  // Button paddings and gaps are the shared button's own (ADR 0010, ADR 0032): the bar sets none.
  assert.doesNotMatch(css, /padding-(?:block|inline)|\bgap:/);
  // The chevron alone is the darker action blue, after Publish's light blue and before the nothing-to-publish colours.
  assert.match(css, /\.wex-button--primary \+ \.wex-button--primary \{\s*--wex-button-background-default: var\(--wex-color-background-accent\);[^}]*--wex-button-foreground-default: var\(--wex-color-on-accent\);/);
  // The devices' own line parts the eye from Publish.
  assert.match(css, /\.wex-admin-shell__drawer-action-menu \{\s*border-inline-start: var\(--wex-border-width-default\) solid var\(--wex-color-background-accent\);/);
  // Publish never turns white, hovered or pressed.
  assert.doesNotMatch(css, /--wex-button-background-\w+: var\(--wex-color-on-accent\)/);
  assert.doesNotMatch(formEditor, /editor-footer|editorFooter/);
  assert.doesNotMatch(editorCss, /editor-footer/);
});

test('Templates is flush, its handle hidden, and while a template is edited the canvas is white on Desktop, grey on a device', () => {
  assert.match(editorCss, /@import "\.\/admin-station-template-bar\.css";/);
  assert.match(css, /> \.wex-admin-modal__surface \{\s*inline-size: 100%;\s*block-size: 100%;\s*padding: 0;/);
  assert.match(css, /__surface > \.wex-admin-modal__frame \{\s*border: 0;\s*border-radius: 0;/);
  assert.match(css, /__surface > \.wex-admin-shell__drawer-mode-control \{\s*display: none;/);
  assert.match(css, /\.wex-admin-template-main \{\s*background: var\(--wex-color-layer-01\);/);
  assert.match(css, /:has\(\[data-template-device="desktop"\]\) \.wex-admin-drawer-main\.wex-admin-template-main \{\s*background: var\(--wex-color-layer-02\);/);
  // The bar is the logo square's blue and shorter than the main Header, the logo square with it.
  assert.match(css, /\.wex-admin-template-bar \{[^}]*background: var\(--wex-color-background-accent-hover\);\s*color: var\(--wex-color-on-accent\);/);
  // A mouse press leaves no ring on the bar's buttons; keyboard focus keeps it.
  assert.match(css, /\.wex-admin-template-bar \.wex-button:not\(:focus-visible\) \{\s*--wex-outer-ring-color: transparent;\s*--wex-outer-ring-gap-color: transparent;/);
  // The logo square is the bar's dark blue too, only while a template is edited.
  assert.match(css, /\[data-editor-active\]\) \.wex-admin-shell__brand \{\s*background: var\(--wex-color-background-accent-hover\);/);
  assert.match(css, /\[data-editor-active\]\) \{\s*--wex-admin-shell-header-size: var\(--wex-space-48\);/);
  // The three flush rules are for the cards view too; every other rule is the editing view's only, and none is another Modal's.
  assert.equal((css.match(/data-admin-modal-owner="templates"/g) ?? []).length, (css.match(/\[data-admin-drawer-editing\]/g) ?? []).length + 3);
  assert.doesNotMatch(css.replace(/@media \(max-width: 767px\)/g, ''), /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});

test('Preview leads the Publish menu and shows the page alone, with Edit and Escape going back', async () => {
  const preview = await readFile(new URL('../src/admin-station-template-preview.css', import.meta.url), 'utf8');
  assert.match(editorCss, /@import "\.\/admin-station-template-preview\.css";/);
  assert.match(bar, /edit\.addEventListener\('click', leavePreview\);/);
  // The eye before Publish does the same in one click, and Edit takes its place meanwhile (Owner-directed, 28 December 2026).
  assert.match(bar, /eye\.append\(createSystemIcon\(document, 'eye'\)\);/);
  assert.match(bar, /edit\.setAttribute\('aria-label', 'Edit'\);\s*edit\.title = 'Edit';\s*edit\.append\(createSystemIcon\(document, 'pencil-square'\)\);/);
  assert.match(bar, /eye\.hidden = on;\s*edit\.hidden = !on;/);
  assert.match(bar, /for \(const each of \[eye, preview\]\) each\.addEventListener\('click'/);
  assert.match(bar, /element\.addEventListener\('keydown', onEscape\);/);
  // Opening or leaving a template always ends the preview.
  assert.match(formEditor, /bar\.setPreview\(false\);/);
  assert.match(preview, /> \.wex-admin-shell__sidebar \{\s*display: none;/);
  assert.match(preview, /\.wex-admin-drawer-connections \{\s*display: none;/);
  assert.match(preview, /outline: 0;\s*opacity: 1;/);
  assert.doesNotMatch(preview, /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});
