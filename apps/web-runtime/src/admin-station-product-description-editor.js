import { createOutlinedField } from './admin-station-outlined-field.js';
import { createFieldRepeater, fieldRepeaterValues, setFieldRepeaterValues } from './admin-station-field-repeater.js';
import { createComboTabs } from './admin-station-product-combo-tabs.js';
import { setAdminDrawerActionState } from './admin-station-drawer-footer.js';
import { keepFieldStatus, syncContentFieldStatus } from './admin-station-field-status.js';
import { formConfigurationAdapterFor, restoreFormConfiguration } from './admin-station-form-configuration.js';
import { productEditorsState, registerProductEditor } from './admin-station-product-editors.js';
import { productDescriptionFixture } from './admin-station-product-description.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/** The key of the content a product without combos edits. */
const SINGLE = 'single';

/** @typedef {{ description: string, highlights: string[] }} Content */
/** @typedef {{ description: HTMLElement, highlights: HTMLElement }} FieldSet */

/** A combo's fields carry its key in their names; the one product's fields keep the plain names.
 * @param {string} field @param {string} key */
export const descriptionFieldName = (field, key) => (key === SINGLE ? field : `${field}-combo-${key}`);

/** @param {FieldSet} set @returns {Content} */
const valuesOf = (set) => ({
  description: set.description.querySelector('textarea')?.value ?? '',
  highlights: fieldRepeaterValues(set.highlights).map((value) => value.text ?? ''),
});

/**
 * The Description editor (Owner-directed, 29 November 2026), the presentation's two values: Product description and
 * the Quick Highlights list. Each combo has its own two fields (Owner correction, 30 November 2026), so the Form
 * Editor can switch one combo's field off or lay it out alone. The presentation's activity tabs, named by Overview's
 * Combo short names, choose which combo's fields show; while Overview's Type is unticked the one product's own two
 * fields show instead. Every Product description and Highlight in use is required. Values are preview content:
 * nothing is persisted.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-description.js').ProductDescription} [product]
 * @param {string} [scopeId]
 */
export function createProductDescriptionEditor(shell, product = productDescriptionFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = document.createElement('section');
  section.className = 'wex-admin-product-editor';
  section.dataset.adminProductEditor = 'description';
  section.setAttribute('aria-label', 'Description editor');
  section.dataset.formId = 'description';
  section.dataset.formScope = scopeId;

  const groups = product.groups ?? [];
  /** @type {Map<string, FieldSet>} */
  const sets = new Map();
  /** @type {Map<string, Content>} */
  const initial = new Map();

  /** Builds a combo's (or the product's) two fields once; a combo added in Overview starts empty. @param {string} key */
  const ensure = (key) => {
    if (sets.has(key)) return;
    const source = key === SINGLE ? product : groups[Number(key)];
    const description = createOutlinedField(document, { name: descriptionFieldName('product-description', key), label: 'Product description', value: source?.description ?? '', required: true });
    const highlights = createFieldRepeater(document, {
      name: descriptionFieldName('quick-highlights', key),
      label: 'Quick Highlights',
      itemLabel: 'highlight',
      addText: 'Highlight',
      parts: [{ key: 'text', label: 'Highlight', required: true }],
      values: (source?.highlights ?? []).map((text) => ({ text })),
    });
    description.hidden = true;
    highlights.hidden = true;
    section.append(description, highlights);
    sets.set(key, { description, highlights });
    initial.set(key, { description: source?.description ?? '', highlights: [...(source?.highlights ?? [])] });
  };
  groups.forEach((_, index) => ensure(String(index)));
  ensure(SINGLE);

  /** The keys whose content the product uses now: every combo, or the one product set. @type {string[]} */
  let active = [SINGLE];
  let current = SINGLE;

  const mark = () => {
    syncContentFieldStatus(section);
    for (const input of section.querySelectorAll('textarea')) input.setAttribute('aria-invalid', String(input.required && input.value.trim() === ''));
  };
  /** Shows one set of fields; the others wait, hidden. */
  const show = () => {
    for (const [key, set] of sets) {
      set.description.hidden = key !== current;
      set.highlights.hidden = key !== current;
    }
    mark();
  };

  const { tabs } = createComboTabs(document, {
    tabsClass: 'wex-admin-product-editor__combos',
    label: 'Combo description editor groups',
    panelClass: 'wex-admin-product-description__group',
    groups,
    content: () => [],
    onChange: ({ tabs: nav, selected, combos, isCombo }) => {
      const combo = isCombo && combos.length > 0;
      nav.hidden = !combo;
      active = combo ? combos.map((item) => item.key) : [SINGLE];
      active.forEach(ensure);
      current = combo ? selected : SINGLE;
      show();
    },
    isCombo: product.isCombo === true,
  });
  section.prepend(tabs);

  registerProductEditor(section, {
    state: () => ({
      dirty: [...sets].some(([key, set]) => JSON.stringify(valuesOf(set)) !== JSON.stringify(initial.get(key))),
      publishable: active.every((key) => {
        const set = sets.get(key);
        if (!set) return true;
        const content = valuesOf(set);
        return content.description.trim() !== '' && content.highlights.every((text) => text.trim() !== '');
      }),
    }),
    discard: () => {
      for (const [key, set] of sets) {
        const content = initial.get(key);
        const input = set.description.querySelector('textarea');
        if (!content || !input) continue;
        input.value = content.description;
        if (input.parentElement) input.parentElement.dataset.value = content.description;
        setFieldRepeaterValues(set.highlights, content.highlights.map((text) => ({ text })));
      }
      mark();
      /* Report the restored state, so the footer is right whatever order the editors discard in. */
      section.dispatchEvent(new Event('input', { bubbles: true }));
    },
    /* Publish: the published values become the starting values (Discard then returns to them). */
    publish: () => {
      for (const [key, set] of sets) initial.set(key, valuesOf(set));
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
