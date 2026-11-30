import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Info editor: three lists then six policy texts per combo, only the Tour disclaimer may be empty', () => {
  const editor = read('admin-station-product-info-editor.js');
  assert.deepEqual([...editor.matchAll(/\['(info-[a-z-]+)', '[^']+', '(?:included|notIncluded|bring)', '([^']+)'\]/g)].map((match) => [match[1], match[2]]),
    [['info-included', 'Included'], ['info-not-included', 'Not included'], ['info-bring', 'Bring item']]);
  const texts = [...editor.matchAll(/\['(info-[a-z-]+)', '[^']+', (true|false), '(first|second|own)'\]/g)].map((match) => [match[1], match[2], match[3]]);
  assert.deepEqual(texts.map(([name]) => name), ['info-fitness', 'info-weather', 'info-cancellation', 'info-child', 'info-safety', 'info-disclaimer']);
  assert.deepEqual(texts.filter(([, required]) => required === 'false').map(([name]) => name), ['info-disclaimer']);
  assert.deepEqual(texts.map(([, , row]) => row), ['first', 'second', 'first', 'second', 'own', 'own']);
  assert.match(editor, /shared: \(\) => \[textList\(document, 'info-why-book-direct', 'Why Book Direct', 'Benefit',/);
});

test('shared combo section editor: a section\'s shared fields follow every combo\'s, always show and count', () => {
  const shared = read('admin-station-product-combo-editor.js');
  assert.match(shared, /field\.setAttribute\('data-field-shared', index === 0 \? 'first' : ''\);/);
  assert.match(shared, /ensure\(SINGLE\);\s*section\.append\(\.\.\.common\);/);
  assert.match(shared, /const all = \(\) => \[\.\.\.sets\.values\(\), common\]\.flat\(\);/);
  assert.match(shared, /publishable: \[\.\.\.active\.flatMap\(\(key\) => sets\.get\(key\) \?\? \[\]\), \.\.\.common\]\.every/);
  assert.match(read('admin-station-product-editor-fields.css'), /> \.wex-admin-field-repeater\[data-field-shared="first"\]::before,/);
});

test('Info editor is wired, and Off mutes the matching presentation rows', () => {
  assert.match(read('admin-station-add-new-sections.js'), /createProductInfoEditor\(shell, record.info, scopeId\),\s*createProductKeywordsEditor\(shell, record.keywords, scopeId\), faqBooking, booking\];/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="info"\] \.wex-admin-product-editor\[data-admin-product-editor="info"\]/);
  assert.match(read('admin-station-product-info.js'), /name === 'info-why-book-direct' \? name : `\$\{name\}\$\{suffix\}`/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-info \[data-presentation-field\]\[data-field-status="off"\]/);
});

test('Info\'s paired policy texts stack on mobile, so no label pill covers a value', () => {
  assert.match(read('admin-station-product-info-editor.js'), /box\.setAttribute\('data-field-row-stack', ''\);/);
  assert.match(read('admin-station-product-editor-fields.css'), /@media \(max-width: 767px\) \{\s*\.wex-admin-product-editor > \[data-field-row\]\[data-field-row-stack\] \{\s*grid-column: 1 \/ -1;/);
});
