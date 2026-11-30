import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Keywords editor: three keyword lists, Browse or select with checkboxes, and a new keyword action', () => {
  const editor = read('admin-station-product-keywords-editor.js');
  assert.deepEqual([...editor.matchAll(/\['(keywords-[a-z-]+)', '/g)].map((match) => match[1]), ['keywords-activity-types', 'keywords-audience-levels', 'keywords-experience-groups']);
  const field = read('admin-station-keyword-field.js');
  assert.match(field, /textButton\(document, 'list', 'Browse or select',/);
  assert.match(field, /addText: 'Keyword',/);
  assert.match(field, /input\.type = 'checkbox';/);
});

test('Keywords editor is wired, Off mutes its rows and the Form Editor shows no choices', () => {
  assert.match(read('admin-station-add-new-sections.js'), /createProductKeywordsEditor\(shell, record.keywords, scopeId\), faqBooking, booking\];/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-keywords \[data-presentation-field\]\[data-field-status="off"\]/);
  assert.match(read('admin-station-product-editor-fields.css'), /\[aria-pressed="true"\]\) \.wex-admin-keyword-field__choices \{\s*display: none;/);
});
