import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Meeting editor: one list of point cards per combo, with the presentation\'s values; only Map URL may be empty', () => {
  const editor = read('admin-station-product-meeting-editor.js');
  assert.match(editor, /createComboSectionEditor\(shell, \{\s*id: 'meeting',/);
  assert.match(editor, /name: name\('meeting-points'\),\s*label: 'Meeting points',\s*itemLabel: 'meeting point',\s*itemTitle: 'Meeting point',\s*addText: 'Meeting point',/);
  const parts = [...editor.matchAll(/\{ key: '([a-zA-Z]+)', label: '[A-Za-z ]+'(, required: true)? \}/g)].map((match) => [match[1], Boolean(match[2])]);
  assert.deepEqual(parts, [['time', true], ['label', true], ['address', true], ['mapUrl', false]]);
});

test('Meeting editor values are the presentation\'s: every point for the first activity, one for the second, all for a single product', async () => {
  await import('../src/admin-station-shell.js'); // load order of the app, as the other section tests
  const { productMeetingFixture } = await import('../src/admin-station-product-meeting.js');
  assert.deepEqual(productMeetingFixture.groups.map((group) => [group.label, group.points.length]), [['Natural Bridge Tour', 4], ['Hot Air Balloon Flight', 1]]);
  assert.equal(productMeetingFixture.points.length, 4);
});

test('Meeting editor is wired, its card places Address and Map URL full width, and Off mutes the presentation rows', () => {
  assert.match(read('admin-station-add-new-sections.js'), /createProductMeetingEditor\(shell, record.meeting, scopeId\),\s*createProductItineraryEditor\(shell, record.itinerary, scopeId\),\s*createProductInfoEditor\(shell, record.info, scopeId\),\s*createProductKeywordsEditor\(shell, record.keywords, scopeId\), faqBooking, booking\];/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="meeting"\] \.wex-admin-product-editor\[data-admin-product-editor="meeting"\]/);
  assert.match(read('admin-station-product-editor-fields.css'), /:is\(\[data-repeater-part="address"\], \[data-repeater-part="mapUrl"\],[^{]*\) \{\s*grid-column: 1 \/ -1;/);
  assert.match(read('admin-station-product-meeting.js'), /row\.setAttribute\('data-presentation-field', `meeting-points\$\{suffix\}`\)/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-meeting \[data-presentation-field\]\[data-field-status="off"\]/);
});

test('shared combo section editor keeps a list\'s whole items, so a multi-field list compares, discards and publishes', () => {
  const shared = read('admin-station-product-combo-editor.js');
  assert.match(shared, /if \(field\.classList\.contains\('wex-admin-field-repeater'\)\) return fieldRepeaterValues\(field\);/);
  assert.match(shared, /if \(Array\.isArray\(value\)\) \{ setFieldRepeaterValues\(field, [^)]*\)[^)]*\); return; \}/);
});
