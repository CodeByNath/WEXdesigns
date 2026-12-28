import { registeredElement, registeredElements, registeredProperties } from './admin-station-element-registration.js';
import { createTemplateBodyElement, createTemplateStandIn } from './admin-station-template-element-icons.js';
import { trackElementChange, trackPropertyChange } from './admin-station-template-history.js';
import { settingAttribute } from './admin-station-template-responsive.js';

/** Adding, removing and moving a template's elements, for the Layers tab and the canvas alike. Each is one step of
 * the template's change history. What is stored is `admin-station-template-configuration.js`. */
/** What is always part of another element, as a Dropdown's entry and panel (ADR 0055): never added, moved or removed on its own. */
const PARTS = new Set(registeredElements.flatMap(({ parts = [] }) => parts));

export const TEMPLATE_ELEMENTS = registeredElements.filter(({ type }) => !PARTS.has(type)).map(({ type, name }) => /** @type {const} */ ([type, name]));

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

/** @param {Element} field */
export const isTemplatePart = (field) => PARTS.has(templateElementType(field));

/** What may hold other elements, so has a plus: the Main wrapper, a Div, a Menu and a Dropdown's parts. Text, Image and Icon hold
 * nothing (Owner-directed). What each may hold is `mayHoldType`. @param {Element} field */
export function holdsTemplateElements(field) {
  return Boolean(registeredElement(templateElementType(field))?.children.length);
}

/** A Main wrapper: a section of the page. A template has one or more (ADR 0049). @param {Element} field */
export const isMainWrapper = (field) => Boolean(field.classList?.contains('wex-admin-template-canvas'));

/** The Main wrappers of a template, first to last. @param {Element | null | undefined} editor @returns {Element[]} */
export const templateWrappersIn = (editor) => (editor ? [...editor.children].filter(isMainWrapper) : []);

/** An empty Main wrapper. @param {Document} document @param {string} label the name of its template's kind */
export function createTemplateWrapper(document, label) {
  const wrapper = document.createElement('div');
  wrapper.className = 'wex-admin-template-canvas';
  wrapper.dataset.fieldName = createTemplateElementId();
  wrapper.dataset.fieldLabel = label;
  wrapper.setAttribute('aria-label', `${label} shell`);
  wrapper.append(createTemplateStandIn(document, 'root'));
  return wrapper;
}

/** The name the user gave a layer: a label only. What it is told apart by is its identity, which nobody sees. */
export const TEMPLATE_LABEL = 'data-template-label';

/** What a layer is called while it has no name of its own. Several may be called the same (Owner-directed). @param {Element} field */
export const templateLayerKind = (field) => (isMainWrapper(field) ? 'Main wrapper' : field.getAttribute('data-field-label') ?? 'Div');

/** What Layers, the picker and the canvas call it. @param {Element} field */
export const templateLayerName = (field) => field.getAttribute(TEMPLATE_LABEL) || templateLayerKind(field);

/** Gives a layer a name, as one step; an empty one, or what it is called anyway, takes the name away. @param {Element} field @param {string} name */
export function renameTemplateElement(field, name) {
  const label = name.trim();
  trackPropertyChange(field, TEMPLATE_LABEL, label && label !== templateLayerKind(field) ? label : null);
}

/** `field` and the ones beside it: the Main wrappers, or the elements of one parent. @param {Element} field */
export const templateSiblings = (field) => (isMainWrapper(field) ? templateWrappersIn(field.parentElement) : templateElementsIn(field.parentElement ?? field));

/** The last Main wrapper stays: a template always has one. So does a part of another element. @param {Element} field */
export const canLeaveTemplate = (field) => (isMainWrapper(field) ? templateWrappersIn(field.parentElement).length > 1 : !isTemplatePart(field));

/** The one rule for adding and moving, in Layers and on the canvas: whether `parent` may hold an element of a type, and one that does
 * not nest is in no other of its type. @param {Element} parent @param {string} type */
export function mayHoldType(parent, type) {
  if (parent.hasAttribute('data-admin-template-editor') || !registeredElement(templateElementType(parent))?.children.includes(type)) return false;
  return !isInside(parent, type);
}

