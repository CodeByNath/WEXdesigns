import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { createProductSectionHead } from './admin-station-product-sections.js';
import { chips, labelledRows, node, productSummaryFixture } from './admin-station-product-summary.js';
import { syncPresentationFieldStatus } from './admin-station-field-status.js';
import { comboDescriptionGroups } from './admin-station-product-description-combo.js';

/** @typedef {{ description: string, highlights: ReadonlyArray<string> }} DescriptionContent */
/** @typedef {DescriptionContent & { isCombo?: boolean, groups?: ReadonlyArray<DescriptionContent & { label: string }> }} ProductDescription */

/* Preview copy from the Owner's Description reference, shown here and edited in the Description editor. */
/** @type {ProductDescription} */
export const productDescriptionFixture = Object.freeze({
  isCombo: productSummaryFixture.isCombo,
  groups: comboDescriptionGroups,
  description: 'Experience the best of the Gold Coast on a full-day tour from Brisbane, combining wildlife, coastal views and rainforest landscapes in one seamless journey. Begin your day at Coombabah Lakelands Conservation Park, where you’ll have the chance to spot kangaroos and koalas in their natural habitat.',
  highlights: Object.freeze([
    'Visit Coombabah Lakelands Conservation Park where kangaroos and koalas are common sights',
    'Enjoy a scenic drive along the Gold Coast coastline and The Spit, with opportunity to see whales (seasonal) and dolphins',
    'Learn the history, culture and customs of the local Yugambeh aboriginal First Nations people from expert guides',
    'Lunch with 360° views at Skypoint Observation Deck at Queensland’s tallest building, Q1',
    'Free time in Surfers Paradise to explore, shop or relax on the beach',
    'ECO certified, small group tours with our friendly guide offers a personalised experience',
    'Optional upgrades including jet boating and Aquaduck experiences at discounted rates',
    'Explore the UNESCO World Heritage listed Springbrook National Park with a fully guided rainforest walk to Natural Bridge',
  ]),
});

/** Each row is its Description editor field, so an Off field reads "(inactive)" here. A combo's rows follow that
 * combo's own fields (`-combo-<place>`), the one product's rows the plain ones.
 * @param {Document} document @param {DescriptionContent} product @param {string} [suffix] @param {string} [scopeId] */
function descriptionRows(document, product, suffix = '', scopeId = productSummaryFixture.id) {
  const rows = labelledRows(document, [
    ['Product description', node(document, 'p', 'wex-admin-product-description__copy wex-type-navigation-small-semibold', product.description)],
    ['Quick Highlights', chips(document, product.highlights)],
  ]);
  const fieldNames = new Map([['Product description', 'product-description'], ['Quick Highlights', 'quick-highlights']]);
  for (const row of rows.children) {
    const name = fieldNames.get(row.children[0]?.textContent ?? '');
    if (name) row.setAttribute('data-presentation-field', `${name}${suffix}`);
  }
  syncPresentationFieldStatus(rows, scopeId);
  return rows;
}

/**
 * Read-only Description in the Full Drawer's main content shell. Uses the same
 * section heading and label/value rows as Overview and Pricing, with plain text
 * and the same neutral highlights chips as Pricing, never editing controls or HTML from a provider.
 * @param {HTMLElement} shell
 * @param {ProductDescription} [product]
 * @param {string} [scopeId]
 * @returns {HTMLElement}
 */
export function createProductDescription(shell, product = productDescriptionFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-description');
  section.setAttribute('aria-label', 'Product description');
  section.append(createProductSectionHead(document, 'description'));
  const groups = product.isCombo === true ? product.groups ?? [] : [];
  const firstGroup = groups[0];
  if (!firstGroup) {
    section.append(descriptionRows(document, product, '', scopeId));
    return section;
  }

  // The exact Toggle / Small Horizontal classes used by Notification filters.
  const { tabs, panel } = createComboTabs(document, {
    tabsClass: 'wex-admin-product-description__groups',
    label: 'Combo description groups',
    panelClass: 'wex-admin-product-description__group',
    groups,
    content: (group, index) => [descriptionRows(document, group, `-combo-${index}`, scopeId)],
  });
  section.append(tabs, panel);
  return section;
}
