import { createOutlinedField } from './admin-station-outlined-field.js';
import { createFieldRepeater } from './admin-station-field-repeater.js';
import { createComboSectionEditor } from './admin-station-product-combo-editor.js';
import { productInfoFixture } from './admin-station-product-info.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/* The presentation's lists in its order: field, heading, source key, item name and Add text. */
const infoLists = /** @type {const} */ ([
  ['info-included', 'What’s Included', 'included', 'Included'],
  ['info-not-included', 'What’s Not Included', 'notIncluded', 'Not included'],
  ['info-bring', 'What to bring', 'bring', 'Bring item'],
]);

/* Then its policy texts: field, label, required, and its place in a shared row (the pairs of the Owner's
 * reference). The Tour disclaimer may be empty: the presentation then omits it. */
const infoTexts = /** @type {const} */ ([
  ['info-fitness', 'Fitness & accessibility', true, 'first'],
  ['info-weather', 'Weather policy', true, 'second'],
  ['info-cancellation', 'Cancellation', true, 'first'],
  ['info-child', 'Child / Infant info', true, 'second'],
  ['info-safety', 'Safety', true, 'own'],
  ['info-disclaimer', 'Tour disclaimer', false, 'own'],
]);

/** A policy's paragraphs by its presentation label.
 * @param {import('./admin-station-product-info.js').InfoContent['details']} details @param {string} label */
const paragraphs = (details, label) => details.find(([name]) => name === label)?.[1] ?? [];

/** One text list: the existing repeater with Remove beside each item.
 * @param {Document} document @param {string} name @param {string} label @param {string} item @param {ReadonlyArray<string>} values */
const textList = (document, name, label, item, values) => createFieldRepeater(document, {
  name,
  label,
  itemLabel: item.toLowerCase(),
  addText: item,
  parts: [{ key: 'text', label: item, required: true }],
  values: values.map((text) => ({ text })),
});

/**
 * The Info editor (Owner-directed, 30 November 2026): the presentation's values. Per combo: three lists, then six
 * policy texts (a text's paragraphs are separated by an empty line). Why Book Direct is one list for the product,
 * outside the combos, as in the presentation. Field names start `info-`, so Off never mutes another section.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-info.js').ProductInfo} [product]
 * @param {string} [scopeId]
 */
export function createProductInfoEditor(shell, product = productInfoFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'info',
    label: 'Info editor',
    tabsLabel: 'Combo info editor groups',
    scopeId,
    groups: product.groups ?? [],
    isCombo: product.isCombo === true,
    product,
    fields: (source, name) => [
      ...infoLists.map(([field, label, key, item]) => textList(document, name(field), label, item, source?.[key] ?? [])),
      ...infoTexts.map(([field, label, required, row]) => {
        const box = createOutlinedField(document, { name: name(field), label, value: paragraphs(source?.details ?? [], label).join('\n\n'), required });
        if (row !== 'own') {
          box.setAttribute('data-field-row', row);
          /* Long texts under long labels: the pair stacks on mobile. */
          box.setAttribute('data-field-row-stack', '');
        }
        return box;
      }),
    ],
    shared: () => [textList(document, 'info-why-book-direct', 'Why Book Direct', 'Benefit',
      paragraphs(product.details, 'Why Book Direct').flatMap((text) => text.split('\n')))],
  });
}
