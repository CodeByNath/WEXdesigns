import { createTemplateBodyElement } from './admin-station-template-element-icons.js';
import { trackElementChange } from './admin-station-template-history.js';

/** Adding, removing and moving a template's elements, for the Layers tab and the canvas alike. Each is one step of
 * the template's change history. Local editor state only; no host records or persistence. */
export const TEMPLATE_ELEMENTS = /** @type {const} */ ([['div', 'Div'], ['text', 'Text'], ['image', 'Image'], ['icon', 'Icon']]);
let nextElement = 0;

/** The elements directly inside `parent`. @param {Element} parent */
export function templateElementsIn(parent) {
  return [...parent.children].filter((child) => child.hasAttribute('data-template-element'));
}

/** An element's own stand-in shows only while it holds nothing. @param {Element} parent */
function drawPlaceholder(parent) {
  parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.toggleAttribute('hidden', templateElementsIn(parent).length > 0);
}

/** @param {Element} parent @param {string} type @param {string} label */
export function addTemplateElement(parent, type, label) {
  const element = createTemplateBodyElement(parent.ownerDocument, type, label);
  element.dataset.fieldName = `header-element-${++nextElement}`;
  trackElementChange([parent], () => {
    parent.append(element);
    drawPlaceholder(parent);
  });
  return element;
}

/** @param {Element} field */
export function removeTemplateElement(field) {
  const parent = field.parentElement;
  if (!parent) return;
  trackElementChange([parent], () => {
    field.remove();
    drawPlaceholder(parent);
  });
}

/** A shared row needs its two fields side by side: one left alone is a row of its own again. @param {Element} parent */
function settleRows(parent) {
  const fields = templateElementsIn(parent);
  fields.forEach((field, index) => {
    const role = field.getAttribute('data-field-row');
    const partner = role === 'first' ? fields[index + 1] : fields[index - 1];
    if (!role || partner?.getAttribute('data-field-row') === (role === 'first' ? 'second' : 'first')) return;
    field.removeAttribute('data-field-row');
    field.removeAttribute('data-field-row-reverse');
  });
}

/** Moves `field` into `parent`, before `before` or last. False when it is there already or would go inside itself.
 * @param {Element} field @param {Element} parent @param {Element | null} before */
export function moveTemplateElement(field, parent, before) {
  const from = field.parentElement;
  if (!from || field === before || field.contains(parent)) return false;
  const siblings = templateElementsIn(from);
  if (from === parent && (siblings[siblings.indexOf(field) + 1] ?? null) === before) return false;
  trackElementChange(from === parent ? [parent] : [from, parent], () => {
    parent.insertBefore(field, before);
    for (const holder of new Set([from, parent])) {
      settleRows(holder);
      drawPlaceholder(holder);
    }
  });
  return true;
}
