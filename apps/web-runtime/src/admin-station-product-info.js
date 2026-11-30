import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { comboInfoGroups } from './admin-station-product-info-combo.js';
import { createProductSectionHead } from './admin-station-product-sections.js';
import { chips, labelledRows, node, productSummaryFixture } from './admin-station-product-summary.js';
import { syncPresentationFieldStatus } from './admin-station-field-status.js';

/** @typedef {{ included: ReadonlyArray<string>, notIncluded: ReadonlyArray<string>, bring: ReadonlyArray<string>, details: ReadonlyArray<readonly [string, ReadonlyArray<string>]> }} InfoContent */
/** @typedef {InfoContent & { isCombo?: boolean, groups?: ReadonlyArray<InfoContent & { label: string }> }} ProductInfo */

/* Presentation-only reference copy, including Owner-supplied complete list entries. */
/** @type {ProductInfo} */
export const productInfoFixture = {
  isCombo: productSummaryFixture.isCombo,
  groups: comboInfoGroups,
  included: [
    'Return transfers from Brisbane CBD and Southbank',
    'Conservation & national park fees',
    'Entry fee to Skypoint Observation Deck',
    'Lunch',
    'Expert tour guide providing in vehicle and guided walking commentary',
  ],
  notIncluded: [
    'Morning tea',
    'Entry for additional activities such as Aquaduck or Paradise Jet Boating',
    'Luggage, pram/stroller storage on the bus',
  ],
  bring: ['Camera', 'Hat', 'Sunscreen', 'Water bottle', 'Insect repellent', 'Warm jacket'],
  details: [
    ['Fitness & accessibility', [
      'Suitable for most ages and general fitness levels. The tour includes a guided rainforest walk on formed tracks, which may include uneven natural surfaces and gentle inclines. Comfortable enclosed walking shoes are recommended. This experience is not wheelchair accessible.',
      'Walking Grade 2. More information about the walking grades.',
    ]],
    ['Weather policy', [
      'This extensive hinterland and coastal tour operates in most weather conditions. Coastal rain or showers in one region may not affect inland sections like wildlife reserves, rainforest or lookout stops. Light rain typically does not impact the experience and rainforest environments rely on rain for their lush beauty.',
      'However, for your safety, the tour may be altered, rescheduled or cancelled should conditions such as severe weather, road closures or national park access restrictions occur. If a section of the itinerary cannot proceed, we’ll work to ensure alternatives, and in rare cases where the whole tour is affected you’ll be offered a reschedule or a refund under our normal terms. Guests should wear weather-appropriate clothing and comfortable footwear.',
    ]],
    ['Cancellation', [
      'Plans can change, so we aim to keep things simple and flexible:',
      'Full refund available for cancellations made 48 hours or more prior to departure\nCancellations within 48 hours incur a 100% cancellation fee\nReschedules are permitted up to 24 hours prior (subject to availability)\nNo changes are permitted within 24 hours of departure',
      'Late arrivals and no-shows are treated as cancellations.',
    ]],
    ['Child / Infant info', [
      'This is a family-friendly experience designed to be enjoyed together:',
      'Infants (0–1 years) are welcome (subject to availability) and must be advised at time of booking\nInfant fare is typically 50% of the child rate and does not include refreshments\nChildren (2–16 years) are welcome on tour\nAll children under 16 years must be accompanied by an adult (18+)\nCar seats and booster seats are available on request (limited availability)',
      'Please note: due to the nature of the rainforest walk, prams and strollers are not suitable.',
    ]],
    ['Safety', [
      'Your safety and comfort are central to the experience:',
      'Guided by experienced, fully trained local guides with all required permits\nModern vehicles are maintained to high safety standards and equipped with first aid kits\nGuided walks at Coombabah Lakelands Conservation Park and Natural Bridge are conducted along marked tracks and designated viewing areas\nGuests must remain with the guide at all times during walks and national park visits\nWildlife encounters occur in natural environments and sightings cannot be guaranteed\nNational park conditions may vary due to weather and natural terrain',
      'For comfort and safety, guests are encouraged to wear enclosed walking shoes, bring sun protection and carry a light jacket, particularly during cooler months in the hinterland.',
    ]],
    ['Tour disclaimer', [
      'Southern Cross Tours may alter or cancel any section of any of the itinerary which may result from road closures, weather, suppliers or any other condition of an operational nature. Alternate vehicles may be used in the event that a Southern Cross vehicle is unavailable.',
    ]],
    ['Why Book Direct', [
      'Best price guaranteed\nFlexible booking options\nFree cancellation\nLocal experts and trusted operators\nInstant confirmation\nPersonalised customer support',
    ]],
  ],
};

