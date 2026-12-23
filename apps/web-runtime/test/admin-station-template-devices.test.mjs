import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [source, css, formEditor, editorCss] = await Promise.all([
  'admin-station-template-devices.js', 'admin-station-template-devices.css',
  'admin-station-template-form-editor.js', 'admin-station-template-editor.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('the template Editor heading holds Desktop, Tablet and Mobile icon buttons in place of the On / Off switch', () => {
  assert.match(source, /\['desktop', 'computer-desktop', 'Desktop'\], \['tablet', 'device-tablet', 'Tablet'\], \['mobile', 'device-phone-mobile', 'Mobile'\]/);
  assert.match(source, /button\.setAttribute\('aria-label', label\);/);
  assert.match(formEditor, /header\.append\(heading, devices\.element\);/);
  assert.match(formEditor, /devices\.reset\(\);/);
  assert.doesNotMatch(formEditor, /createFieldStatus|data-field-off/);
});

test('Desktop alone shows until it is pressed, then Tablet and Mobile open beside it', () => {
  assert.match(source, /const reset = \(\) => draw\('desktop', false\);/);
  assert.match(source, /if \(own === 'desktop'\) button\.setAttribute\('aria-expanded', String\(open\)\);\s*else button\.hidden = !open;/);
  assert.match(source, /draw\(device, device !== 'desktop' \|\| button\.getAttribute\('aria-expanded'\) !== 'true'\);/);
  assert.match(css, /__item\[hidden\] \{\s*display: none;/);
});

test('the device switcher is separate circles from existing tokens only', () => {
  assert.match(editorCss, /@import "\.\/admin-station-template-devices\.css";/);
  assert.doesNotMatch(source, /wex-admin-editor-control /);
  assert.match(css, /border-radius: var\(--wex-action-button-icon-only-circular-radius\);/);
  assert.match(css, /background: var\(--wex-color-background-accent\);\s*color: var\(--wex-color-on-accent\);/);
  assert.match(css, /\[data-template-device-for="desktop"\]\[aria-pressed="true"\]\[aria-expanded="false"\][^{]*\{\s*background: var\(--wex-color-background-secondary\);/);
  assert.doesNotMatch(css, /\d(?:px|rem)\b|#[0-9a-f]{3,8}\b/i);
});

test('the build shell takes the chosen device width from the Foundation Break Points, Desktop the Content Width', async () => {
  const { breakPoints } = await import('../src/admin-station-foundation.js');
  const width = (/** @type {string} */ name) => breakPoints.find(([, device]) => device === name)?.[2];
  assert.deepEqual([width('Tablet'), width('Mobile')], ['1024px', '767px']);
  assert.match(source, /show\(device === 'desktop' \? null : breakPoints\.find\(\(\[, name\]\) => name\.toLowerCase\(\) === device\)\?\.\[2\] \?\? null\);/);
  assert.match(formEditor, /frame\.style\.setProperty\(DEVICE_INLINE_SIZE_PROPERTY, width\);\s*else frame\.style\.removeProperty\(DEVICE_INLINE_SIZE_PROPERTY\);/);
  assert.match(editorCss, /max-inline-size: var\(--wex-admin-template-device-inline-size, var\(--wex-layout-max-wide\)\);/);
});
