import { ADMIN_FIELD_HISTORY_EVENT, endChangeGroup, fieldChangeCount, undoFieldChange } from './admin-station-field-history.js';

/**
 * The template editor's change history (Owner-directed, 24 December 2026): one list, in the order things happened, of
 * every change in a template. The shared field history (`admin-station-field-history.js`, used unchanged) keeps the
 * layout steps of one parent's fields; here each of those steps takes its place beside the elements added, removed and
 * moved, at any depth, so a step back always undoes the latest change. Nothing is persisted.
 * @typedef {{ parent: Element, nodes: ChildNode[], rows: Array<[Element, string | null, boolean]> }} Held
 *   What a parent held before an element was added, removed or moved, and those elements' shared rows.
 * @typedef {{ parent: Element, held: Held[] | null, property?: { attribute: string, value: string | null, typing?: boolean } }} TemplateStep
 *   `property` is one of `parent`'s own properties, or its words, and its value before; `typing` while more may join it; without it, `held` null is a layout step, kept by the
 *   shared history.
 */
/** @type {WeakMap<Element, { steps: TemplateStep[], counts: Map<Element, number> }>} */
const histories = new WeakMap();

/** @param {Element} editor */
function historyOf(editor) {
  let history = histories.get(editor);
  if (!history) {
    history = { steps: [], counts: new Map() };
    histories.set(editor, history);
  }
  return history;
}

/** Takes in what the shared history reported for `parent`: a new step there is a new step here (a drag stays one).
 * @param {Element} editor @param {Element} parent */
export function noteLayoutChange(editor, parent) {
  const { steps, counts } = historyOf(editor);
  const count = fieldChangeCount(parent);
  if (count > (counts.get(parent) ?? 0)) steps.push({ parent, held: null });
  counts.set(parent, count);
}

/** @param {Element} parent @returns {Held} */
function hold(parent) {
  const nodes = [...parent.childNodes];
  const elements = /** @type {Element[]} */ (nodes.filter((node) => 'getAttribute' in node));
  return {
    parent, nodes,
    rows: elements.map((element) => [element, element.getAttribute('data-field-row'), element.hasAttribute('data-field-row-reverse')]),
  };
}

/** Runs a change that adds, removes or moves an element, as one step. `parents` are all it touches: two for a move from
 * one to the other. @param {Element[]} parents @param {() => void} change */
export function trackElementChange(parents, change) {
  const parent = parents[0];
  const editor = parent?.closest('[data-admin-template-editor]');
  if (!parent || !editor) { change(); return; }
  parents.forEach(endChangeGroup);
  const step = { parent, held: parents.map(hold) };
  change();
  const { steps } = historyOf(editor);
  steps.push(step);
  editor.dispatchEvent(new CustomEvent(ADMIN_FIELD_HISTORY_EVENT, { bubbles: true, detail: { steps: steps.length, restored: false } }));
}

/** Typed words: all that is typed until `endTyping`, or until something else is changed, is one step.
 * @param {Element} field @param {string} attribute @param {string | null} value */
export const trackTyping = (field, attribute, value) => trackPropertyChange(field, attribute, value, true);

/** @param {Element} field */
export function endTyping(field) {
  const editor = field.closest('[data-admin-template-editor]');
  const property = editor && historyOf(editor).steps.at(-1)?.property;
  if (property) property.typing = false;
}

/** Sets one property of an element, or none for its default, as one step. The value it already has is no step.
 * @param {Element} field @param {string} attribute @param {string | null} value @param {boolean} [typing] */
export function trackPropertyChange(field, attribute, value, typing = false) {
  const before = field.getAttribute(attribute);
  if (before === value) return;
  setProperty(field, attribute, value);
  const editor = field.closest('[data-admin-template-editor]');
  if (!editor) return;
  const { steps } = historyOf(editor);
  const last = steps.at(-1);
  const joins = typing && last?.parent === field && last.property?.typing && last.property.attribute === attribute;
  if (!joins) steps.push({ parent: field, held: null, property: { attribute, value: before, typing } });
  editor.dispatchEvent(new CustomEvent(ADMIN_FIELD_HISTORY_EVENT, { bubbles: true, detail: { steps: steps.length, restored: false } }));
}

/** @param {Element} field @param {string} attribute @param {string | null} value */
function setProperty(field, attribute, value) {
  if (value === null) field.removeAttribute(attribute);
  else field.setAttribute(attribute, value);
}

/** Goes back one step; returns false when there is none. @param {Element} editor */
export function undoTemplateChange(editor) {
  const { steps, counts } = historyOf(editor);
  const step = steps.pop();
  if (!step) return false;
  if (step.property) {
    setProperty(step.parent, step.property.attribute, step.property.value);
  } else if (step.held) {
    for (const { parent, nodes, rows } of step.held) {
      parent.replaceChildren(...nodes);
      for (const [element, row, reverse] of rows) {
        if (row === null) element.removeAttribute('data-field-row');
        else element.setAttribute('data-field-row', row);
        element.toggleAttribute('data-field-row-reverse', reverse);
      }
    }
  } else {
    counts.set(step.parent, fieldChangeCount(step.parent) - 1);
    undoFieldChange(step.parent);
  }
  return true;
}

/** The property the next step back puts back, or null when it is no property. @param {Element} editor */
export function latestPropertyChange(editor) {
  return historyOf(editor).steps.at(-1)?.property?.attribute ?? null;
}

/** Goes back to the start (Discard), the latest change first. @param {Element} editor */
export function undoAllTemplateChanges(editor) {
  while (undoTemplateChange(editor));
}

/** @param {Element} editor */
export function templateChangeCount(editor) {
  return historyOf(editor).steps.length;
}
