import { registeredElement, registeredElements } from './admin-station-element-registration.js';
import { createTemplateBodyElement } from './admin-station-template-element-icons.js';
import { trackElementChange } from './admin-station-template-history.js';

/** Adding, removing and moving a template's elements, for the Layers tab and the canvas alike. Each is one step of
 * the template's change history. What is stored is `admin-station-template-configuration.js`. */
export const TEMPLATE_ELEMENTS = registeredElements.map(({ type, name }) => /** @type {const} */ ([type, name]));

/** 32 symbols, so each random byte gives one without favouring any. */
const ID_SYMBOLS = 'abcdefghijklmnopqrstuvwxyz234567';

/** A new element's permanent identity (ADR 0047): random, so it is never used twice, on any page or in any template. It is the
 * element's `data-field-name`, and stays with it when it is moved, saved and opened again. */
export const createTemplateElementId = () =>
  `el-${[...globalThis.crypto.getRandomValues(new Uint8Array(16))].map((byte) => ID_SYMBOLS[byte % 32]).join('')}`;

/** @param {Element} field */
export const templateElementId = (field) => field.getAttribute('data-field-name') ?? '';

/** The registered element `field` is; the Main wrapper is a div. @param {Element} field */
export const templateElementType = (field) => field.getAttribute('data-template-element') ?? 'div';

/** What may hold other elements: the Main wrapper and a Div. Text, Image and Icon hold nothing (Owner-directed). The one
 * rule for adding and moving, in Layers and on the canvas. @param {Element} field */
export function holdsTemplateElements(field) {
  return Boolean(registeredElement(templateElementType(field))?.children.length);
}

/** The elements directly inside `parent`. @param {Element} parent */
export function templateElementsIn(parent) {
  return [...parent.children].filter((child) => child.hasAttribute('data-template-element'));
}

/** Adds an element last inside `parent`, which holds elements. @param {Element} parent @param {string} type @param {string} label */
export function addTemplateElement(parent, type, label) {
  const element = createTemplateBodyElement(parent.ownerDocument, type, label);
  element.dataset.fieldName = createTemplateElementId();
  trackElementChange([parent], () => {
    parent.append(element);
  });
  return element;
}

/** @param {Element} field */
export function removeTemplateElement(field) {
  const parent = field.parentElement;
  if (!parent) return;
  trackElementChange([parent], () => {
    field.remove();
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

/** Moves `field` into `parent`, before `before` or last. False when it is there already, would
 * go inside itself or `parent` may hold nothing.
 * @param {Element} field @param {Element} parent @param {Element | null} before */
export function moveTemplateElement(field, parent, before) {
  const from = field.parentElement;
  if (!from || !holdsTemplateElements(parent) || field === before || field.contains(parent)) return false;
  const siblings = templateElementsIn(from);
  if (from === parent && (siblings[siblings.indexOf(field) + 1] ?? null) === before) return false;
  trackElementChange(from === parent ? [parent] : [from, parent], () => {
    parent.insertBefore(field, before);
    new Set([from, parent]).forEach(settleRows);
  });
  return true;
}
