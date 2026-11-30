import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [foundation, foundationCss, navigation, entryCss] = await Promise.all([
  'admin-station-foundation.js', 'admin-station-foundation.css', 'admin-station-navigation.js', 'admin-station.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('Foundation mounts Colours and Status modules from the shared module frame', () => {
  assert.match(navigation, /if \(selected\.dataset\.sidebarTab === FOUNDATION_OWNER\) \{\s*mountFoundationBody\(shell\);/);
  assert.match(foundation, /createOverviewFrame\(document, \{ title, titleId \}\)/);
  assert.match(foundation, /createModule\('Colours', 'wex-admin-colours-title', colourSwatches\)/);
  assert.match(foundation, /createModule\('Status', 'wex-admin-status-title', statusSwatches\)/);
  assert.match(entryCss, /@import "\.\/admin-station-foundation\.css";/);
});

test('each module prints a 3 by 3 swatch group, side by side, from the root colour tokens', () => {
  const names = [...foundation.matchAll(/\['([a-z-]+)', '([A-Za-z0-9 ]+)'\]/g)];
  assert.deepEqual(names.map((match) => match[2]), [
    'Accent 1', 'Black', 'White',
    'Accent 2', 'Dark', 'Light',
    'Accent 3', 'Dark Grey', 'Light Grey',
    'Warning 1', 'Success 1', 'Error 1',
    'Warning 2', 'Success 2', 'Error 2',
    'Warning 3', 'Success 3', 'Error 3',
  ]);
  assert.match(foundation, /mount\.append\(colours\.frame, statuses\.frame\)/);
  assert.match(foundationCss, /repeat\(auto-fit, minmax\(min\(100%, calc\(var\(--wex-space-64\) \* 7\)\), 1fr\)\)/);
  names.forEach(([, colour]) => assert.match(foundationCss, new RegExp(`__square--${colour} \\{ background: var\\(--wex-color-${colour}\\); \\}`)));
  assert.match(foundationCss, /grid-template-columns: 1fr 1fr 1fr;/);
  assert.match(foundationCss, /__swatches \{[^}]*gap: var\(--wex-space-16\);/);
  assert.match(foundationCss, /__swatch \{[^}]*padding-block-end: var\(--wex-space-8\);\s*overflow: hidden;\s*border: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);\s*border-radius: var\(--wex-radius-large\);/);
  assert.match(foundationCss, /__meta \{[^}]*padding-inline: var\(--wex-space-8\) var\(--wex-space-4\);/);
  // Each group sits in the content wrapper used by the service modules.
  assert.match(foundationCss, /__swatches \{[^}]*border: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);\s*border-radius: var\(--wex-radius-large\);/);
  // Each colour block stretches across its column; only its height is fixed.
  assert.doesNotMatch(foundationCss, /inline-size: var|justify-items/);
  assert.doesNotMatch(foundationCss, /#[0-9a-f]{3,8}\b|rgb\(/i);
  assert.doesNotMatch(foundation, /\.style\b|innerHTML/);
});

test('each colour shows its HEX and an eyedropper that opens it in the modal editor', async () => {
  const editor = await readFile(new URL('../src/admin-station-colour-editor.js', import.meta.url), 'utf8');
  assert.match(editor, /value\.textContent = shown \? shown\.slice\(1\)\.toUpperCase\(\) : '';/);
  assert.match(foundation, /createSystemIcon\(document, 'eye-dropper'\)/);
  assert.match(foundation, /openAdminModalEditor\(shell, \{ owner: `foundation-colour-\$\{colour\}`, label: name, body: editor\.element, actions: editor\.actions, onClose: editor\.close, trigger: edit \}\)/);
  assert.match(editor, /element\.append\(heading\(document, 'Custom colour'\), picker\.element, heading\(document, 'Presets'\), list\);/);
  assert.match(foundation, /WexFoundationColourNameSchema\.options\.map/);
  // Nothing is saved without a chosen action.
  assert.doesNotMatch(foundation, /store\.(save|publish)\(/);
});

test('on small screens the eyedropper is hidden and its button covers the card', () => {
  assert.match(foundationCss, /@media \(max-width: 767px\) \{[\s\S]*__meta > button \{\s*position: absolute;\s*inset: 0;[\s\S]*opacity: 0;/);
  assert.match(foundationCss, /__meta > button > svg \{ display: none; \}/);
  assert.match(foundationCss, /__meta \{\s*justify-content: center;[^}]*text-align: center;/);
  assert.match(foundationCss, /__meta > button:focus-visible \{[^}]*opacity: 1;/);
});
