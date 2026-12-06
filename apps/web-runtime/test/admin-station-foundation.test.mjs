import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [foundation, foundationCss, navigation, entryCss, rows, rowsCss] = await Promise.all([
  'admin-station-foundation.js', 'admin-station-foundation.css', 'admin-station-navigation.js', 'admin-station.css',
  'admin-station-module-rows.js', 'admin-station-module-rows.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('Foundation mounts Base colours and System colours modules from the shared module frame', () => {
  assert.match(navigation, /if \(selected\.dataset\.sidebarTab === FOUNDATION_OWNER\) \{\s*mountFoundationBody\(shell\);/);
  assert.match(foundation, /createOverviewFrame\(document, \{ title, titleId, onAddNew:/);
  assert.match(foundation, /createModule\('Base colours', 'wex-admin-colours-title', colourSwatches, \{ group: 'base', title: 'Custom Base colours' \}\)/);
  assert.match(foundation, /createModule\('System colours', 'wex-admin-status-title', statusSwatches, \{ group: 'system', title: 'Custom system colours' \}\)/);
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
  // The cards sit directly in the module, with no inner border or padding around them.
  assert.match(foundationCss, /__swatches \{[^}]*padding: 0;/);
  assert.doesNotMatch(foundationCss, /__swatches \{[^}]*border[a-z-]*:/);
  // Each colour block stretches across its column; only its height is fixed.
  assert.doesNotMatch(foundationCss, /__(swatch|swatches|square)[^{}]*\{[^}]*(inline-size: var|justify-items)/);
  assert.doesNotMatch(foundationCss, /#[0-9a-f]{3,8}\b|rgb\(/i);
  assert.doesNotMatch(foundation, /\.style\b|innerHTML/);
});

test('each colour shows its HEX and an eyedropper that opens it in the modal editor', async () => {
  const editor = await readFile(new URL('../src/admin-station-colour-editor.js', import.meta.url), 'utf8');
  assert.match(editor, /value\.textContent = shown \? shown\.slice\(1\)\.toUpperCase\(\) : '';/);
  assert.match(foundation, /createSystemIcon\(document, 'eye-dropper'\)/);
  assert.match(foundation, /openAdminModalEditor\(shell, \{ owner: `foundation-colour-\$\{colour\}`, label: name, icon: 'eye-dropper', body: editor\.element, actions: editor\.actions, onClose: editor\.close, trigger: edit \}\)/);
  assert.match(editor, /element\.append\(heading\(document, 'Custom colour'\), picker\.element, heading\(document, 'Presets'\), list\);/);
  assert.match(foundation, /WexFoundationColourNameSchema\.options\.map/);
  // Nothing is saved without a chosen action.
  assert.doesNotMatch(foundation, /store\.(save|publish)\(/);
});

test('Typography, Navigations and Layout share one row, each a frame with its title and plus menu', () => {
  assert.match(foundation, /\['Typography', 'Navigations', 'Layout'\]\.map\(\(title, place\) => createOverviewFrame\(document, \{ title, titleId: `wex-admin-foundation-module-\$\{place \+ 1\}` \}\)\)/);
  assert.match(foundation, /page\.append\(mount, row\);/);
  assert.match(foundation, /row\.className = 'wex-admin-modules'/);
  assert.match(rowsCss, /\.wex-admin-modules \{\s*display: grid;\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);\s*gap: var\(--wex-space-16\);/);
  assert.match(rowsCss, /@media \(max-width: 767px\) \{\s*\.wex-admin-modules \{\s*grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(entryCss, /@import "\.\/admin-station-module-rows\.css";/);
});

test('Add New opens a named swatch editor, and added swatches follow a full width divider and label', async () => {
  const editor = await readFile(new URL('../src/admin-station-colour-editor.js', import.meta.url), 'utf8');
  assert.match(editor, /createOutlinedField\(document, \{ name: 'swatch-name', label: 'Name'/);
  assert.match(editor, /publishable: subject\.complete\(\) && store\.isPublishable\(key\)/);
  assert.match(foundation, /open\(newSwatchId\(\), \{ returnFocus \}\)/);
  assert.match(foundation, /element\.append\(heading, list\);\s*element\.hidden = true;/);
  assert.match(foundationCss, /__custom,\s*\.wex-admin-foundation__scale \{[^}]*margin-inline: calc\(var\(--wex-border-width-default\) - var\(--wex-space-16\)\);[^}]*border-block-start: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(foundationCss, /__custom\[hidden\] \{\s*display: none;/);
});

test('on small screens the eyedropper is hidden and its button covers the card', () => {
  assert.match(foundationCss, /@media \(max-width: 767px\) \{[\s\S]*__meta > button \{\s*position: absolute;\s*inset: 0;[\s\S]*opacity: 0;/);
  assert.match(foundationCss, /__meta > button > svg \{ display: none; \}/);
  assert.match(foundationCss, /__meta \{\s*justify-content: center;[^}]*text-align: center;/);
  assert.match(foundationCss, /__meta > button:focus-visible \{[^}]*opacity: 1;/);
});

test('Typography and Navigations are their own modules in the row, rows unconnected', () => {
  assert.match(foundation, /const typefaces = Object\.freeze\(\['IBM Plex Sans'\]\);/);
  assert.match(foundation, /\['Headings', \['Heading Large', 'Heading Default', 'Heading Small', 'Title Large', 'Title Default', 'Title Small'\]\]/);
  assert.match(foundation, /lead: \['Navigation Large', 'Navigation Default', 'Navigation Small'\], groups: \[\['Body', \['Body Large', 'Body Default', 'Body Small'\]\]\]/);
  assert.doesNotMatch(foundation, /Typeface'|Type scale/);
  assert.match(foundation, /mountTypeRows\(document, \/\*\* @type \{HTMLElement\} \*\/ \(typography\), typographyRows\);/);
  assert.match(foundation, /row\.append\(\/\*\* @type \{HTMLElement\} \*\/ \(typography\), \/\*\* @type \{HTMLElement\} \*\/ \(navigations\), \/\*\* @type \{HTMLElement\} \*\/ \(layout\)\);/);
  assert.doesNotMatch(foundation, /wrapper/);
  assert.match(rows, /createSystemIcon\(document, 'pencil-square'\)/);
  // The edit buttons open nothing yet.
  assert.match(foundation, /import \{ createRowEdit, createRowList \} from '\.\/admin-station-module-rows\.js';/);
  assert.doesNotMatch(foundation.slice(foundation.indexOf('function mountTypeRows'), foundation.indexOf('const newSwatchId')), /addEventListener|openAdminModalEditor/);
  assert.doesNotMatch(rows, /addEventListener|openAdminModalEditor/);
  assert.match(foundationCss, /__custom,\s*\.wex-admin-foundation__scale \{\s*display: grid;[^}]*border-block-start: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(rowsCss, /\.wex-admin-module-row \{\s*display: flex;\s*align-items: center;\s*justify-content: space-between;/);
  assert.match(rowsCss, /\.wex-admin-modules > \.wex-admin-overview \{\s*align-content: start;/);
});

test('Layout prints the Content Width value to read; Paddings, Gaps, Border and Break Points are plain rows', async () => {
  const layoutCss = await readFile(new URL('../../../packages/wex/src/foundations/layout.css', import.meta.url), 'utf8');
  const width = `${parseFloat(layoutCss.match(/--wex-layout-max-wide:\s*([^;]+);/)[1]) * 16}px`;
  assert.ok(foundation.includes(`const contentWidth = Object.freeze({ name: 'Content Width', value: '${width}' });`));
  assert.match(foundation, /const layoutRowGroups = Object\.freeze\(\[\['Paddings', 'Gaps', 'Border'\], \['Break Points'\]\]\);/);
  assert.match(foundation, /mountLayoutRules\(document, \/\*\* @type \{HTMLElement\} \*\/ \(layout\)\);/);
  const view = foundation.slice(foundation.indexOf('function createBreakPointCards'), foundation.indexOf('const newSwatchId'));
  assert.doesNotMatch(view, /createElement\('(input|select|textarea)'\)|addEventListener/);
});

test('Break Points shows four cards, two by two, each one px value then its device icon', async () => {
  const { systemIconNames } = await import('../src/admin-station-system-icons.js');
  const data = foundation.slice(foundation.indexOf('const breakPoints'), foundation.indexOf("/** @typedef {import('./admin-station-foundation-profile.js').ColourName}"));
  const cards = [...data.matchAll(/\['([a-z-]+)', '([A-Za-z ]+)', '([^']+)'\]/g)].map((match) => match.slice(1));
  assert.deepEqual(cards, [
    ['tv', 'Wide Desktop', '1440px'], ['computer-desktop', 'Laptop', '1200px'],
    ['device-tablet', 'Tablet', '1024px'], ['device-phone-mobile', 'Mobile', '767px'],
  ]);
  assert.ok(cards.every(([icon, , width]) => systemIconNames.has(icon) && /^\d+px$/.test(width)));
  assert.match(foundation, /item\.append\(value, icon\);/);
  assert.match(foundation, /if \(names\.includes\('Break Points'\)\) group\.append\(createBreakPointCards\(document\)\);/);
  assert.match(foundationCss, /__breakpoints \{\s*display: grid;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(foundationCss, /__breakpoint \{\s*display: flex;\s*align-items: center;\s*justify-content: space-between;/);
});
