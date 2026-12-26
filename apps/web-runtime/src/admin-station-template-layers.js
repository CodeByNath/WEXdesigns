import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { dragTemplateLayers } from './admin-station-template-layer-drag.js';
import { createTemplateElementMenu } from './admin-station-template-element-menu.js';
import { canLeaveTemplate, canSwapTemplateElements, holdsTemplateElements, isMainWrapper, removeTemplateElement, templateElementsIn, templateLayerName, templatePlaceOf, templateWrappersIn } from './admin-station-template-elements.js';

/** Local Header editor state only; no host records or persistence. */
const expanded = new WeakMap();

/**
 * Choosing a place by a click (ADR 0049): while it lasts the layers are held still and only answer with where the thing goes.
 * @typedef {{ action: 'move' | 'swap' | 'add', field: Element, pick: (target: Element) => void }} LayerPlacing
 * @typedef {{ placing: LayerPlacing | null, start: (field: Element, action: 'move' | 'swap') => void, duplicate: (field: Element) => void,
 *   move: (field: Element, at: { parent: Element, before: Element | null }) => void,
 *   renameForm: (field: Element) => { element: HTMLElement, focus: () => void },
 *   saveForm: (field: Element) => { element: HTMLElement, focus: () => void } }} LayerWork
 */

/** Whether a click on `target` can answer. @param {LayerPlacing['action']} action @param {Element} field @param {Element} target */
export const answersPlacing = (action, field, target) =>
  (action === 'swap' ? canSwapTemplateElements(field, target) : field !== target && templatePlaceOf(field, target) !== null);

/** The actual Header hierarchy. @param {Document} document @param {Element} selected
 * @param {(field: Element) => void} onSelect @param {() => void} onEdit shows the selected layer's settings @param {LayerWork} work */
