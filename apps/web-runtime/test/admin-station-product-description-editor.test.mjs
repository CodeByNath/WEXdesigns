import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Description editor: the presentation\'s two values from the shared builders, required, with the shared editor behaviour', () => {
  const editor = read('admin-station-product-description-editor.js');
  assert.match(editor, /createOutlinedField\(document, \{ name: descriptionFieldName\('product-description', key\), label: 'Product description', value: source\?\.description \?\? '', required: true \}\)/);
  assert.match(editor, /name: descriptionFieldName\('quick-highlights', key\),\s*label: 'Quick Highlights',\s*itemLabel: 'highlight',\s*addText: 'Highlight',\s*parts: \[\{ key: 'text', label: 'Highlight', required: true \}\],/);
  assert.match(editor, /section\.dataset\.formId = 'description';/);
  assert.match(editor, /registerProductEditor\(section, \{/);
  assert.match(editor, /keepFieldStatus\(section, scopeId\);\s*void restoreFormConfiguration\(section, formConfigurationAdapterFor\(shell\)\);/);
  assert.match(read('admin-station-add-new-sections.js'), /return \[overview, pricing, createProductDescriptionEditor\(shell, record.description, scopeId\),\s*createProductMediaEditor\(shell, record.media, scopeId\),\s*createProductSnapshotEditor\(shell, record.snapshot, scopeId\),\s*createProductMeetingEditor\(shell, record.meeting, scopeId\),\s*createProductItineraryEditor\(shell, record.itinerary, scopeId\),\s*createProductInfoEditor\(shell, record.info, scopeId\),\s*createProductKeywordsEditor\(shell, record.keywords, scopeId\), faqBooking, booking\];/);
});

test('Description editor: each combo has its own two fields behind the activity tabs, the product\'s own when Type is unticked', async () => {
  await import('../src/admin-station-shell.js'); // load order of the app, as the other section tests
  const { descriptionFieldName } = await import('../src/admin-station-product-description-editor.js');
  assert.deepEqual(['0', '1', 'single'].map((key) => descriptionFieldName('quick-highlights', key)), ['quick-highlights-combo-0', 'quick-highlights-combo-1', 'quick-highlights']);
  const editor = read('admin-station-product-description-editor.js');
  assert.match(editor, /active = combo \? combos\.map\(\(item\) => item\.key\) : \[SINGLE\];\s*active\.forEach\(ensure\);\s*current = combo \? selected : SINGLE;/);
  assert.match(editor, /set\.description\.hidden = key !== current;\s*set\.highlights\.hidden = key !== current;/);
  assert.match(editor, /publishable: active\.every\(/);
  assert.match(read('admin-station-form-builder.js'), /querySelector\(':scope > \[data-field-name\]:not\(\[hidden\]\)'\)/);
  assert.match(read('admin-station-field-row-control.js'), /const FIELD = ':scope > \[data-field-name\]:not\(\[hidden\]\)';/);
  const css = read('admin-station-product-editor-fields.css');
  assert.match(css, /> \.wex-admin-product-combo-tabs\[hidden\] \{\s*display: none;/);
  assert.match(css, /> \.wex-admin-product-combo-tabs \{[^}]*margin-block: 0 var\(--wex-space-12\);/);
});

test('Description presentation rows follow their field\'s Off status', () => {
  assert.match(read('admin-station-product-description.js'), /\['Product description', 'product-description'\], \['Quick Highlights', 'quick-highlights'\]/);
  assert.match(read('admin-station-product-description.js'), /descriptionRows\(document, group, `-combo-\$\{index\}`, scopeId\)/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-description \[data-presentation-field\]\[data-field-status="off"\]/);
});
