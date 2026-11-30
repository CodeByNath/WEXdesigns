import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { comboFaqGroups } from './admin-station-product-faq-booking-combo.js';
import { createProductSectionHead } from './admin-station-product-sections.js';
import { chips, labelledRows, node, productSummaryFixture } from './admin-station-product-summary.js';
import { syncPresentationFieldStatus } from './admin-station-field-status.js';

/** @typedef {{ question: string, answer: string }} ProductFaq */
/** @typedef {{ faqs: ReadonlyArray<ProductFaq>, isCombo?: boolean, groups?: ReadonlyArray<{ label: string, faqs: ReadonlyArray<ProductFaq> }>, reviews: string, bookingSystem: string, primaryCode: string, altCode: string, destinations: ReadonlyArray<string> }} ProductFaqBooking */

/* Read-only preview copy: combo FAQs switch by activity; booking details stay shared. */
/** @type {ProductFaqBooking} */
export const faqBookingFixture = {
  isCombo: productSummaryFixture.isCombo,
  groups: comboFaqGroups,
  faqs: [
    { question: 'Where does the tour depart from?', answer: 'The tour departs from selected Brisbane CBD locations including Southbank, Sofitel Brisbane Central, and Royal on the Park. Exact pick-up details are confirmed after booking.' },
    { question: 'Will we see kangaroos and koalas?', answer: 'Coombabah Lakelands Conservation Park is known for frequent sightings of kangaroos and koalas in their natural habitat. As wildlife is free roaming, sightings cannot be guaranteed, but the area is recognised for its strong wildlife presence.' },
    { question: 'How much walking is involved?', answer: 'The tour includes short, guided walks at Coombabah Lakelands Conservation Park and Natural Bridge in Springbrook National Park. Tracks may include uneven ground, steps and short inclines. A reasonable level of mobility is required, and enclosed walking shoes are recommended.' },
    { question: 'Is lunch included?', answer: 'Yes. The tour includes lunch at SkyPoint Observation Deck, offering panoramic views across the Gold Coast while you enjoy your meal.' },
    { question: 'Are there optional activities available?', answer: 'Yes. During free time in Surfers Paradise, optional activities such as Aquaduck or jet boat experiences may be available at an additional cost. These activities are not included in the standard tour price. Guests who choose to pre-purchase optional activities before the day of the tour may receive significant discounted rates compared to on-the-day pricing.' },
  ],
  reviews: '',
  bookingSystem: 'Rezdy',
  primaryCode: 'PBASBR',
  altCode: '',
  destinations: [],
};

/** @param {Document} document @param {string} text */
const copy = (document, text) => node(document, 'p', 'wex-admin-product-faq-booking__text wex-type-navigation-small-semibold', text);

/* Each shared booking row follows its Booking editor field. */
const bookingFields = new Map([
  ['Booking system', 'faq-booking-system'], ['Primary product code', 'faq-primary-code'], ['Alt product code', 'faq-alt-code'],
  ['Reviews embed / shortcode', 'faq-reviews'], ['Catalogue destinations', 'faq-destinations'],
]);

/** Rows follow their editor field's Off status. @param {ReturnType<typeof labelledRows>} rows @param {(label: string) => string | undefined} field @param {string} [scopeId] */
function followFields(rows, field, scopeId = productSummaryFixture.id) {
  for (const row of rows.children) {
    const name = field(row.children[0]?.textContent ?? '');
    if (name) row.setAttribute('data-presentation-field', name);
  }
  syncPresentationFieldStatus(rows, scopeId);
  return rows;
}

/** The Q&As are one editor field (a list); a combo's follow that combo's own field (`-combo-<place>`).
 * @param {Document} document @param {ReadonlyArray<ProductFaq>} faqs @param {string} [suffix] @param {string} [scopeId] */
function faqSections(document, faqs, suffix = '', scopeId = productSummaryFixture.id) {
  return faqs.map((faq, index) => {
    const group = node(document, 'section', 'wex-admin-product-faq-booking__group');
    group.setAttribute('aria-label', `Q&A ${index + 1}`);
    group.append(
      node(document, 'h4', 'wex-admin-product-faq-booking__text wex-type-navigation-small-semibold', `Q&A ${index + 1}`),
      followFields(labelledRows(document, [
        ['Question', copy(document, faq.question)],
        ['Answer', copy(document, faq.answer)],
      ]), () => `faq-list${suffix}`, scopeId),
    );
    return group;
  });
}

/** Read-only FAQ and booking metadata. Supplied shortcode text is never executed.
 * @param {HTMLElement} shell @param {ProductFaqBooking} [product] @param {string} [scopeId] */
export function createProductFaqBooking(shell, product = faqBookingFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-faq-booking');
  section.setAttribute('aria-label', 'Product FAQs');
  section.append(createProductSectionHead(document, 'faq-booking'));
  const groups = product.isCombo === true ? product.groups ?? [] : [];
  const firstGroup = groups[0];
  if (!firstGroup) {
    section.append(...faqSections(document, product.faqs, '', scopeId));
  } else {
    const { tabs, panel } = createComboTabs(document, {
      tabsClass: 'wex-admin-product-faq-booking__groups',
      label: 'Combo FAQ groups',
      panelClass: 'wex-admin-product-faq-booking__activity',
      groups,
      content: (group, index) => faqSections(document, group.faqs, `-combo-${index}`, scopeId),
    });
    section.append(tabs, panel);
  }
  return section;
}

/** Shared booking metadata, independent of the FAQ activity tabs. Supplied shortcode text is never executed.
 * @param {HTMLElement} shell @param {ProductFaqBooking} [product] @param {string} [scopeId] */
export function createProductBooking(shell, product = faqBookingFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = node(document, 'section', 'wex-admin-product-booking');
  section.setAttribute('aria-label', 'Product booking');
  section.append(createProductSectionHead(document, 'booking'));
  const booking = node(document, 'section', 'wex-admin-product-faq-booking__group wex-admin-product-faq-booking__booking');
  booking.setAttribute('aria-label', 'Booking details');
  booking.append(
    node(document, 'h4', 'wex-admin-product-faq-booking__text wex-type-navigation-small-semibold', 'Booking details'),
    followFields(labelledRows(document, [
      ['Booking system', copy(document, product.bookingSystem)],
      ['Primary product code', copy(document, product.primaryCode)],
      ...(product.altCode ? [/** @type {readonly [string, Node]} */ (['Alt product code', copy(document, product.altCode)])] : []),
      ...(product.reviews ? [/** @type {readonly [string, Node]} */ (['Reviews embed / shortcode', copy(document, product.reviews)])] : []),
      ...(product.destinations.length ? [/** @type {readonly [string, Node]} */ (['Catalogue destinations', chips(document, product.destinations)])] : []),
    ]), (label) => bookingFields.get(label), scopeId),
  );
  section.append(booking);
  return section;
}
