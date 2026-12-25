import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { createTemplateElementMenu } from './admin-station-template-element-menu.js';
import { holdsTemplateElements, removeTemplateElement, templateElementsIn } from './admin-station-template-elements.js';

/** Local Header editor state only; no host records or persistence. */
const expanded = new WeakMap();

/** The actual Header hierarchy. @param {Document} document @param {Element} selected
 * @param {(field: Element) => void} onSelect @param {() => void} onEdit shows the selected layer's settings */
export function createTemplateLayers(document, selected, onSelect, onEdit) {
  const editor = selected.closest('[data-admin-template-editor]');
  const root = editor?.querySelector(':scope > .wex-admin-template-canvas') ?? selected;
  // Reveal the selected layer whenever its controls are loaded.
  for (let ancestor = selected.parentElement; ancestor && ancestor !== editor; ancestor = ancestor.parentElement) expanded.set(ancestor, true);
  const tree = document.createElement('ul');
  tree.className = 'wex-admin-template-layer-tree';
  tree.setAttribute('role', 'tree');
  tree.setAttribute('aria-label', 'Layers');
  const redraw = () => tree.replaceWith(createTemplateLayers(document, selected, onSelect, onEdit));

  /** @param {Element} field @param {number} level */
  const build = (field, level) => {
    const label = field === root ? 'Main wrapper' : field.getAttribute('data-field-label') ?? 'Div';
    const item = document.createElement('li');
    item.setAttribute('role', 'none');
    const row = document.createElement('div');
    row.tabIndex = field === selected ? 0 : -1;
    row.className = 'wex-admin-template-layer';
    row.dataset.layerId = field.getAttribute('data-field-name') ?? '';
    // The Main wrapper keeps its plus; every added layer shows its three dots menu (Owner-directed, 10 December 2026).
    if (field === root) row.dataset.layerRoot = '';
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
    const leading = document.createElement('span');
    leading.className = 'wex-admin-template-layer__indents';
    for (let depth = 1; depth < level; depth++) leading.append(document.createElement('span'));
    if (level > 1) row.append(leading);
    const name = document.createElement('span');
    name.className = 'wex-admin-template-layer__name';
    name.textContent = label;
    row.append(disclosure, createTemplateElementIcon(document, field === root ? 'root' : field.getAttribute('data-template-element') ?? 'div'), name);
    // An icon only plus on every layer that holds elements (the Main wrapper and a Div; Owner-directed) opens the element
    // dropdown under that layer; added layers also have a trash can, the Main wrapper none because it is the default and
    // cannot be deleted (Owner-directed).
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
    if (field !== root) {
      remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';
      remove.setAttribute('aria-label', `Delete ${label}`);
      remove.append(createSystemIcon(document, 'trash'));
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        const parent = field.parentElement ?? root;
        const removingSelected = field === selected || field.contains(selected);
        removeTemplateElement(field);
        if (removingSelected) onSelect(parent);
        else redraw();
      });
      row.append(remove);
    }
    row.append(layerActions(document, label, add, remove));
    // The selected layer ends with a pencil, after its plus or three dots, that shows its settings (Owner-directed).
    if (field === selected) {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular wex-admin-template-layer__edit';
      edit.setAttribute('aria-label', `Edit ${label}`);
      edit.append(createSystemIcon(document, 'pencil-square'));
      edit.addEventListener('click', (event) => { event.stopPropagation(); onEdit(); });
      row.append(edit);
    }
    const openLayer = () => { setOpen(true); onSelect(field); };
    disclosure.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(row.getAttribute('aria-expanded') !== 'true');
      row.focus();
    });
    // A click on the row opens or closes its tree and selects the layer (Owner-directed, 10 December 2026).
    row.addEventListener('click', () => { setOpen(row.getAttribute('aria-expanded') !== 'true'); onSelect(field); });
    row.addEventListener('keydown', (event) => {
      if (event.target !== row) return;
      const rows = [...tree.querySelectorAll('[role="treeitem"]')].filter((node) => !node.closest('[hidden]'));
      const index = rows.indexOf(row);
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
  tree.append(build(root, 1));
  // Once it is in the Editor, each row is fitted to the room it has.
  document.defaultView?.requestAnimationFrame(() => fitLayerRows(tree));
  return tree;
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

/**
 * An added layer's actions, and a too narrow Main wrapper's, sit in one three dots button (the template card's Actions
 * button) whose Dropdown Menu (the Modal header's Edit options list) offers the same actions (Owner-directed,
 * 10 December 2026). Each item presses the action it stands for.
 * @param {Document} document @param {string} label @param {HTMLButtonElement | null} add @param {HTMLButtonElement | null} remove
 */
function layerActions(document, label, add, remove) {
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
  /** @param {string} text @param {HTMLButtonElement} action */
  const item = (text, action) => {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'wex-dropdown-menu__item--default';
    entry.setAttribute('role', 'menuitem');
    entry.textContent = text;
    entry.addEventListener('click', () => { close(); action.click(); });
    return entry;
  };
  list.append(...(add ? [item('Add New', add)] : []), ...(remove ? [item('Delete', remove)] : []));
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
