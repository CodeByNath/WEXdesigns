import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [source, css, formEditor, editorCss, canvas] = await Promise.all([
  'admin-station-template-devices.js', 'admin-station-template-devices.css',
  'admin-station-template-form-editor.js', 'admin-station-template-editor.css', 'admin-station-template-canvas.js',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('the top bar holds Desktop, Tablet and Mobile icon buttons, all three always shown', () => {
  assert.match(source, /\['desktop', 'computer-desktop', 'Desktop'\], \['tablet', 'device-tablet', 'Tablet'\], \['mobile', 'device-phone-mobile', 'Mobile'\]/);
  assert.match(source, /button\.setAttribute\('aria-label', label\);/);
  assert.match(source, /button\.setAttribute\('aria-pressed', String\(button\.dataset\.templateDeviceFor === device\)\);/);
  assert.match(source, /const reset = \(\) => draw\('desktop'\);/);
  assert.doesNotMatch(source, /aria-expanded|\.hidden/);
  assert.match(formEditor, /createTemplateBar\(document, devices\.element, leave\);/);
  assert.match(formEditor, /devices\.reset\(\);/);
  assert.doesNotMatch(formEditor, /createFieldStatus|data-field-off/);
});

test('the device switcher is flat, a line under the chosen device, from existing tokens only', () => {
  assert.match(editorCss, /@import "\.\/admin-station-template-devices\.css";/);
  assert.doesNotMatch(source, /wex-admin-editor-control /);
  assert.match(css, /aria-pressed="true"\][^{]*\{[^}]*box-shadow: inset 0 calc\(-1 \* var\(--wex-outer-ring-width\)\) 0 0 var\(--wex-color-on-accent\);/);
  assert.doesNotMatch(css, /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});

test('the build shell takes the chosen device width from the Foundation Break Points, Desktop the window width', async () => {
  const { breakPoints } = await import('../src/admin-station-break-points.js');
  const width = (/** @type {string} */ name) => breakPoints.find(([, device]) => device === name)?.[2];
  assert.deepEqual([width('Tablet'), width('Mobile')], ['1024px', '767px']);
  assert.match(source, /show\(device === 'desktop' \? null : breakPoints\.find\(\(\[, name\]\) => name\.toLowerCase\(\) === device\)\?\.\[2\] \?\? null\);/);
  assert.match(formEditor, /frame\.style\.setProperty\(DEVICE_INLINE_SIZE_PROPERTY, width\);\s*else frame\.style\.removeProperty\(DEVICE_INLINE_SIZE_PROPERTY\);/);
  // Desktop is the window's width, Laptop to Content Width, never what the Editor leaves; Tablet keeps its own; Mobile still narrows.
  assert.match(editorCss, /inline-size: var\(--wex-admin-template-device-inline-size, clamp\(var\(--wex-layout-max-laptop\), var\(--wex-admin-template-room, 100vw\), var\(--wex-layout-max-wide\)\)\);\s*max-inline-size: none;/);
  // The plus opens its choices in what shows of the page.
  assert.match(canvas, /const openWidth = Math\.min\(main\.clientWidth, Math\.max\(at\.width, menu\.offsetWidth\)\);/);
  // What is chosen by its layer may be out of view then.
  assert.match(formEditor, /const find = \(field\) => \{ choose\(field\); field\.scrollIntoView\(\{ block: 'nearest' \}\); \};/);
  assert.match(formEditor, /createTemplateLayers\(document, selected, find, /);
  assert.match(editorCss, /:has\(\[data-template-device="mobile"\]\)[^{]*> :is\(\.wex-admin-product-editor, \.wex-admin-template-outside\) \{\s*max-inline-size: 100%;/);
});
