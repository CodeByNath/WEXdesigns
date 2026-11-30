import { createOutlinedField } from './admin-station-outlined-field.js';
import { createCheckboxField, setCheckboxFieldValue } from './admin-station-checkbox-field.js';
import { createFieldRepeater, fieldRepeaterValues, setFieldRepeaterValues } from './admin-station-field-repeater.js';
import { currencyFieldValue, formatPrice } from './admin-station-currency-field.js';
import { setComboTabs } from './admin-station-product-combo-tabs.js';
import { setAdminDrawerActionState } from './admin-station-drawer-footer.js';
import { productSummaryFixture } from './admin-station-product-summary.js';
import { keepFieldStatus, syncContentFieldStatus } from './admin-station-field-status.js';
import { formConfigurationAdapterFor, restoreFormConfiguration } from './admin-station-form-configuration.js';
import { productEditorsState, registerProductEditor } from './admin-station-product-editors.js';

/** The Overview text fields, from the Product Summary values and in its order. Platform ID is system-owned; Booking ID
 * is pulled from Booking and Price from Pricing's Advertised price, so all three are read only here. Every editable
 * field is required: Publish stays disabled while one is empty. */
const overviewFields = [
  { name: 'name', label: 'Name', key: 'name', required: true },
  { name: 'platform-id', label: 'Platform ID', key: 'id', readOnly: true },
  { name: 'booking-id', label: 'Booking ID', key: 'productCode', readOnly: true },
  { name: 'marketing-title', label: 'Marketing Title', key: 'marketingTitle', required: true },
  { name: 'tagline', label: 'Tagline', key: 'tagline', required: true },
  { name: 'rating', label: 'Rating', key: 'ratings', required: true },
  { name: 'review-count', label: 'Review count', key: 'reviews', required: true },
  { name: 'price', label: 'Price', key: 'price', readOnly: true },
  { name: 'duration', label: 'Duration', key: 'duration', required: true },
  { name: 'language', label: 'Language', key: 'language', required: true },
  { name: 'category', label: 'Category', key: 'category', required: true },
];

/**
 * The Overview editor: Type first (checked is Combo, unchecked the regular Single product) with the Combo short names list, one outlined field per Overview value, then the Labels
 * list. It sits in the main content shell and shows only in the editor view of the Overview section
 * (`admin-station-drawer-editor.css`).
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-summary.js').ProductSummary} [product]
 * @param {string} [scopeId]
 */
export function createProductOverviewEditor(shell, product = productSummaryFixture, scopeId = product.id) {
  const document = shell.ownerDocument;
  const section = document.createElement('section');
  section.className = 'wex-admin-product-editor';
  section.dataset.adminProductEditor = 'overview';
  section.setAttribute('aria-label', 'Overview editor');
  /* The Form configuration key: this form, for this record. The published configuration is restored from the host adapter. */
  section.dataset.formId = 'overview';
  section.dataset.formScope = scopeId;
  section.append(createCheckboxField(document, { name: 'type', label: 'Type', text: 'This is a Combo', checked: product.isCombo === true }));
  const comboNames = product.comboNames ?? [];
  /* The combo field group: one short name per combo, any number; each produces a tab in every combo section. */
  section.append(createFieldRepeater(document, {
    name: 'combo-names',
    label: 'Combo short names',
    itemLabel: 'combo',
    addText: 'Combo',
    keyed: true,
    parts: [{ key: 'text', label: 'Combo short name', required: true }],
    values: comboNames.map((text, index) => ({ key: String(index), text })),
  }));
  for (const { key, ...field } of overviewFields) {
    section.append(createOutlinedField(document, { ...field, value: String(product[/** @type {keyof typeof product} */ (key)] ?? '') }));
  }
  section.append(createFieldRepeater(document, {
    name: 'labels',
    label: 'Labels',
    itemLabel: 'label',
    addText: 'Labels',
    parts: [{ key: 'text', label: 'Label', required: true }],
    values: (product.labels ?? []).map((text) => ({ text })),
  }));
  let initial = overviewEditorValues(section);
  registerProductEditor(section, {
    state: (editor) => overviewEditorState(editor, initial),
    discard: (editor) => discardOverviewEditor(editor, initial),
    /* Publish: the published values become the starting values (Discard then returns to them). */
    publish: (editor) => {
      initial = overviewEditorValues(editor);
      for (const input of editor.querySelectorAll('textarea')) input.defaultValue = input.value;
    },
  });
  keepFieldStatus(section, scopeId);
  void restoreFormConfiguration(section, formConfigurationAdapterFor(shell));
  /* Type shows or hides the combo field group; its names are required only while it shows. */
  const syncCombo = () => {
    const type = section.querySelector(':scope > [data-field-name="type"] input');
    const combo = type instanceof HTMLInputElement && type.checked;
    const box = section.querySelector(':scope > [data-field-name="combo-names"]');
    if (!(box instanceof HTMLElement)) return [];
    box.hidden = !combo;
    for (const input of box.querySelectorAll('textarea')) input.required = combo;
    return fieldRepeaterValues(box).map((value) => ({ key: value.key ?? '', name: value.text ?? '' }));
  };
  syncCombo();
  const sync = () => {
    const combos = syncCombo();
    const type = section.querySelector(':scope > [data-field-name="type"] input');
    if (section.parentElement) setComboTabs(section.parentElement, combos, comboNames, type instanceof HTMLInputElement && type.checked);
    syncContentFieldStatus(section);
    for (const input of section.querySelectorAll('textarea')) input.setAttribute('aria-invalid', String(input.required && input.value.trim() === ''));
    setAdminDrawerActionState(shell, productEditorsState(shell));
  };
  section.addEventListener('input', sync);
  return section;
}

