import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { CURRENCIES, currencySymbol, formatPrice } from '../src/admin-station-currency-field.js';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Currency: the Owner-approved list with AUD first, Custom typed as given, symbol before the amount', () => {
  assert.deepEqual(CURRENCIES.map(([code]) => code), ['AUD', 'NZD', 'USD', 'EUR', 'GBP']);
  assert.equal(formatPrice({ mode: 'list', value: 'AUD' }, '259'), 'A$259');
  assert.equal(formatPrice({ mode: 'list', value: 'GBP' }, '12'), '£12');
  assert.equal(formatPrice({ mode: 'custom', value: 'CHF ' }, '40'), 'CHF 40');
  assert.equal(currencySymbol({ mode: 'list', value: 'EUR' }), '€');
  assert.match(read('admin-station-currency-field.js'), /createChoiceField\(document,/);
  const js = read('admin-station-choice-field.js');
  assert.match(js, /wex-dropdown-menu--default wex-admin-choice-field__menu/);
  assert.match(js, /item\.className = 'wex-dropdown-menu__item--default';/);
  assert.match(read('admin-station-currency-field.js'), /\['custom', 'Custom'\]/);
});

test('the Pricing editor fields, in order: Currency, Advertised price, Price list, Badges, Featured', () => {
  const js = read('admin-station-product-pricing-editor.js');
  const order = ["name: 'currency'", "name: 'advertised-price'", "name: 'price-list'", "name: 'badges'", "name: 'featured'"].map((text) => js.indexOf(text));
  assert.ok(order.every((index) => index > 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.deepEqual([...js.matchAll(/\{ key: '(type|customLabel|price|note)', label:/g)].map((match) => match[1]), ['type', 'customLabel', 'price', 'note']);
  assert.match(js, /PRICE_TYPES = Object\.freeze\(\['Adult', 'Child', 'Concession \/ Senior', 'Infant', 'Other'\]\)/);
  assert.match(js, /requiredWhen: \{ key: 'type', value: 'Other' \}/);
  assert.match(js, /itemTitle: 'Price option'/);
  assert.match(js, /label: 'Price options',/);
  assert.match(js, /addText: 'Price option',/);
  assert.match(js, /addText: 'Badges',/);
  assert.match(js, /parts: \[\{ key: 'text', label: 'Badge', required: true \}\]/);
  assert.match(js, /section\.dataset\.formId = 'pricing';/);
  assert.match(js, /\[data-field-name="currency"\]'\)\?\.setAttribute\('data-field-row', 'first'\);\s*section\.querySelector\(':scope > \[data-field-name="advertised-price"\]'\)\?\.setAttribute\('data-field-row', 'second'\);/);
  assert.match(js, /registerProductEditor\(section,/);
  assert.match(js, /keepFieldStatus\(section, scopeId\);\s*void restoreFormConfiguration\(section, formConfigurationAdapterFor\(shell\)\);/);
  /* Labels never carry values (Owner rule): no currency symbol, nor any value, is written into a label. */
  assert.doesNotMatch(js, /currencySymbol|label\.textContent =/);
  for (const name of ['admin-station-outlined-field.js', 'admin-station-choice-field.js', 'admin-station-field-repeater.js']) {
    assert.match(read(name), /(text|label)\.textContent = (options\.)?label;/);
  }
});

test('Currency is not presented; presentation writes the symbol before each price and marks the field rows', () => {
  const js = read('admin-station-product-pricing.js');
  assert.match(js, /formatPrice\(pricing\.currency, pricing\.priceFrom\)/);
  assert.match(js, /formatPrice\(pricing\.currency, row\.price\)/);
  assert.match(js, /\['Advertised price', 'advertised-price'\], \['Price list', 'price-list'\], \['Badges', 'badges'\], \['Featured', 'featured'\]/);
  assert.doesNotMatch(js, /\['Currency'/);
  assert.match(js, /priceFrom: '259'/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-pricing \[data-presentation-field\]\[data-field-status="off"\]/);
});

test('repeater: section-style heading without a box, Remove per item and Add at the end, existing tokens only', () => {
  const js = read('admin-station-field-repeater.js');
  assert.match(js, /wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small/);
  assert.match(js, /iconButton\(document, 'plus', `Add \$\{options\.itemLabel\}`\)/);
  assert.match(js, /box\.dataset\.fieldName = options\.name;/);
  const css = read('admin-station-product-editor-fields.css');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b\d+(?:px|rem)\b(?![^@]*\{)/i);
  assert.match(js, /iconButton\(document, 'x', `Remove \$\{options\.itemTitle\?\.toLowerCase\(\) \?\? options\.itemLabel\}`\)/);
  assert.match(js, /textButton\(document, 'plus', options\.addText,/);
  assert.match(css, /\[data-repeater-part="type"\] \{\s*grid-area: 1 \/ 1;/);
  assert.match(css, /\[data-repeater-part="price"\] \{\s*grid-area: 1 \/ 2;/);
  assert.match(css, /\.wex-admin-field-repeater \{[^}]*gap: var\(--wex-space-24\);[^}]*\}/);
  assert.doesNotMatch(css.match(/\.wex-admin-field-repeater \{[^}]*\}/)?.[0] ?? '', /^\s*(?:border|padding)[\w-]*:/m);
  assert.match(js, /'wex-admin-field-repeater__title wex-type-navigation-small-semibold'/);
  assert.match(js, /item\.prepend\(title\);\s*item\.append\(foot\);/);
  assert.match(css, /padding: calc\(var\(--wex-space-24\) \+ var\(--wex-space-12\)\) var\(--wex-space-16\) var\(--wex-space-16\);/);
  assert.match(read('admin-station.css'), /@import "\.\/admin-station-product-editor-fields\.css";/);
});

test('repeater dividers: above its label and after it when fields follow, never doubled, stretched to the content shell side lines', () => {
  const css = read('admin-station-product-editor-fields.css');
  assert.match(css, /> \[data-field-name\]:not\(\.wex-admin-field-repeater, \[hidden\]\) \+ \.wex-admin-field-repeater \{\s*padding-block-start: var\(--wex-space-24\);/);
  assert.match(css, /\+ \.wex-admin-field-repeater::before,\s*\.wex-admin-product-editor > \.wex-admin-field-repeater:has\(~ \[data-field-name\]:not\(\[hidden\]\)\)::after \{[^}]*inset-inline-start: calc\(-1 \* var\(--wex-space-16\)\);\s*inline-size: calc\(100% \+ var\(--wex-space-16\) \* 2\);\s*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(css, /@container wex-admin-drawer \(width >= 840px\) \{[^}]*inline-size: min\(calc\(100% \+ var\(--wex-space-16\) \* 2 \+ var\(--wex-action-button-icon-only-small-target-size\) \/ 2\), var\(--wex-admin-shell-drawer-column-max-inline-size\)\);/);
  assert.match(css, /::after \{\s*inset-block-end: calc\(-1 \* var\(--wex-border-width-default\)\);/);
  assert.match(css, /> \[data-field-name\]:not\(\[hidden\]\) \+ \.wex-admin-field-repeater > :is\(\.wex-admin-field-repeater__title, \.wex-admin-field-repeater__heading\) \{\s*margin-block-start: calc\(-1 \* var\(--wex-space-4\)\);/);
  assert.match(css, /> \.wex-admin-field-repeater:not\(\[hidden\]\) \+ \.wex-admin-outlined-field,\s*[^{]*\[data-field-row="second"\] \{\s*margin-block-start: var\(--wex-space-12\);/);
  assert.match(css, /\.wex-admin-field-repeater:not\(:hover, \[data-form-builder-selected\], \[data-field-status="off"\]\) > \* \{\s*opacity: var\(--wex-opacity-disabled\);/);
});

test('the Form Editor never shows the extra padding of a field being edited, pressed or focused', () => {
  assert.match(read('admin-station-form-builder.css'), /> \[data-field-name\]:is\(:active, :focus-within\) \.wex-admin-outlined-field__control::after,\s*[^{]*:is\(:active, :focus-within\) \.wex-admin-outlined-field__input \{\s*padding-block: var\(--wex-space-12\);/);
});

test('the Form Editor shows every field empty and one line high; the content editor sizes to its content', () => {
  const css = read('admin-station-form-builder.css');
  assert.match(css, /\.wex-admin-product-editor \.wex-admin-outlined-field__control::after \{\s*content: ' ';\s*\}/);
  assert.match(css, /\.wex-admin-product-editor :is\(\.wex-admin-outlined-field__input, \.wex-admin-choice-field__trigger\) \{\s*visibility: hidden;/);
  assert.match(read('admin-station-outlined-field.css'), /__control::after \{[^}]*content: attr\(data-value\) ' ';/);
});

test('the last field of every editor ends 24px above the footer', () => {
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-drawer-editing\] \.wex-admin-drawer-main \{\s*max-inline-size: var\(--wex-admin-shell-drawer-column-max-inline-size\);\s*(?:\/\*[^*]*\*\/\s*)?padding-block-end: var\(--wex-space-24\);/);
});

test('every section editor shares the Form Editor, footer, state and Discard; the active one is the selected section', () => {
  const editors = read('admin-station-product-editors.js');
  assert.match(editors, /data-admin-product-selected/);
  assert.match(editors, /dirty: states\.some\(\(state\) => state\.dirty\), publishable: states\.every\(\(state\) => state\.publishable\)/);
  assert.match(read('admin-station-product-sections.js'), /body\.dataset\.adminProductSelected = id;/);
  assert.match(read('admin-station-form-builder.js'), /closest\('\.wex-admin-product-sections__tab, \.wex-admin-product-editor > \.wex-admin-product-combo-tabs button'\)[\s\S]*firstField\(drawer\)/);
  assert.match(read('admin-station-editor-footer.js'), /return drawer \? activeProductEditor\(drawer\) : null;/);
  assert.match(read('admin-station-add-new-sections.js'), /discardProductEditors\(shell\);/);
  assert.match(read('admin-station-drawer-editor.css'), /\[data-admin-product-section="pricing"\] \.wex-admin-product-editor\[data-admin-product-editor="pricing"\]/);
});

test('one editor gap for every section: the heading ends with the Drawer heading gap, the editor adds 12px', () => {
  const css = read('admin-station-drawer-editor.css');
  assert.match(css, /\[data-admin-drawer-editing\] \.wex-admin-drawer-main > :not\(\.wex-admin-product-editor\) \{\s*margin-block: 0;\s*padding-block: 0;\s*\}/);
  assert.match(css, /\[data-admin-drawer-editing\] \.wex-admin-drawer-main > :not\(\.wex-admin-product-editor\) > \.wex-admin-product-section-head \{\s*margin-block: 0 var\(--wex-admin-shell-drawer-heading-gap\);\s*\}/);
  assert.match(css, /\.wex-admin-product-editor\[data-admin-product-editor="snapshot"\],\s*[^{]*\[data-admin-product-editor="meeting"\],\s*[^{]*\[data-admin-product-editor="itinerary"\],\s*[^{]*\[data-admin-product-editor="info"\],\s*[^{]*\[data-admin-product-editor="product-keywords"\],\s*[^{]*\[data-admin-product-editor="faq-booking"\] \{\s*display: grid;\s*gap: var\(--wex-space-24\);\s*(?:\/\*[^*]*\*\/\s*)?margin-block-start: var\(--wex-space-12\);/);
  /* No section may set its own editor gap. */
  assert.doesNotMatch(css, /\[data-admin-product-editor="[a-z-]+"\] \{[^}]*margin-block-start[^}]*\}[\s\S]*\[data-admin-product-editor="[a-z-]+"\] \{[^}]*margin-block-start/);
});

test('Form Editor shows one item of a list or group, the first, in every section', () => {
  const css = read('admin-station-product-editor-fields.css');
  assert.match(css, /:has\(\.wex-admin-form-builder\[aria-pressed="true"\]\) \.wex-admin-field-repeater__item:not\(:first-child\) \{\s*display: none;\s*\}/);
});
