import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('FAQ / Booking editor: numbered, movable Q&A cards per combo, then the booking fields once', () => {
  const editor = read('admin-station-product-faq-booking-editor.js');
  assert.match(editor, /name: name\('faq-list'\),[\s\S]*itemTitle: 'Q&A',\s*addText: 'FAQ',\s*movable: true,\s*numbered: true,/);
  assert.match(editor, /\{ key: 'question', label: 'Question', required: true \},\s*\{ key: 'answer', label: 'Answer', required: true \},/);
  const shared = editor.slice(editor.indexOf('shared: () => ['));
  const order = [...shared.matchAll(/bookingSystem\(document|'(faq-[a-z-]+)'/g)].map((match) => match[1] ?? 'faq-booking-system');
  assert.deepEqual(order, ['faq-booking-system', 'faq-primary-code', 'faq-alt-code', 'faq-reviews', 'faq-destinations', 'faq-related-tours']);
  assert.match(editor, /'Primary product code', product\.primaryCode, true,/);
});

test('Overview\'s Booking ID follows the primary product code, and the editor is wired', () => {
  const sections = read('admin-station-add-new-sections.js');
  assert.match(sections, /const faqBooking = createProductFaqBookingEditor\(shell\);\s*pullOverviewBookingId\(overview, faqBooking\);/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="faq-booking"\] \.wex-admin-product-editor\[data-admin-product-editor="faq-booking"\]/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-faq-booking \[data-presentation-field\]\[data-field-status="off"\]/);
});

test('Related Tours is one checkbox group, which keeps and discards its ticks and shows one item in the Form Editor', () => {
  assert.match(read('admin-station-checkbox-field.js'), /export function createCheckboxListField\(/);
  const combo = read('admin-station-product-combo-editor.js');
  assert.match(combo, /if \(field\.classList\.contains\('wex-admin-checkbox-list'\)\) return checkboxListValues\(field\);/);
  assert.match(combo, /setCheckboxListValues\(field,/);
  assert.match(read('admin-station-product-editor-fields.css'), /\.wex-admin-checkbox-list__choices > :not\(:first-child\) \{\s*display: none;/);
});
