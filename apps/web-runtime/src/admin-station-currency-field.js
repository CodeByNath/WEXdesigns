import { createChoiceField } from './admin-station-choice-field.js';

/** Owner-approved currencies (27 November 2026): code and the symbol written before a price. AUD is the default. */
export const CURRENCIES = /** @type {const} */ ([['AUD', 'A$'], ['NZD', 'NZ$'], ['USD', 'US$'], ['EUR', '€'], ['GBP', '£']]);

/** @typedef {{ mode: 'list' | 'custom', value: string }} Currency */

/** The text written before a price: the listed currency's symbol, or the custom text as typed. @param {Currency} currency */
export function currencySymbol(currency) {
  if (currency.mode === 'custom') return currency.value;
  return CURRENCIES.find(([code]) => code === currency.value)?.[1] ?? currency.value;
}

/** A price as presented: the currency symbol, then the amount. @param {Currency} currency @param {string} amount */
export function formatPrice(currency, amount) {
  return `${currencySymbol(currency)}${amount}`;
}

/**
 * The Currency field (editor and form only, never presentation): a chooser field
 * (the listed currencies, then Custom). Custom shows a text value to type
 * the currency manually. The choice is a content value (an input event), not Form configuration.
 * @param {Document} document @param {{ name: string, label: string, value: Currency }} options
 */
export function createCurrencyField(document, { name, label, value }) {
  /** @type {Currency} */
  let current = { ...value };
  const { box, control, menu, show } = createChoiceField(document, {
    name,
    label,
    choices: [...CURRENCIES.map(([code, symbol]) => /** @type {const} */ ([code, `${code} (${symbol})`])), ['custom', 'Custom']],
    onChoose: (code, trigger) => {
      current = code === 'custom' ? { mode: 'custom', value: current.mode === 'custom' ? current.value : '' } : { mode: 'list', value: code };
      draw();
      if (code === 'custom') custom.focus(); else trigger.focus();
      box.dispatchEvent(new Event('input', { bubbles: true }));
    },
  });
  const custom = document.createElement('textarea');
  custom.className = 'wex-admin-outlined-field__input';
  custom.name = `${name}-custom`;
  custom.rows = 1;
  custom.setAttribute('aria-label', `${label} (custom)`);
  const draw = () => {
    const listed = current.mode === 'list' ? CURRENCIES.find(([code]) => code === current.value) : undefined;
    show(current.mode === 'custom' ? 'custom' : current.value, listed ? `${listed[0]} (${listed[1]})` : 'Custom');
    custom.hidden = current.mode !== 'custom';
    if (document.activeElement !== custom) custom.value = current.mode === 'custom' ? current.value : '';
    custom.required = current.mode === 'custom';
    custom.setAttribute('aria-invalid', String(current.mode === 'custom' && current.value.trim() === ''));
  };
  custom.addEventListener('input', () => { current = { mode: 'custom', value: custom.value }; draw(); });
  currencies.set(box, { get: () => current, set: (next) => { current = { ...next }; draw(); } });
  draw();
  control.insertBefore(custom, menu);
  return box;
}

/** @type {WeakMap<Element, { get: () => Currency, set: (next: Currency) => void }>} */
const currencies = new WeakMap();

/** @param {Element} box @returns {Currency | null} */
export function currencyFieldValue(box) {
  return currencies.get(box)?.get() ?? null;
}

/** @param {Element} box @param {Currency} value */
export function setCurrencyFieldValue(box, value) {
  currencies.get(box)?.set(value);
}
