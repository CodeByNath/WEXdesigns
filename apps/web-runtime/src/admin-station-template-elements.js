import { createTemplateBodyElement } from './admin-station-template-element-icons.js';
import { trackElementChange } from './admin-station-template-history.js';

/** Adding, removing and moving a template's elements, for the Layers tab and the canvas alike. Each is one step of
 * the template's change history. Local editor state only; no host records or persistence. */
export const TEMPLATE_ELEMENTS = /** @type {const} */ ([['div', 'Div'], ['text', 'Text'], ['image', 'Image'], ['icon', 'Icon']]);
let nextElement = 0;

/** What may hold other elements: the Main wrapper and a Div. Text, Image and Icon hold nothing (Owner-directed). The one
 * rule for adding and moving, in Layers and on the canvas. @param {Element} field */
export function holdsTemplateElements(field) {
  const type = field.getAttribute('data-template-element');
  return type === null || type === 'div';
}

/** The elements directly inside `parent`. @param {Element} parent */
export function templateElementsIn(parent) {
  return [...parent.children].filter((child) => child.hasAttribute('data-template-element'));
}

/** An element's own stand-in shows only while it holds nothing. @param {Element} parent */
function drawPlaceholder(parent) {
  parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.toggleAttribute('hidden', templateElementsIn(parent).length > 0);
}

/** Where an element added from `target` goes: last inside it, or right after it when it may hold nothing (Owner-directed).
 * @param {Element} target @returns {{ parent: Element, before: Element | null }} */
export function newElementPlace(target) {
  const parent = target.parentElement;
  if (holdsTemplateElements(target) || !parent) return { parent: target, before: null };
  const siblings = templateElementsIn(parent);
  return { parent, before: siblings[siblings.indexOf(target) + 1] ?? null };
}

/** @param {Element} target @param {string} type @param {string} label */
export function addTemplateElement(target, type, label) {
  const { parent, before } = newElementPlace(target);
  const element = createTemplateBodyElement(target.ownerDocument, type, label);
  element.dataset.fieldName = `header-element-${++nextElement}`;
  trackElementChange([parent], () => {
    parent.insertBefore(element, before);
    settleRows(parent);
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
    for (const holder of new Set([from, parent])) {
      settleRows(holder);
      drawPlaceholder(holder);
    }
  });
  return true;
}
