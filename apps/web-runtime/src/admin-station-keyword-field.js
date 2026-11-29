import { createFieldRepeater, fieldRepeaterValues, setFieldRepeaterValues, textButton } from './admin-station-field-repeater.js';

/** @type {WeakMap<Element, () => void>} */
const syncs = new WeakMap();

/**
 * Keyword field (Keywords editor, Owner-directed 30 November 2026): the shared list of text items, each with Remove,
 * so heading, dividers, gaps and Form Editor behaviour are the shared ones. Its actions are Browse or select, which
 * shows or hides a checkbox for every known keyword, and the list's Add for a new one. A ticked keyword is in the
 * list; a new keyword joins the choices while it is in the list. Ticking is a content change (input event). The
 * checkbox is the existing native one (as Overview Type). Not a registered Global Component.
 * @param {Document} document
 * @param {{ name: string, label: string, vocabulary: ReadonlyArray<string>, values: ReadonlyArray<string> }} options
 */
export function createKeywordField(document, { name, label, vocabulary, values }) {
  const box = createFieldRepeater(document, {
    name,
    label,
    itemLabel: 'keyword',
    addText: 'Keyword',
    parts: [{ key: 'text', label: 'Keyword', required: true }],
    values: values.map((text) => ({ text })),
  });
  box.classList.add('wex-admin-keyword-field');
  const browse = textButton(document, 'list', 'Browse or select', `Browse or select ${label}`);
  browse.setAttribute('aria-expanded', 'false');
  const actions = document.createElement('div');
  actions.className = 'wex-admin-keyword-field__actions';
  const add = box.querySelector('[data-repeater-add]');
  actions.append(browse, ...(add ? [add] : []));
  const choices = document.createElement('div');
  choices.className = 'wex-admin-keyword-field__choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', `${label} keywords`);
  choices.hidden = true;
  browse.addEventListener('click', () => {
    choices.hidden = !choices.hidden;
    browse.setAttribute('aria-expanded', String(!choices.hidden));
  });
  box.append(actions, choices);

  const listed = () => fieldRepeaterValues(box).map((value) => value.text ?? '');
  /** @type {Map<string, { row: HTMLElement, input: HTMLInputElement }>} */
  const rows = new Map();
  /** @param {string} keyword */
  const choice = (keyword) => {
    const row = document.createElement('label');
    row.className = 'wex-admin-checkbox-field__control wex-type-navigation-small-semibold';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'wex-admin-checkbox-field__input';
    const text = document.createElement('span');
    text.textContent = keyword;
    row.append(input, text);
    /* The checkbox is not a value of its own: the list is, and it reports the change once updated. */
    input.addEventListener('input', (event) => event.stopPropagation());
    input.addEventListener('change', (event) => {
      event.stopPropagation();
      const next = input.checked ? [...listed(), keyword] : listed().filter((value) => value !== keyword);
      setFieldRepeaterValues(box, next.map((value) => ({ text: value })));
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });
    choices.append(row);
    rows.set(keyword, { row, input });
  };
  const sync = () => {
    const current = listed();
    const known = new Set([...vocabulary, ...current.filter((value) => value.trim() !== '')]);
    for (const [keyword, { row }] of rows) {
      if (!known.has(keyword)) { row.remove(); rows.delete(keyword); }
    }
    for (const keyword of known) if (!rows.has(keyword)) choice(keyword);
    for (const [keyword, { input }] of rows) input.checked = current.includes(keyword);
  };
  box.addEventListener('input', sync);
  syncs.set(box, sync);
  sync();
  return box;
}

/** The keywords in the list. @param {Element} box */
export function keywordFieldValues(box) {
  return fieldRepeaterValues(box).map((value) => value.text ?? '');
}

/** Replaces the list and its ticks (Discard). @param {Element} box @param {ReadonlyArray<string>} values */
export function setKeywordFieldValues(box, values) {
  setFieldRepeaterValues(box, values.map((text) => ({ text })));
  syncs.get(box)?.();
}