/* Each row's Info editor field. */
const fieldNames = new Map([
  ['What’s Included', 'info-included'], ['What’s Not Included', 'info-not-included'], ['What to bring', 'info-bring'],
  ['Fitness & accessibility', 'info-fitness'], ['Weather policy', 'info-weather'], ['Cancellation', 'info-cancellation'],
  ['Child / Infant info', 'info-child'], ['Safety', 'info-safety'], ['Tour disclaimer', 'info-disclaimer'],
  ['Why Book Direct', 'info-why-book-direct'],
]);

/** Each row follows its field's Off status; a combo's rows follow that combo's own fields (`-combo-<place>`). Why Book
 * Direct is one field for every combo, so it takes no suffix.
 * @param {ReturnType<typeof labelledRows>} rows @param {string} [suffix] @param {string} [scopeId] */
function followFields(rows, suffix = '', scopeId = productSummaryFixture.id) {
  for (const row of rows.children) {
    const name = fieldNames.get(row.children[0]?.textContent ?? '');
    if (name) row.setAttribute('data-presentation-field', name === 'info-why-book-direct' ? name : `${name}${suffix}`);
  }
  syncPresentationFieldStatus(rows, scopeId);
  return rows;
}

/** @param {Document} document @param {InfoContent['details']} entries */
function infoDetails(document, entries) {
  return entries.map(([label, paragraphs]) => {
    if (label === 'Why Book Direct') {
      return /** @type {readonly [string, Node]} */ ([label, chips(document,
        paragraphs.flatMap((text) => text.split('\n')).map((text) => text.trim()).filter(Boolean))]);
    }
    const copy = node(document, 'div', 'wex-admin-product-info__copy');
    paragraphs.forEach((text) => copy.append(node(document, 'p', 'wex-admin-product-info__paragraph wex-type-navigation-small-semibold', text)));
    return /** @type {readonly [string, Node]} */ ([label, copy]);
  });
}

/** @param {Document} document @param {InfoContent} product @param {string} [suffix] @param {string} [scopeId] */
function infoRows(document, product, suffix = '', scopeId = productSummaryFixture.id) {
  return followFields(labelledRows(document, [
    ['What’s Included', chips(document, product.included)],
    ['What’s Not Included', chips(document, product.notIncluded)],
    ['What to bring', chips(document, product.bring)],
    ...infoDetails(document, product.details),
  ]), suffix, scopeId);
}

/** Read-only Info with shared list chips and readable policy paragraphs.
 * @param {HTMLElement} shell @param {ProductInfo} [product] @param {string} [scopeId] */
export function createProductInfo(shell, product = productInfoFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-info');
  section.setAttribute('aria-label', 'Product info');
  section.append(createProductSectionHead(document, 'info'));
  const groups = product.isCombo === true ? product.groups ?? [] : [];
  const firstGroup = groups[0];
  if (!firstGroup) {
    section.append(infoRows(document, product, '', scopeId));
    return section;
  }
  const { tabs, panel } = createComboTabs(document, {
    tabsClass: 'wex-admin-product-info__groups',
    label: 'Combo info groups',
    panelClass: 'wex-admin-product-info__group',
    groups,
    content: (group, index) => [infoRows(document, group, `-combo-${index}`, scopeId)],
  });
  section.append(tabs, panel);
  const sharedDetails = product.details.filter(([label]) => label === 'Why Book Direct');
  if (sharedDetails.length) section.append(followFields(labelledRows(document, infoDetails(document, sharedDetails)), '', scopeId));
  return section;
}
