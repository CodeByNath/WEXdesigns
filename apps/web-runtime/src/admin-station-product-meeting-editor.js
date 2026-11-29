import { createFieldRepeater } from './admin-station-field-repeater.js';
import { createComboSectionEditor } from './admin-station-product-combo-editor.js';
import { productMeetingFixture } from './admin-station-product-meeting.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/**
 * The Meeting editor (Owner-directed, 30 November 2026): the presentation's one value, the meeting points, per combo.
 * A list of point cards (Time beside Label, then Address and Map URL, as in the Owner's reference). Map URL may be
 * empty: the presentation then omits it. The field name starts `meeting-`, so Off never mutes another section.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-meeting.js').ProductMeeting} [product]
 * @param {string} [scopeId]
 */
export function createProductMeetingEditor(shell, product = productMeetingFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'meeting',
    label: 'Meeting editor',
    tabsLabel: 'Combo meeting editor groups',
    scopeId,
    groups: product.groups ?? [],
    isCombo: product.isCombo === true,
    product,
    fields: (source, name) => [
      createFieldRepeater(document, {
        name: name('meeting-points'),
        label: 'Meeting points',
        itemLabel: 'meeting point',
        itemTitle: 'Meeting point',
        addText: 'Meeting point',
        parts: [
          { key: 'time', label: 'Time', required: true },
          { key: 'label', label: 'Label', required: true },
          { key: 'address', label: 'Address', required: true },
          { key: 'mapUrl', label: 'Map URL' },
        ],
        values: (source?.points ?? []).map((/** @type {import('./admin-station-product-meeting.js').MeetingPoint} */ point) => ({ ...point })),
      }),
    ],
  });
}
