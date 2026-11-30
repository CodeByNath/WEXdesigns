import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [foundation, foundationCss, navigation, entryCss] = await Promise.all([
  'admin-station-foundation.js', 'admin-station-foundation.css', 'admin-station-navigation.js', 'admin-station.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('Foundation mounts a Colours module from the shared module frame', () => {
  assert.match(navigation, /if \(selected\.dataset\.sidebarTab === FOUNDATION_OWNER\) \{\s*mountFoundationBody\(shell\);/);
  assert.match(foundation, /createOverviewFrame\(document, \{ title: 'Colours', titleId: 'wex-admin-colours-title' \}\)/);
  assert.match(entryCss, /@import "\.\/admin-station-foundation\.css";/);
});

test('Colours prints two 3 by 3 swatch groups, divided, from the root colour tokens', () => {
  const names = [...foundation.matchAll(/\['([a-z-]+)', '([A-Za-z0-9 ]+)'\]/g)];
  assert.deepEqual(names.map((match) => match[2]), [
    'Accent 1', 'Black', 'White',
    'Accent 2', 'Dark', 'Light',
    'Accent 3', 'Dark Grey', 'Light Grey',
    'Warning 1', 'Success 1', 'Error 1',
    'Warning 2', 'Success 2', 'Error 2',
    'Warning 3', 'Success 3', 'Error 3',
  ]);
  assert.match(foundation, /frame\.append\(colours\.list, divider, statuses\.list\)/);
  names.forEach(([, colour]) => assert.match(foundationCss, new RegExp(`__square--${colour} \\{ background: var\\(--wex-color-${colour}\\); \\}`)));
  assert.match(foundationCss, /grid-template-columns: 1fr 1fr 1fr;/);
  assert.match(foundationCss, /__divider \{\s*margin: 0 calc\(var\(--wex-border-width-default\) - var\(--wex-space-16\)\);/);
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
