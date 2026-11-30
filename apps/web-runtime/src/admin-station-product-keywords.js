import { createProductSectionHead } from './admin-station-product-sections.js';
import { chips, labelledRows, node, productSummaryFixture } from './admin-station-product-summary.js';
import { syncPresentationFieldStatus } from './admin-station-field-status.js';

/** @typedef {{ activityTypes: ReadonlyArray<string>, audienceLevels: ReadonlyArray<string>, experienceGroups: ReadonlyArray<string> }} ProductKeywords */

/* Reference vocabulary for presentation preview, not persisted selections; edited in the Keywords editor. */
/** @type {ProductKeywords} */
export const productKeywordsFixture = {
  activityTypes: ['Combo', 'Food & Wine', 'Jet Boating', 'Rainforest Walk', 'Sightseeing', 'Wildlife'],
  audienceLevels: ['All Ages', 'Couples', 'Family Friendly', 'Groups', 'Seniors Welcome'],
  experienceGroups: ['Adrenaline', 'Eco', 'Guided', 'Relaxed', 'Scenic'],
};

/** Read-only Keywords with the shared labels and neutral value chips.
 * @param {HTMLElement} shell @param {ProductKeywords} [product] @param {string} [scopeId] */
export function createProductKeywords(shell, product = productKeywordsFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-keywords');
  section.setAttribute('aria-label', 'Product keywords');
  const rows = labelledRows(document, [
    ['Activity Type', chips(document, product.activityTypes)],
    ['Audience Level', chips(document, product.audienceLevels)],
    ['Experience Group', chips(document, product.experienceGroups)],
  ]);
  /* Each row is its Keywords editor field, so an Off field reads "(inactive)" here. */
  const fieldNames = new Map([['Activity Type', 'keywords-activity-types'], ['Audience Level', 'keywords-audience-levels'], ['Experience Group', 'keywords-experience-groups']]);
  for (const row of rows.children) {
    const name = fieldNames.get(row.children[0]?.textContent ?? '');
    if (name) row.setAttribute('data-presentation-field', name);
  }
  section.append(createProductSectionHead(document, 'product-keywords'), rows);
  syncPresentationFieldStatus(section, scopeId);
  return section;
}