/** Whether `type` does not nest and `parent` is one or is in one. @param {Element} parent @param {string} type */
function isInside(parent, type) {
  if (registeredElement(type)?.nests !== false) return false;
  for (let at = /** @type {Element | null} */ (parent); at && !at.hasAttribute('data-admin-template-editor'); at = at.parentElement) {
    if (templateElementType(at) === type) return true;
  }
  return false;
}

/** A copy that is only drawn, as the row of a Menu shown as Both: never an element, and never stored. */
export const TEMPLATE_COPY = 'data-template-copy';

/** The elements directly inside `parent`. @param {Element} parent */
export function templateElementsIn(parent) {
  return [...parent.children].filter((child) => child.hasAttribute('data-template-element') && !child.hasAttribute(TEMPLATE_COPY));
}

/** A new element with what it is registered to start with, and its parts. @param {Document} document @param {string} type @param {string} label
 * @param {Partial<Record<string, Record<string, string>>>} [settings] */
function createNewElement(document, type, label, settings = registeredElement(type)?.starts?.settings ?? {}) {
  const element = createTemplateBodyElement(document, type, label);
  element.dataset.fieldName = createTemplateElementId();
  for (const property of registeredProperties(type)) {
    for (const [scope, chosen] of Object.entries(settings)) {
      const code = chosen?.[property.id];
      if (code) element.setAttribute(settingAttribute(property, scope === 'all' ? 'desktop' : /** @type {'desktop'} */ (scope)), code);
    }
  }
  const { parts = [], starts } = registeredElement(type) ?? {};
  /** @param {string} each */
  const nameOf = (each) => registeredElement(each)?.name ?? each;
  for (const part of parts) element.append(createNewElement(document, part, nameOf(part)));
  for (const child of starts?.children ?? []) element.append(createNewElement(document, child.type, nameOf(child.type), child.settings));
  return element;
}

