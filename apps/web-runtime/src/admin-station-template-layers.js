import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateBodyElement, createTemplateElementIcon } from './admin-station-template-element-icons.js';

/** Local Header editor state only; no host records or persistence. */
const expanded = new WeakMap();
let nextElement = 0;
const ELEMENTS = /** @type {const} */ ([['div', 'Div/section'], ['text', 'Text'], ['image', 'Image'], ['icon', 'Icon']]);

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
    const label = field === root ? 'Main wrapper' : field.getAttribute('data-field-label') ?? 'Div/section';
    const item = document.createElement('li');
    item.setAttribute('role', 'none');
    const row = document.createElement('div');
    row.tabIndex = field === selected ? 0 : -1;
    row.className = 'wex-admin-template-layer';
    row.dataset.layerId = field.getAttribute('data-field-name') ?? '';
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
    if (field !== root) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small';
      remove.setAttribute('aria-label', `Delete ${label}`);
      remove.append(createSystemIcon(document, 'x'));
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        const parent = field.parentElement ?? root;
        const removingSelected = field === selected || field.contains(selected);
        field.remove();
        if (![...parent.children].some((child) => child.hasAttribute('data-template-element'))) {
          parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.removeAttribute('hidden');
        }
        if (removingSelected) onSelect(parent);
        else redraw();
      });
      row.append(remove);
    }
    const openLayer = () => { setOpen(true); onSelect(field); };
    disclosure.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(row.getAttribute('aria-expanded') !== 'true');
      row.focus();
    });
    row.addEventListener('click', openLayer);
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
    if (fields.length) fields.forEach((child) => children.append(build(child, level + 1)));
    else children.append(addNew(document, field, level, () => {
      expanded.set(field, true);
      tree.replaceWith(createTemplateLayers(document, selected, onSelect));
    }));
    item.append(row, children);
    return item;
  };
  tree.append(build(root, 1));
  return tree;
}

/** Empty-layer insertion, offered only in Layers. @param {Document} document
 * @param {Element} parent @param {number} level @param {() => void} redraw */
function addNew(document, parent, level, redraw) {
  const item = document.createElement('li');
  item.className = 'wex-admin-template-layer-add';
  item.setAttribute('role', 'none');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-admin-template-layer';
  toggle.setAttribute('aria-haspopup', 'menu');
  toggle.setAttribute('aria-expanded', 'false');
  const leading = document.createElement('span');
  leading.className = 'wex-admin-template-layer__indents';
  for (let depth = 0; depth < level; depth++) leading.append(document.createElement('span'));
  toggle.append(leading, createSystemIcon(document, 'plus'), document.createTextNode('Add New'));
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-template-element-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Elements');
  menu.hidden = true;
  const close = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  for (const [type, label] of ELEMENTS) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'wex-dropdown-menu__item--default';
    choice.setAttribute('role', 'menuitem');
    choice.textContent = label;
    choice.addEventListener('click', () => {
      const element = createTemplateBodyElement(document, type, label);
      element.dataset.fieldName = `header-element-${++nextElement}`;
      parent.querySelector(':scope > .wex-admin-template-body-element__placeholder')?.setAttribute('hidden', '');
      parent.append(element);
      close();
      redraw();
    });
    menu.append(choice);
  }
  toggle.addEventListener('click', () => {
    if (!menu.hidden) { close(); return; }
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    menu.querySelector('button')?.focus();
  });
  item.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); close(); toggle.focus(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const choices = [...menu.querySelectorAll('button')];
      const index = choices.findIndex((choice) => choice === document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      choices[(index + (event.key === 'ArrowDown' ? 1 : choices.length - 1)) % choices.length]?.focus();
    }
  });
  item.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node) || !item.contains(event.relatedTarget)) close(); });
  item.append(toggle, menu);
  return item;
}