export function createTemplateLayers(document, selected, onSelect, onEdit, work) {
  const { placing } = work;
  const editor = selected.closest('[data-admin-template-editor]');
  const wrappers = templateWrappersIn(editor);
  const every = wrappers.flatMap((wrapper) => [wrapper, ...wrapper.querySelectorAll('[data-template-element]')]);
  // Reveal the selected layer whenever its controls are loaded.
  for (let ancestor = selected.parentElement; ancestor && ancestor !== editor; ancestor = ancestor.parentElement) expanded.set(ancestor, true);
  const tree = document.createElement('ul');
  tree.className = 'wex-admin-template-layer-tree';
  tree.setAttribute('role', 'tree');
  tree.setAttribute('aria-label', 'Layers');
  if (placing) tree.dataset.templatePlacing = placing.action;
  /** @type {Map<Element, import('./admin-station-template-layer-drag.js').LayerRow>} */
  const rows = new Map();
  const redraw = () => tree.replaceWith(createTemplateLayers(document, selected, onSelect, onEdit, work));

  /** @param {Element} field @param {number} level */
  const build = (field, level) => {
    const isRoot = isMainWrapper(field);
    const label = templateLayerName(field);
    const item = document.createElement('li');
    item.setAttribute('role', 'none');
    const row = document.createElement('div');
    row.tabIndex = field === selected ? 0 : -1;
    row.className = 'wex-admin-template-layer';
    row.dataset.layerId = field.getAttribute('data-field-name') ?? '';
    // The Main wrapper keeps its plus beside its three dots menu, which every layer has.
    if (isRoot) row.dataset.layerRoot = '';
    row.setAttribute('role', 'treeitem');
    row.setAttribute('aria-label', label);
    row.setAttribute('aria-selected', String(field === selected));
    row.setAttribute('aria-level', String(level));
    const disclosure = document.createElement('button');
    disclosure.type = 'button';
    disclosure.tabIndex = -1;
    disclosure.className = 'wex-admin-template-layer__disclosure';
    const children = document.createElement('ul');
    children.setAttribute('role', 'group');
    const setOpen = (/** @type {boolean} */ open) => {
      expanded.set(field, open);
      row.setAttribute('aria-expanded', String(open));
      disclosure.setAttribute('aria-expanded', String(open));
      disclosure.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} ${label}`);
      disclosure.replaceChildren(createSystemIcon(document, open ? 'chevron-down' : 'chevron-right'));
      children.hidden = !open;
    };
    setOpen(expanded.get(field) !== false);
    item.style.setProperty('--wex-admin-template-level', String(level - 1));
    rows.set(row, { field, item, open: () => setOpen(true) });
    const leading = document.createElement('span');
    leading.className = 'wex-admin-template-layer__indents';
    for (let depth = 1; depth < level; depth++) leading.append(document.createElement('span'));
    if (level > 1) row.append(leading);
    const name = document.createElement('span');
    name.className = 'wex-admin-template-layer__name';
    name.textContent = label;
    name.title = label;
    row.append(disclosure, createTemplateElementIcon(document, isRoot ? 'root' : field.getAttribute('data-template-element') ?? 'div'), name);
    // An icon only plus on every layer that holds elements (the Main wrapper and a Div; Owner-directed) opens the element
    // dropdown under that layer; Delete is in the three dots menu, and the only Main wrapper cannot be deleted (Owner-directed).
    /** @type {HTMLButtonElement | null} */
    let add = null;
    if (holdsTemplateElements(field)) {
      add = document.createElement('button');
      add.type = 'button';
      add.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';
      add.setAttribute('aria-label', `Add New to ${label}`);
      add.setAttribute('aria-haspopup', 'menu');
      add.setAttribute('aria-expanded', 'false');
      add.append(createSystemIcon(document, 'plus'));
      add.addEventListener('click', (event) => event.stopPropagation());
      row.append(add);
    }
    /** @type {HTMLButtonElement | null} */
    let remove = null;
    if (canLeaveTemplate(field)) {
      remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';
      remove.setAttribute('aria-label', `Delete ${label}`);
      remove.append(createSystemIcon(document, 'trash'));
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        const next = isRoot ? wrappers.find((wrapper) => wrapper !== field) : field.parentElement;
        const removingSelected = field === selected || field.contains(selected);
        removeTemplateElement(field);
        if (removingSelected && next) onSelect(next);
        else redraw();
      });
      if (!isRoot) row.append(remove);
    }
    const others = every.filter((other) => other !== field);
    /** @type {LayerAction[]} */
    const actions = [
      ...(add ? [{ text: 'Add New', run: () => add?.click(), folded: isRoot }] : []),
      // With one Main wrapper there is no other place for it (Owner-directed).
      { text: 'Move', run: () => work.start(field, 'move'), disabled: !others.some((other) => answersPlacing('move', field, other)) },
      { text: 'Swap', run: () => work.start(field, 'swap'), disabled: !others.some((other) => answersPlacing('swap', field, other)) },
      { text: 'Rename', form: () => work.renameForm(field) },
      { text: 'Duplicate', run: () => work.duplicate(field) },
      ...(add ? [{ text: 'Save as Template', form: () => work.saveForm(field) }] : []),
      ...(remove ? [{ text: 'Delete', run: () => remove?.click() }] : []),
    ];
    row.append(layerActions(document, label, actions));
    // The selected layer ends with a pencil, after its plus or three dots, that shows its settings (Owner-directed).
    if (field === selected && !placing) {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular wex-admin-template-layer__edit';
      edit.setAttribute('aria-label', `Edit ${label}`);
      edit.append(createSystemIcon(document, 'pencil-square'));
      edit.addEventListener('click', (event) => { event.stopPropagation(); onEdit(); });
      row.append(edit);
    }
    if (placing) holdStill(row, field, placing);
    const openLayer = () => { setOpen(true); onSelect(field); };
    disclosure.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(row.getAttribute('aria-expanded') !== 'true');
      row.focus();
    });
    // A click on the row opens or closes its tree and selects the layer (Owner-directed, 10 December 2026).
    row.addEventListener('click', () => { if (placing) return; setOpen(row.getAttribute('aria-expanded') !== 'true'); onSelect(field); });
    row.addEventListener('keydown', (event) => {
      if (event.target !== row) return;
      const rows = [...tree.querySelectorAll('[role="treeitem"]')].filter((node) => !node.closest('[hidden]'));
      const index = rows.indexOf(row);
      if (placing && !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); setOpen(false); }
      else if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLayer(); }
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = rows[index + (event.key === 'ArrowDown' ? 1 : -1)];
        if (next instanceof HTMLElement) next.focus();
      }
    });
    const fields = templateElementsIn(field);
    fields.forEach((child) => children.append(build(child, level + 1)));
    // The row and its dropdown share one host, so a nested layer's menu never answers its parent's keys.
    const head = document.createElement('div');
    head.className = 'wex-admin-template-layer-item';
    // The layer moves to the top of the Editor's scrolling area and its dropdown opens below it, so the tabs above
    // and the footer below never cover it (Owner-directed, 10 December 2026). The new element is the selected one.
    head.append(row);
    if (add) head.append(createTemplateElementMenu(document, () => field, add, head, { opened: () => revealAtTop(head), added: onSelect }));
    item.append(head, children);
    return item;
  };
  tree.append(...wrappers.map((wrapper) => build(wrapper, 1)));
  if (!placing) dragTemplateLayers(tree, rows, work.move);
  // Once it is in the Editor, each row is fitted to the room it has.
  document.defaultView?.requestAnimationFrame(() => fitLayerRows(tree));
  return tree;
}

/** While a place is chosen a row is only that: its buttons rest, and a click on it, or Enter, is the answer.
 * @param {HTMLElement} row @param {Element} field @param {LayerPlacing} placing */
function holdStill(row, field, placing) {
  for (const button of row.querySelectorAll('button')) button.inert = true;
  row.dataset.layerPlace = field === placing.field ? 'source' : answersPlacing(placing.action, placing.field, field) ? 'open' : 'closed';
  if (row.dataset.layerPlace !== 'open') { row.setAttribute('aria-disabled', 'true'); return; }
  row.addEventListener('click', () => placing.pick(field));
  row.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    placing.pick(field);
  });
}

/**
 * Each layer row on its own (Owner-directed, 10 December 2026): it shows its name, plus and trash can while they fit
 * on its line, and only a row that does not fit becomes compact (chevron and icon, the actions in its three dots
 * menu). Nothing in a row overlaps or wraps. Run whenever the Editor's width or its layers change.
 * @param {ParentNode} scope
 */
export function fitLayerRows(scope) {
  for (const row of scope.querySelectorAll('.wex-admin-template-layer')) {
    row.removeAttribute('data-layer-compact');
    const room = row.getBoundingClientRect().width;
    // Its full content at its natural width (nothing squeezed), against the room it has.
    row.setAttribute('data-layer-measure', '');
    const full = row.getBoundingClientRect().width;
    row.removeAttribute('data-layer-measure');
    if (full > room + 1) row.setAttribute('data-layer-compact', '');
  }
}

/**
 * Scrolls the nearest scrolling area holding `item` so that `item` sits at its top.
 * @param {HTMLElement} item
 */
function revealAtTop(item) {
  const view = item.ownerDocument.defaultView;
  for (let area = item.parentElement; area && view; area = area.parentElement) {
    if (!/auto|scroll/.test(view.getComputedStyle(area).overflowY)) continue;
    area.scrollTop += item.getBoundingClientRect().top - area.getBoundingClientRect().top;
    return;
  }
}

/**
 * A three dots menu opens where the room is (Owner-directed, 10 December 2026): below its button, or above it when
 * it does not fit between the button and the Editor footer (or the window's bottom) and there is more room above.
 * @param {HTMLElement} menu @param {Element} anchor
 */
function placeMenu(menu, anchor) {
  menu.removeAttribute('data-menu-up');
  const view = menu.ownerDocument.defaultView;
  if (!view || view.getComputedStyle(menu).position !== 'absolute') return;
  const editor = anchor.closest('.wex-admin-drawer-connections');
  const footer = editor?.querySelector(':scope > .wex-admin-editor-footer');
  const box = anchor.getBoundingClientRect();
  const footerTop = footer instanceof HTMLElement && footer.offsetParent !== null ? footer.getBoundingClientRect().top : view.innerHeight;
  const below = Math.min(footerTop, view.innerHeight) - box.bottom;
  const above = box.top - Math.max(0, editor?.getBoundingClientRect().top ?? 0);
  const height = menu.getBoundingClientRect().height;
  if (height > below && above > below) menu.setAttribute('data-menu-up', '');
}

/** `form` opens inside the menu; `folded` is only there while the row is too narrow for its own button.
 * @typedef {{ text: string, run?: () => void, form?: () => { element: HTMLElement, focus: () => void }, disabled?: boolean, folded?: boolean }} LayerAction */

/**
 * A layer's actions sit in one three dots button (the template card's Actions button) whose Dropdown Menu is the Modal header's
 * Edit options list (Owner-directed, 10 December 2026).
 * @param {Document} document @param {string} label @param {readonly LayerAction[]} actions
 */
function layerActions(document, label, actions) {
  const root = document.createElement('span');
  root.className = 'wex-admin-shell__drawer-header-menu wex-admin-template-layer__more';
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'wex-button wex-button--small wex-button--subtle wex-option-button--small';
  more.setAttribute('aria-label', `Actions for ${label}`);
  more.setAttribute('aria-haspopup', 'menu');
  more.append(createMoreActionIcon(document, 'small'));
  const list = document.createElement('div');
  list.className = 'wex-dropdown-menu--default wex-admin-shell__drawer-header-menu-list';
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', `Actions for ${label}`);
  const close = () => { list.hidden = true; more.setAttribute('aria-expanded', 'false'); };
  /** @param {LayerAction} action */
  const item = ({ text, run, form, disabled = false, folded = false }) => {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'wex-dropdown-menu__item--default';
    entry.setAttribute('role', 'menuitem');
    entry.textContent = text;
    entry.disabled = disabled;
    if (folded) entry.dataset.layerFolded = '';
    if (!form) {
      entry.addEventListener('click', () => { close(); run?.(); });
      return entry;
    }
    const holder = document.createElement('div');
    holder.className = 'wex-admin-template-add';
    entry.setAttribute('aria-expanded', 'false');
    holder.append(entry);
    entry.addEventListener('click', () => {
      const shown = holder.lastElementChild;
      if (shown && shown !== entry) shown.remove();
      else {
        const { element, focus } = form();
        holder.append(element);
        focus();
      }
      entry.setAttribute('aria-expanded', String(holder.lastElementChild !== entry));
      placeMenu(list, more);
    });
    return holder;
  };
  list.append(...actions.map(item));
  close();
  // The row opens and closes its tree on a click; the menu's own clicks stay in the menu.
  root.addEventListener('click', (event) => event.stopPropagation());
  more.addEventListener('click', () => {
    if (!list.hidden) { close(); return; }
    list.hidden = false;
    placeMenu(list, more);
    more.setAttribute('aria-expanded', 'true');
  });
  root.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); close(); more.focus(); } });
  root.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node && root.contains(event.relatedTarget))) close(); });
  root.append(more, list);
  return root;
}