/** Adds an element last inside `parent`, which may hold it. @param {Element} parent @param {string} type @param {string} label */
export function addTemplateElement(parent, type, label) {
  const element = createNewElement(parent.ownerDocument, type, label);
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

/** `field` and all it holds. @param {Element} field @returns {Element[]} */
const withAll = (field) => [field, ...templateElementsIn(field).flatMap(withAll)];

/** @param {Element} parent @param {Element} field */
function mayHold(parent, field) {
  if (isMainWrapper(field)) return parent === field.parentElement;
  return mayHoldType(parent, templateElementType(field)) && !withAll(field).some((each) => isInside(parent, templateElementType(each)));
}

/** Where `field` can go when `at` is pointed at: there, beside the element whose part that is, or null. A Main wrapper goes where it is told.
 * @param {Element} field @param {{ parent: Element, before: Element | null } | null} at */
export function allowedPlace(field, at) {
  if (!at || isMainWrapper(field)) return at;
  const { parent, before } = at;
  if (mayHold(parent, field)) return at;
  if (!registeredElement(templateElementType(parent))?.parts || !parent.parentElement || parent === field) return null;
  const siblings = templateSiblings(parent);
  const beside = { parent: parent.parentElement, before: before && before === templateElementsIn(parent)[0] ? parent : siblings[siblings.indexOf(parent) + 1] ?? null };
  return mayHold(beside.parent, field) ? beside : null;
}

/** Moves `field` into `parent`, before `before` or last. False when it is there already, would
 * go inside itself or `parent` may hold nothing.
 * @param {Element} field @param {Element} parent @param {Element | null} before */
export function moveTemplateElement(field, parent, before) {
  const from = field.parentElement;
  // A Main wrapper moves among the Main wrappers only, and nothing else is ever beside one.
  if (!from || !mayHold(parent, field) || field === before || field.contains(parent)) return false;
  const siblings = templateSiblings(field);
  if (from === parent && (siblings[siblings.indexOf(field) + 1] ?? null) === before) return false;
  trackElementChange(from === parent ? [parent] : [from, parent], () => {
    parent.insertBefore(field, before);
    new Set([from, parent]).forEach(settleRows);
  });
  return true;
}

/** Two elements can change places unless one is inside the other. A Main wrapper changes with another one only.
 * @param {Element} a @param {Element} b */
export const canSwapTemplateElements = (a, b) => a !== b && !a.contains(b) && !b.contains(a) && isMainWrapper(a) === isMainWrapper(b)
  && Boolean(a.parentElement && b.parentElement) && (isMainWrapper(a) || (!isTemplatePart(a) && !isTemplatePart(b)
    && mayHold(/** @type {Element} */ (b.parentElement), a) && mayHold(/** @type {Element} */ (a.parentElement), b)));

/** Each takes the other's place, as one step. @param {Element} a @param {Element} b */
export function swapTemplateElements(a, b) {
  const [from, to] = [a.parentElement, b.parentElement];
  if (!from || !to || !canSwapTemplateElements(a, b)) return false;
  trackElementChange(from === to ? [from] : [from, to], () => {
    const place = a.ownerDocument.createComment('');
    from.replaceChild(place, a);
    to.replaceChild(a, b);
    from.replaceChild(b, place);
    new Set([from, to]).forEach(settleRows);
  });
  return true;
}

/** Beside `target`, in its place: before it, or after it when `field` comes from before it, so it always really moves.
 * @param {Element} field @param {Element} target */
export function placeBeside(field, target) {
  const parent = target.parentElement;
  if (!parent) return null;
  const siblings = templateSiblings(target);
  const from = siblings.indexOf(field);
  return { parent, before: from >= 0 && from < siblings.indexOf(target) ? siblings[siblings.indexOf(target) + 1] ?? null : target };
}

/** Whether `field` is there already. @param {Element} field @param {{ parent: Element, before: Element | null }} at */
export function isOwnPlace(field, { parent, before }) {
  if (field.parentElement !== parent) return false;
  const siblings = templateSiblings(field);
  return before === field || (siblings[siblings.indexOf(field) + 1] ?? null) === before;
}

/** Where `field` goes when it is moved to the place of `target`, which makes room: beside it, or into it when it is
 * empty or a Main wrapper. Null where it cannot go or is already. `field` may be new, so in no template yet.
 * @param {Element} field @param {Element} target @returns {{ parent: Element, before: Element | null } | null} */
export function templatePlaceOf(field, target) {
  const at = allowedPlace(field, placeAt(field, target));
  return at && !isOwnPlace(field, at) ? at : null;
}

/** @param {Element} field @param {Element} target @returns {{ parent: Element, before: Element | null } | null} */
function placeAt(field, target) {
  if (field.contains(target) || !target.parentElement) return null;
  if (isMainWrapper(field)) return isMainWrapper(target) ? placeBeside(field, target) : null;
  if (isMainWrapper(target) || (holdsTemplateElements(target) && !templateElementsIn(target).length)) {
    return isOwnPlace(field, { parent: target, before: null }) ? null : { parent: target, before: null };
  }
  return placeBeside(field, target);
}

/** Puts new elements in, in order, before `before` or last, as one step. @param {Element} parent @param {Element | null} before
 * @param {readonly Element[]} fields @returns {boolean} false, with nothing put in, when `parent` may not hold them all */
export function insertTemplateElements(parent, before, fields) {
  if (!fields.every((field) => isMainWrapper(field) || mayHold(parent, field))) return false;
  trackElementChange([parent], () => fields.forEach((field) => parent.insertBefore(field, before)));
  return true;
}

/** The same again right after it, each element with an identity of its own. @param {Element} field @returns {Element | null} */
export function duplicateTemplateElement(field) {
  const parent = field.parentElement;
  if (!parent || isTemplatePart(field)) return null;
  const copy = /** @type {Element} */ (field.cloneNode(true));
  for (const element of [copy, ...copy.querySelectorAll('[data-field-name]')]) {
    element.setAttribute('data-field-name', createTemplateElementId());
    for (const mark of ['data-form-builder-selected', 'data-field-row', 'data-field-row-reverse']) element.removeAttribute(mark);
  }
  const siblings = templateSiblings(field);
  insertTemplateElements(parent, siblings[siblings.indexOf(field) + 1] ?? null, [copy]);
  return copy;
}
