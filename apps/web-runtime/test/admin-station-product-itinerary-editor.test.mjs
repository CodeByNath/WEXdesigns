import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Itinerary editor: one list of numbered, movable step cards per combo; only the image may be empty', () => {
  const editor = read('admin-station-product-itinerary-editor.js');
  assert.match(editor, /createComboSectionEditor\(shell, \{\s*id: 'itinerary',/);
  assert.match(editor, /name: name\('itinerary-steps'\),[\s\S]*itemTitle: 'Step',\s*addText: 'Step',\s*movable: true,\s*numbered: true,/);
  assert.match(editor, /\{ key: 'title', label: 'Step title', required: true \},\s*\{ key: 'description', label: 'Step description', required: true \},\s*\{ key: 'image', label: 'Image', image: true \},/);
});

test('Itinerary editor values are the presentation\'s: eight steps with images, four and seven per activity', async () => {
  await import('../src/admin-station-shell.js'); // load order of the app, as the other section tests
  const { productItineraryFixture } = await import('../src/admin-station-product-itinerary.js');
  assert.equal(productItineraryFixture.steps.length, 8);
  assert.equal(productItineraryFixture.steps.every((step) => step.image?.src), true);
  assert.deepEqual(productItineraryFixture.groups.map((group) => group.steps.length), [4, 7]);
});

test('movable cards: icon only Move up and down and Remove, unavailable at the ends, and the image field of Media', () => {
  const repeater = read('admin-station-field-repeater.js');
  assert.match(repeater, /iconButton\(document, `row-\$\{direction\}`, `Move \$\{direction\}`\)/);
  assert.match(repeater, /const end = direction === 'up' \? index === 0 : index === all\.length - 1;\s*button\.toggleAttribute\('data-repeater-end', end\);\s*button\.disabled = end;/);
  assert.match(repeater, /part\.image\s*\? createImageField\(document,/);
  assert.match(repeater, /return \[\[key, picture\?\.src \?\? ''\], \[`\$\{key\}Alt`, picture\?\.alt \?\? ''\]\];/);
  assert.match(read('admin-station-field-status.js'), /control\.hasAttribute\?\.\('data-repeater-end'\) === true/);
});

test('Itinerary editor is wired and Off mutes the presentation rows', () => {
  assert.match(read('admin-station-add-new-sections.js'), /createProductItineraryEditor\(shell, record.itinerary, scopeId\),\s*createProductInfoEditor\(shell, record.info, scopeId\),\s*createProductKeywordsEditor\(shell, record.keywords, scopeId\), faqBooking, booking\];/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="itinerary"\] \.wex-admin-product-editor\[data-admin-product-editor="itinerary"\]/);
  assert.match(read('admin-station-product-itinerary.js'), /row\.setAttribute\('data-presentation-field', `itinerary-steps\$\{suffix\}`\)/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-itinerary \[data-presentation-field\]\[data-field-status="off"\]/);
});
