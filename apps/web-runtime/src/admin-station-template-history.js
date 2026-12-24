import { ADMIN_FIELD_HISTORY_EVENT, endChangeGroup, fieldChangeCount, undoFieldChange } from './admin-station-field-history.js';

/**
 * The template editor's change history (Owner-directed, 24 December 2026): one list, in the order things happened, of
 * every change in a template. The shared field history (`admin-station-field-history.js`, used unchanged) keeps the
 * layout steps of one parent's fields; here each of those steps takes its place beside the elements added, removed and
 * moved, at any depth, so a step back always undoes the latest change. Nothing is persisted.
 * @typedef {{ parent: Element, nodes: ChildNode[], placeholder: boolean, rows: Array<[Element, string | null, boolean]> }} Held
 *   What a parent held before an element was added, removed or moved, and those elements' shared rows.
 * @typedef {{ parent: Element, held: Held[] | null }} TemplateStep `held` null is a layout step, kept by the shared history.
 */
const PLACEHOLDER = ':scope > .wex-admin-template-body-element__placeholder';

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
    parent, nodes, placeholder: parent.querySelector(PLACEHOLDER)?.hasAttribute('hidden') === true,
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

/** Goes back one step; returns false when there is none. @param {Element} editor */
export function undoTemplateChange(editor) {
  const { steps, counts } = historyOf(editor);
  const step = steps.pop();
  if (!step) return false;
  if (step.held) {
    for (const { parent, nodes, placeholder, rows } of step.held) {
      parent.replaceChildren(...nodes);
      parent.querySelector(PLACEHOLDER)?.toggleAttribute('hidden', placeholder);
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

/** Goes back to the start (Discard), the latest change first. @param {Element} editor */
export function undoAllTemplateChanges(editor) {
  while (undoTemplateChange(editor));
}

/** @param {Element} editor */
export function templateChangeCount(editor) {
  return historyOf(editor).steps.length;
}