/**
 * Overview's read only Price follows Pricing's Advertised price as it is typed, with its currency, as presented.
 * @param {Element} overview @param {Element} pricing
 */
export function pullOverviewPrice(overview, pricing) {
  pricing.addEventListener('input', () => {
    const input = overview.querySelector(':scope > [data-field-name="price"] textarea');
    const currencyField = pricing.querySelector(':scope > [data-field-name="currency"]');
    const currency = currencyField ? currencyFieldValue(currencyField) : null;
    const amount = pricing.querySelector(':scope > [data-field-name="advertised-price"] textarea');
    if (!(input instanceof HTMLTextAreaElement) || !(amount instanceof HTMLTextAreaElement) || !currency) return;
    input.value = formatPrice(currency, amount.value);
    input.defaultValue = input.value;
    if (input.parentElement) input.parentElement.dataset.value = input.value;
  });
}

/** The text boxes of the single fields (the Labels list keeps its own). @param {Element} editor @returns {HTMLTextAreaElement[]} */
const textBoxes = (editor) => /** @type {HTMLTextAreaElement[]} */ ([...editor.querySelectorAll(':scope > .wex-admin-outlined-field textarea')]);

/** The editable values; the read only ones are pulled from elsewhere, so they are never an Overview change.
 * @param {Element} editor */
function overviewEditorValues(editor) {
  const type = editor.querySelector(':scope > [data-field-name="type"] input');
  const labels = editor.querySelector(':scope > [data-field-name="labels"]');
  const combos = editor.querySelector(':scope > [data-field-name="combo-names"]');
  return {
    type: type instanceof HTMLInputElement && type.checked,
    fields: textBoxes(editor).filter((input) => !input.readOnly).map((input) => input.value),
    labels: labels ? fieldRepeaterValues(labels) : [],
    combos: combos ? fieldRepeaterValues(combos) : [],
  };
}

/** What the footer needs: dirty once any value differs from its starting value; publishable once no required field is empty.
 * @param {HTMLElement} editor @param {ReturnType<typeof overviewEditorValues>} initial */
export function overviewEditorState(editor, initial) {
  return {
    dirty: JSON.stringify(overviewEditorValues(editor)) !== JSON.stringify(initial),
    publishable: [...editor.querySelectorAll('textarea')].every((input) => !input.required || input.value.trim() !== ''),
  };
}

/** Discard: every value returns to its starting value, the Labels list included.
 * @param {HTMLElement} editor @param {ReturnType<typeof overviewEditorValues>} initial */
export function discardOverviewEditor(editor, initial) {
  const type = editor.querySelector(':scope > [data-field-name="type"]');
  if (type) setCheckboxFieldValue(type, initial.type);
  const labels = editor.querySelector(':scope > [data-field-name="labels"]');
  if (labels) setFieldRepeaterValues(labels, initial.labels);
  const combos = editor.querySelector(':scope > [data-field-name="combo-names"]');
  if (combos) setFieldRepeaterValues(combos, initial.combos);
  for (const input of textBoxes(editor)) {
    input.value = input.defaultValue;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  editor.dispatchEvent(new Event('input', { bubbles: true }));
}
