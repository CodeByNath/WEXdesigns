import { ADMIN_FIELD_HISTORY_EVENT, endChangeGroup, fieldChangeCount, undoFieldChange } from './admin-station-field-history.js';

/**
 * The template editor's change history (Owner-directed, 24 December 2026): one list, in the order things happened, of
 * every change in a template. The shared field history (`admin-station-field-history.js`, used unchanged) keeps the
 * layout steps of one parent's fields; here each of those steps takes its place beside the elements added and removed,
 * at any depth, so a step back always undoes the latest change. Nothing is persisted.
 * @typedef {{ parent: Element, nodes: ChildNode[] | null, placeholder: boolean }} TemplateStep `nodes` is what the
 *   parent held before an element was added or removed; null is a layout step, kept by the shared history.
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
  if (count > (counts.get(parent) ?? 0)) steps.push({ parent, nodes: null, placeholder: false });
  counts.set(parent, count);
}

/** Runs a change that adds an element to `parent` or removes one from it, as one step.
 * @param {Element} parent @param {() => void} change */
export function trackElementChange(parent, change) {
  const editor = parent.closest('[data-admin-template-editor]');
  if (!editor) { change(); return; }
  endChangeGroup(parent);
  const step = { parent, nodes: [...parent.childNodes], placeholder: parent.querySelector(PLACEHOLDER)?.hasAttribute('hidden') === true };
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
  const { parent, nodes, placeholder } = step;
  if (nodes) {
    parent.replaceChildren(...nodes);
    parent.querySelector(PLACEHOLDER)?.toggleAttribute('hidden', placeholder);
  } else {
    counts.set(parent, fieldChangeCount(parent) - 1);
    undoFieldChange(parent);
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
