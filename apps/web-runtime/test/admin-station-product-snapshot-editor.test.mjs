import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Snapshot editor: the presentation\'s ten values, nine text fields in the reference\'s pairs, then Languages as a list', () => {
  const editor = read('admin-station-product-snapshot-editor.js');
  const fields = [...editor.matchAll(/\['(snapshot-[a-z-]+)', '[A-Za-z ]+', '[a-zA-Z]+', (true|false), '(first|second|own)'\]/g)].map((match) => [match[1], match[2], match[3]]);
  assert.deepEqual(fields.map(([name]) => name), ['snapshot-duration', 'snapshot-walking', 'snapshot-departure-time', 'snapshot-return-time', 'snapshot-fitness', 'snapshot-group-size', 'snapshot-min-age', 'snapshot-pickup', 'snapshot-operated-by']);
  assert.deepEqual(fields.filter(([, required]) => required === 'false').map(([name]) => name), ['snapshot-walking', 'snapshot-return-time']);
  assert.deepEqual(fields.map(([, , row]) => row), ['first', 'second', 'first', 'second', 'first', 'second', 'first', 'second', 'own']);
  assert.match(editor, /name: name\('snapshot-languages'\),\s*label: 'Languages',\s*itemLabel: 'language',\s*addText: 'Language',/);
  assert.match(read('admin-station-product-snapshot.js'), /snapshotRows\(document, group, `-combo-\$\{index\}`, scopeId\)/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-snapshot \[data-presentation-field\]\[data-field-status="off"\]/);
});

test('shared combo section editor: own fields per combo, the product\'s own when Type is unticked', async () => {
  await import('../src/admin-station-shell.js'); // load order of the app, as the other section tests
  const { comboFieldName } = await import('../src/admin-station-product-combo-editor.js');
  assert.deepEqual(['0', '1', 'single'].map((key) => comboFieldName('snapshot-duration', key)), ['snapshot-duration-combo-0', 'snapshot-duration-combo-1', 'snapshot-duration']);
  const shared = read('admin-station-product-combo-editor.js');
  assert.match(shared, /active = combo \? combos\.map\(\(item\) => item\.key\) : \[SINGLE\];\s*active\.forEach\(ensure\);\s*current = combo \? selected : SINGLE;/);
  assert.match(shared, /for \(const \[key, set\] of sets\) for \(const field of set\) field\.hidden = key !== current;/);
  assert.match(shared, /section\.dispatchEvent\(new Event\('input', \{ bubbles: true \}\)\);/);
  assert.match(shared, /keepFieldStatus\(section, scopeId\);\s*void restoreFormConfiguration/);
});

test('the Form Editor opens on the first combo and its first field, on activation and on a section change', () => {
  const builder = read('admin-station-form-builder.js');
  assert.match(builder, /if \(active\) \{\s*showFirstCombo\(drawer\);\s*clearSelection\(drawer\);\s*firstField\(drawer\)\?\.setAttribute\('data-form-builder-selected', ''\);\s*\}/);
  assert.match(builder, /if \(event\.target\.closest\('\.wex-admin-product-sections__tab'\)\) showFirstCombo\(drawer\);/);
  assert.match(builder, /':scope > \.wex-admin-product-combo-tabs:not\(\[hidden\]\) button'/);
});
