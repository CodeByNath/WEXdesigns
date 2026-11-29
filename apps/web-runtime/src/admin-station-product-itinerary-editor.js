import { createFieldRepeater } from './admin-station-field-repeater.js';
import { createComboSectionEditor } from './admin-station-product-combo-editor.js';
import { productItineraryFixture } from './admin-station-product-itinerary.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/**
 * The Itinerary editor (Owner-directed, 30 November 2026): the presentation's steps, per combo. A list of numbered
 * step cards (Step title, Step description, Image) that move up and down; the image is the Media editor's image
 * field. Title and description are required; the image may be empty, as the presentation then omits it. The field
 * name starts `itinerary-`, so Off never mutes another section.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-itinerary.js').ProductItinerary} [product]
 * @param {string} [scopeId]
 */
export function createProductItineraryEditor(shell, product = productItineraryFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'itinerary',
    label: 'Itinerary editor',
    tabsLabel: 'Combo itinerary editor groups',
    scopeId,
    groups: product.groups ?? [],
    isCombo: product.isCombo === true,
    product,
    fields: (source, name) => [
      createFieldRepeater(document, {
        name: name('itinerary-steps'),
        label: 'What You’ll Experience / Itinerary',
        itemLabel: 'step',
        itemTitle: 'Step',
        addText: 'Step',
        movable: true,
        numbered: true,
        parts: [
          { key: 'title', label: 'Step title', required: true },
          { key: 'description', label: 'Step description', required: true },
          { key: 'image', label: 'Image', image: true },
        ],
        values: (source?.steps ?? []).map((/** @type {import('./admin-station-product-itinerary.js').ItineraryStep} */ step) => ({
          title: step.title,
          description: step.description,
          image: step.image?.src ?? '',
          imageAlt: step.image?.alt ?? '',
        })),
      }),
    ],
  });
}
