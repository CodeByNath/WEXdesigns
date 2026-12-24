import { createHeaderActionIcon } from './admin-station-nav-actions.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateBodyElement, createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { trackElementChange } from './admin-station-template-history.js';

/** Local Header editor state only; no host records or persistence. */
const expanded = new WeakMap();
let nextElement = 0;
const ELEMENTS = /** @type {const} */ ([['div', 'Div'], ['text', 'Text'], ['image', 'Image'], ['icon', 'Icon']]);

/** The actual Header hierarchy. @param {Document} document @param {Element} selected
 * @param {(field: Element) => void} onSelect */
export function createTemplateLayers(document, selected, onSelect) {
  const editor = selected.closest('[data-admin-template-editor]');
  const root = editor?.querySelector(':scope > .wex-admin-template-canvas') ?? selected;
  // Reveal the selected layer whenever its controls are loaded.
  for (let ancestor = selected.parentElement; ancestor && ancestor !== editor; ancestor = ancestor.parentElement) expanded.set(ancestor, true);
  const tree = document.createElement('ul');
  tree.className = 'wex-admin-template-layer-tree';
  tree.setAttribute('role', 'tree');
  tree.setAttribute('aria-label', 'Layers');
  const redraw = () => tree.replaceWith(createTemplateLayers(document, selected, onSelect));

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
    // Icon only plus on every layer opens the element dropdown under that layer; added layers also have a trash
    // can, the Main wrapper none because it is the default and cannot be deleted (Owner-directed).
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
    add.setAttribute('aria-label', `Add New to ${label}`);
    add.setAttribute('aria-haspopup', 'menu');
    add.setAttribute('aria-expanded', 'false');
    add.append(createSystemIcon(document, 'plus'));
    add.addEventListener('click', (event) => event.stopPropagation());
    row.append(add);
    /** @type {HTMLButtonElement | null} */
    let remove = null;
    if (field !== root) {
      remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
      remove.setAttribute('aria-label', `Delete ${label}`);
      remove.append(createSystemIcon(document, 'trash'));
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        const parent = field.parentElement ?? root;
        const removingSelected = field === selected || field.contains(selected);
        trackElementChange(parent, () => {
          field.remove();
          if (![...parent.children].some((child) => child.hasAttribute('data-template-element'))) {
            parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.removeAttribute('hidden');
          }
        });
        if (removingSelected) onSelect(parent);
        else redraw();
      });
      row.append(remove);
    }
    row.append(layerActions(document, label, add, remove));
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
    const fields = [...field.children].filter((child) => child.hasAttribute('data-template-element'));
    const reveal = () => {
      expanded.set(field, true);
      tree.replaceWith(createTemplateLayers(document, selected, onSelect));
    };
    fields.forEach((child) => children.append(build(child, level + 1)));
    // The row and its dropdown share one host, so a nested layer's menu never answers its parent's keys.
    const head = document.createElement('div');
    head.className = 'wex-admin-template-layer-item';
    head.append(row, elementMenu(document, field, add, head, reveal));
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
 * @param {Document} document @param {string} label @param {HTMLButtonElement} add @param {HTMLButtonElement | null} remove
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
  list.append(item('Add New', add), ...(remove ? [item('Delete', remove)] : []));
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

/** The element dropdown a plus control opens, laid out as the Owner's reference: a Search Input on top, the
 * elements (Div, Text, Image, Icon) as icon-over-label tiles in three columns, and Browse all at the
 * bottom. A chosen tile adds that element under `parent`. @param {Document} document @param {Element} parent
 * @param {HTMLElement} toggle @param {HTMLElement} host @param {() => void} redraw */
function elementMenu(document, parent, toggle, host, redraw) {
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-template-element-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Elements');
  menu.hidden = true;
  const close = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  const field = document.createElement('label');
  field.className = 'wex-search-input wex-search-input--small';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search';
  input.setAttribute('aria-label', 'Search elements');
  // Icon first, then the text, as every WEX search input.
  field.append(createHeaderActionIcon(document, 'search'), input);
  const grid = document.createElement('div');
  grid.className = 'wex-admin-template-element-grid';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Elements');
  /** @type {HTMLButtonElement[]} */
  const tiles = [];
  for (const [type, label] of ELEMENTS) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-editor wex-action-button-editor--stacked wex-admin-template-element-tile';
    tile.setAttribute('role', 'menuitem');
    const name = document.createElement('span');
    name.textContent = label;
    tile.append(createTemplateElementIcon(document, type), name);
    tile.addEventListener('click', () => {
      const element = createTemplateBodyElement(document, type, label);
      element.dataset.fieldName = `header-element-${++nextElement}`;
      trackElementChange(parent, () => {
        parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.setAttribute('hidden', '');
        parent.append(element);
      });
      input.value = '';
      for (const other of tiles) other.hidden = false;
      close();
      redraw();
    });
    tiles.push(tile);
    grid.append(tile);
  }
  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    for (const tile of tiles) tile.hidden = !(tile.textContent ?? '').toLowerCase().includes(query);
  });
  // Not connected yet: there is nothing further to browse.
  const browse = document.createElement('button');
  browse.type = 'button';
  browse.className = 'wex-button wex-button--small wex-button--primary wex-action-button-editor wex-action-button-editor--stretched';
  browse.textContent = 'Browse all';
  menu.append(field, grid, browse);
  toggle.addEventListener('click', () => {
    if (!menu.hidden) { close(); return; }
    menu.hidden = false;
    // The layer moves to the top of the Editor's scrolling area and its dropdown opens below it, so the tabs above
    // and the footer below never cover it (Owner-directed, 10 December 2026).
    revealAtTop(host);
    toggle.setAttribute('aria-expanded', 'true');
    input.focus({ preventScroll: true });
  });
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(); toggle.focus(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const choices = [input, ...tiles.filter((tile) => !tile.hidden)];
      const index = choices.findIndex((choice) => choice === document.activeElement);
      if (index < 0 || menu.hidden) return;
      if (index === 0 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return;
      event.preventDefault();
      const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
      choices[(index + (forward ? 1 : choices.length - 1)) % choices.length]?.focus();
    }
  });
  host.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node) || !host.contains(event.relatedTarget)) close(); });
  return menu;
}
