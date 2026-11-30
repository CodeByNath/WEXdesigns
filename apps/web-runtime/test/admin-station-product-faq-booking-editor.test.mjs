import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('FAQs editor: Q&A cards per combo; Booking editor: shared booking fields once', () => {
  const editor = read('admin-station-product-faq-booking-editor.js');
  assert.match(editor, /name: name\('faq-list'\),[\s\S]*itemTitle: 'Q&A',\s*addText: 'FAQ',\s*movable: true,\s*numbered: true,/);
  assert.match(editor, /\{ key: 'question', label: 'Question', required: true \},\s*\{ key: 'answer', label: 'Answer', required: true \},/);
  const shared = editor.slice(editor.indexOf('export function createProductBookingEditor'));
  const order = [...shared.matchAll(/bookingSystem\(document|'(faq-[a-z-]+)'/g)].map((match) => match[1] ?? 'faq-booking-system');
  assert.deepEqual(order, ['faq-booking-system', 'faq-primary-code', 'faq-alt-code', 'faq-reviews', 'faq-destinations']);
  assert.match(editor, /'Primary product code', product\.primaryCode, true,/);
});

test('Overview\'s Booking ID follows the primary product code, and the editor is wired', () => {
  const sections = read('admin-station-add-new-sections.js');
  assert.match(sections, /const booking = createProductBookingEditor\(shell, record.booking, scopeId\);\s*pullOverviewBookingId\(overview, booking\);/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="faq-booking"\] \.wex-admin-product-editor\[data-admin-product-editor="faq-booking"\]/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-faq-booking \[data-presentation-field\]\[data-field-status="off"\]/);
});
