import { createOutlinedField } from './admin-station-outlined-field.js';
import { createChoiceField } from './admin-station-choice-field.js';
import { createFieldRepeater } from './admin-station-field-repeater.js';
import { createComboSectionEditor } from './admin-station-product-combo-editor.js';
import { faqBookingFixture } from './admin-station-product-faq-booking.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/** @param {Document} document @param {string} name @param {string} label @param {string} value @param {boolean} required @param {'first' | 'second'} [row] */
function text(document, name, label, value, required, row) {
  const box = createOutlinedField(document, { name, label, value, required });
  if (row) {
    box.setAttribute('data-field-row', row);
    /* A long label: the pair stacks on mobile. */
    box.setAttribute('data-field-row-stack', '');
  }
  return box;
}

/** Booking system: the chooser, offering the supplied system (a host supplies its list).
 * @param {Document} document @param {string} value */
function bookingSystem(document, value) {
  const { box, show } = createChoiceField(document, {
    name: 'faq-booking-system',
    label: 'Booking system',
    choices: [[value, value]],
    onChoose: (code, trigger) => {
      show(code, code);
      trigger.focus();
      box.dispatchEvent(new Event('input', { bubbles: true }));
    },
  });
  show(value, value);
  box.setAttribute('data-field-row', 'first');
  box.setAttribute('data-field-row-stack', '');
  return box;
}

/**
 * The FAQs editor: each combo keeps its own numbered, movable Q&A cards. Question and Answer are required.
 * Its existing form key and field names are retained. Shared booking fields are in section 11's own editor.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-faq-booking.js').ProductFaqBooking} [product]
 * @param {string} [scopeId]
 */
export function createProductFaqBookingEditor(shell, product = faqBookingFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'faq-booking',
    label: 'FAQs editor',
    tabsLabel: 'Combo FAQ editor groups',
    scopeId,
    groups: product.groups ?? [],
    isCombo: product.isCombo === true,
    product,
    fields: (source, name) => [
      createFieldRepeater(document, {
        name: name('faq-list'),
        label: 'FAQ',
        itemLabel: 'Q&A',
        itemTitle: 'Q&A',
        addText: 'FAQ',
        movable: true,
        numbered: true,
        parts: [
          { key: 'question', label: 'Question', required: true },
          { key: 'answer', label: 'Answer', required: true },
        ],
        values: (source?.faqs ?? []).map((/** @type {import('./admin-station-product-faq-booking.js').ProductFaq} */ faq) => ({ ...faq })),
      }),
    ],
  });
}

/** Booking, Reviews and Catalogue destinations are shared across all combos.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-faq-booking.js').ProductFaqBooking} [product]
 * @param {string} [scopeId] */
export function createProductBookingEditor(shell, product = faqBookingFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  return createComboSectionEditor(shell, {
    id: 'booking',
    label: 'Booking editor',
    tabsLabel: 'Booking editor groups',
    scopeId,
    groups: [],
    isCombo: false,
    product,
    fields: () => [
      bookingSystem(document, product.bookingSystem),
      text(document, 'faq-primary-code', 'Primary product code', product.primaryCode, true, 'second'),
      text(document, 'faq-alt-code', 'Alt product code', product.altCode, false),
      text(document, 'faq-reviews', 'Reviews embed / shortcode', product.reviews, false),
      createFieldRepeater(document, {
        name: 'faq-destinations',
        label: 'Catalogue destinations',
        description: 'Where a category or promotion page for this product lives, for example an early-bird page. Give an absolute path, or a category ID and a slug. Stored as typed; nothing is checked or used yet.',
        itemLabel: 'destination',
        itemTitle: 'Catalogue destination',
        addText: 'Catalogue destination',
        parts: [
          { key: 'label', label: 'Label' },
          { key: 'absolutePath', label: 'Absolute path' },
          { key: 'categoryId', label: 'Category ID' },
          { key: 'slug', label: 'Slug' },
        ],
        values: product.destinations.map((destination) => ({ label: destination, absolutePath: '', categoryId: '', slug: '' })),
      }),
    ],
  });
}

/** Overview's read only Booking ID follows the primary product code as it is typed.
 * @param {Element} overview @param {Element} booking */
export function pullOverviewBookingId(overview, booking) {
  booking.addEventListener('input', () => {
    const input = overview.querySelector(':scope > [data-field-name="booking-id"] textarea');
    const code = booking.querySelector(':scope > [data-field-name="faq-primary-code"] textarea');
    if (!(input instanceof HTMLTextAreaElement) || !(code instanceof HTMLTextAreaElement)) return;
    input.value = code.value;
    input.defaultValue = code.value;
    if (input.parentElement) input.parentElement.dataset.value = code.value;
  });
}
