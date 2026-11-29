import { createOutlinedField } from './admin-station-outlined-field.js';
import { createFieldRepeater } from './admin-station-field-repeater.js';
import { createComboSectionEditor } from './admin-station-product-combo-editor.js';
import { productSnapshotFixture } from './admin-station-product-snapshot.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/* The presentation's values in its order: field, label, source key, required, and its place in a shared row
 * (the pairs of the Owner's reference). Walking and Return time may be empty: the presentation then omits them. */
const snapshotFields = /** @type {const} */ ([
  ['snapshot-duration', 'Duration', 'duration', true, 'first'],
  ['snapshot-walking', 'Walking', 'walking', false, 'second'],
  ['snapshot-departure-time', 'Departure time', 'departureTime', true, 'first'],
  ['snapshot-return-time', 'Return time', 'returnTime', false, 'second'],
  ['snapshot-fitness', 'Fitness', 'fitness', true, 'first'],
  ['snapshot-group-size', 'Group size', 'groupSize', true, 'second'],
  ['snapshot-min-age', 'Min age', 'minAge', true, 'first'],
  ['snapshot-pickup', 'Pickup', 'pickup', true, 'second'],
  ['snapshot-operated-by', 'Operated by', 'operatedBy', true, 'own'],
]);

/**
 * The Snapshot editor (Owner-directed, 30 November 2026): the presentation's ten values, per combo. Nine text
 * fields, paired in rows as in the reference, then the Languages list. Field names start `snapshot-`, so a field
 * switched off here never mutes another section's field of the same label (Overview also has Duration).
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-snapshot.js').ProductSnapshot} [product]
 * @param {string} [scopeId]
 */
export function createProductSnapshotEditor(shell, product = productSnapshotFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'snapshot',
    label: 'Snapshot editor',
    tabsLabel: 'Combo snapshot editor groups',
    scopeId,
    groups: product.groups ?? [],
    isCombo: product.isCombo === true,
    product,
    fields: (source, name) => [
      ...snapshotFields.map(([field, label, key, required, row]) => {
        const box = createOutlinedField(document, { name: name(field), label, value: String(source?.[key] ?? ''), required });
        if (row !== 'own') box.setAttribute('data-field-row', row);
        return box;
      }),
      createFieldRepeater(document, {
        name: name('snapshot-languages'),
        label: 'Languages',
        itemLabel: 'language',
        addText: 'Language',
        parts: [{ key: 'text', label: 'Language', required: true }],
        values: (source?.languages ?? []).map((/** @type {string} */ text) => ({ text })),
      }),
    ],
  });
}
