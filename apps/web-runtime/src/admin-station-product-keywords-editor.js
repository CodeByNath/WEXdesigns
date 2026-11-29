import { createKeywordField, keywordFieldValues, setKeywordFieldValues } from './admin-station-keyword-field.js';
import { setAdminDrawerActionState } from './admin-station-drawer-footer.js';
import { keepFieldStatus, syncContentFieldStatus } from './admin-station-field-status.js';
import { formConfigurationAdapterFor, restoreFormConfiguration } from './admin-station-form-configuration.js';
import { productEditorsState, registerProductEditor } from './admin-station-product-editors.js';
import { productKeywordsFixture } from './admin-station-product-keywords.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/* The presentation's three values in its order: field, label and source key. */
const keywordGroups = /** @type {const} */ ([
  ['keywords-activity-types', 'Activity Type', 'activityTypes'],
  ['keywords-audience-levels', 'Audience Level', 'audienceLevels'],
  ['keywords-experience-groups', 'Experience Group', 'experienceGroups'],
]);

/**
 * The Keywords editor (Owner-directed, 30 November 2026): the presentation's three keyword lists, each chosen by
 * Browse or select or added new. Keywords has no combo tabs, as its presentation has none. A list may be empty; a
 * keyword in a list may not. Values are preview content: nothing is persisted, and the choices offered are the
 * preview vocabulary (a host supplies the real one).
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-keywords.js').ProductKeywords} [product]
 * @param {string} [scopeId]
 */
export function createProductKeywordsEditor(shell, product = productKeywordsFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = document.createElement('section');
  section.className = 'wex-admin-product-editor';
  section.dataset.adminProductEditor = 'product-keywords';
  section.setAttribute('aria-label', 'Keywords editor');
  section.dataset.formId = 'product-keywords';
  section.dataset.formScope = scopeId;

  const fields = keywordGroups.map(([name, label, key]) => createKeywordField(document, {
    name, label, vocabulary: productKeywordsFixture[key], values: product[key],
  }));
  section.append(...fields);

  const values = () => fields.map(keywordFieldValues);
  let initial = values();
  const mark = () => {
    syncContentFieldStatus(section);
    for (const input of section.querySelectorAll('textarea')) input.setAttribute('aria-invalid', String(input.value.trim() === ''));
  };
  registerProductEditor(section, {
    state: () => {
      const current = values();
      return {
        dirty: JSON.stringify(current) !== JSON.stringify(initial),
        publishable: current.every((list) => list.every((text) => text.trim() !== '')),
      };
    },
    discard: () => {
      fields.forEach((field, index) => setKeywordFieldValues(field, initial[index] ?? []));
      mark();
      /* Report the restored state, so the footer is right whatever order the editors discard in. */
      section.dispatchEvent(new Event('input', { bubbles: true }));
    },
    /* Publish: the published values become the starting values (Discard then returns to them). */
    publish: () => {
      initial = values();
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
