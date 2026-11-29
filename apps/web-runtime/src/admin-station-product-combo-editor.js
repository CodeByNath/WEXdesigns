import { fieldRepeaterValues, setFieldRepeaterValues } from './admin-station-field-repeater.js';
import { checkboxListValues, setCheckboxListValues } from './admin-station-checkbox-field.js';
import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { setAdminDrawerActionState } from './admin-station-drawer-footer.js';
import { keepFieldStatus, syncContentFieldStatus } from './admin-station-field-status.js';
import { formConfigurationAdapterFor, restoreFormConfiguration } from './admin-station-form-configuration.js';
import { productEditorsState, registerProductEditor } from './admin-station-product-editors.js';

/** The key of the fields a product without combos edits. */
const SINGLE = 'single';

/** A combo's fields carry its key in their names; the one product's fields keep the plain names.
 * @param {string} field @param {string} key */
export const comboFieldName = (field, key) => (key === SINGLE ? field : `${field}-combo-${key}`);

/** @typedef {string | string[] | Record<string, string>[]} FieldValue */

/** A field's value: the ticked choices, a list's items, a chooser's choice or the one text. @param {Element} field
 * @returns {FieldValue} */
const read = (field) => {
  if (field.classList.contains('wex-admin-checkbox-list')) return checkboxListValues(field);
  if (field.classList.contains('wex-admin-field-repeater')) return fieldRepeaterValues(field);
  return field.getAttribute('data-choice') ?? field.querySelector('textarea')?.value ?? '';
};

/** @param {Element} field @param {FieldValue} value */
const write = (field, value) => {
  if (field.classList.contains('wex-admin-checkbox-list')) { setCheckboxListValues(field, /** @type {string[]} */ (value)); return; }
  if (Array.isArray(value)) { setFieldRepeaterValues(field, /** @type {Record<string, string>[]} */ (value)); return; }
  if (field.hasAttribute('data-choice')) {
    /* The chooser draws itself when its item is chosen. */
    if (field.getAttribute('data-choice') !== value) /** @type {HTMLElement | null} */ (field.querySelector(`[data-choice="${value}"]`))?.click();
    return;
  }
  const input = field.querySelector('textarea');
  if (!input) return;
  input.value = value;
  if (input.parentElement) input.parentElement.dataset.value = value;
};

/**
 * A section editor for a combo section (the shared rule): every combo has its own fields, never shared, and the one
 * product its own when Overview's Type is unticked. The presentation's activity tabs, named by the Combo short names,
 * choose which fields show; a combo added in Overview starts empty. A section's `shared` fields, one for the whole
 * product as in its presentation, follow them and always show. Every required value of the fields in use keeps
 * Publish disabled while empty. Values are preview content: nothing is persisted.
 * @template {{ label: string }} Group
 * @param {HTMLElement} shell
 * @param {{ id: string, label: string, tabsLabel: string, scopeId: string, groups: ReadonlyArray<Group>, isCombo: boolean,
 *   product: object, fields: (source: any, name: (field: string) => string) => HTMLElement[], shared?: () => HTMLElement[] }} options
 */
export function createComboSectionEditor(shell, { id, label, tabsLabel, scopeId, groups, isCombo, product, fields, shared }) {
  const document = shell.ownerDocument;
  const section = document.createElement('section');
  section.className = 'wex-admin-product-editor';
  section.dataset.adminProductEditor = id;
  section.setAttribute('aria-label', label);
  section.dataset.formId = id;
  section.dataset.formScope = scopeId;

  /** @type {Map<string, HTMLElement[]>} */
  const sets = new Map();
  /** @type {Map<Element, FieldValue>} */
  const initial = new Map();
  const common = shared?.() ?? [];
  for (const [index, field] of common.entries()) {
    field.setAttribute('data-field-shared', index === 0 ? 'first' : '');
    initial.set(field, read(field));
  }
  /** Builds a combo's (or the product's) fields once, ahead of the shared ones. @param {string} key */
  const ensure = (key) => {
    if (sets.has(key)) return;
    const built = fields(key === SINGLE ? product : groups[Number(key)], (field) => comboFieldName(field, key));
    for (const field of built) field.hidden = true;
    const after = common[0];
    if (after?.parentNode === section) for (const field of built) section.insertBefore(field, after);
    else section.append(...built);
    sets.set(key, built);
    for (const field of built) initial.set(field, read(field));
  };
  groups.forEach((_, index) => ensure(String(index)));
  ensure(SINGLE);
  section.append(...common);

  /** @type {string[]} */
  let active = [SINGLE];
  let current = SINGLE;
  const mark = () => {
    syncContentFieldStatus(section);
    for (const input of section.querySelectorAll('textarea')) input.setAttribute('aria-invalid', String(input.required && input.value.trim() === ''));
  };
  const show = () => {
    for (const [key, set] of sets) for (const field of set) field.hidden = key !== current;
    mark();
  };

  const { tabs } = createComboTabs(document, {
    tabsClass: 'wex-admin-product-editor__combos',
    label: tabsLabel,
    panelClass: 'wex-admin-product-editor__combo-panel',
    groups,
    content: () => [],
    onChange: ({ tabs: nav, selected, combos, isCombo: type }) => {
      const combo = type && combos.length > 0;
      nav.hidden = !combo;
      active = combo ? combos.map((item) => item.key) : [SINGLE];
      active.forEach(ensure);
      current = combo ? selected : SINGLE;
      show();
    },
    isCombo,
  });
  section.prepend(tabs);

  const all = () => [...sets.values(), common].flat();
  registerProductEditor(section, {
    state: () => ({
      dirty: all().some((field) => JSON.stringify(read(field)) !== JSON.stringify(initial.get(field))),
      publishable: [...active.flatMap((key) => sets.get(key) ?? []), ...common].every((field) => [...field.querySelectorAll('textarea')].every((input) => !input.required || input.value.trim() !== '')),
    }),
    discard: () => {
      for (const field of all()) write(field, initial.get(field) ?? '');
      mark();
      /* Report the restored state, so the footer is right whatever order the editors discard in. */
      section.dispatchEvent(new Event('input', { bubbles: true }));
    },
    /* Publish: the published values become the starting values (Discard then returns to them). */
    publish: () => {
      for (const field of all()) initial.set(field, read(field));
    },
  });
  keepFieldStatus(section, scopeId);
  void restoreFormConfiguration(section, formConfigurationAdapterFor(shell));
  section.addEventListener('input', () => {
    mark();
    setAdminDrawerActionState(shell, productEditorsState(shell));
  });
  return section;
}
