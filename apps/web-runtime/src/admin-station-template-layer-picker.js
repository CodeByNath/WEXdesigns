import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { templateElementsIn } from './admin-station-template-elements.js';

/**
 * The layer picker (Owner-directed, 25 December 2026): while an element is edited, a full width dropdown under the heading
 * shows it and opens the whole layer tree, every level of it, so any layer can be edited without going back to Layers. It is
 * the existing select, the chooser field (`admin-station-choice-field.js`) without its label pill, with its Dropdown Menu
 * Default, filled as the Search Input; each row has the layer's indent, icon and name, as in Layers.
 * @param {Document} document @param {(field: Element) => void} onPick
 */
export function createTemplateLayerPicker(document, onPick) {
  const box = document.createElement('div');
  box.className = 'wex-admin-outlined-field wex-admin-choice-field wex-admin-template-layer-picker';
  const control = document.createElement('div');
  control.className = 'wex-admin-choice-field__control wex-type-navigation-small-semibold';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wex-admin-choice-field__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-choice-field__menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Layers');
  control.append(trigger, menu);
  box.append(control);

  /** @param {boolean} open */
  const setOpen = (open) => {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) return;
    /** @type {HTMLElement | null} */ (menu.querySelector('[aria-pressed="true"]'))?.focus();
  };
  setOpen(false);
  trigger.addEventListener('click', () => setOpen(Boolean(menu.hidden)));
  box.addEventListener('keydown', (event) => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      // Only the dropdown closes, not the Editor or the Modal.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = [...menu.querySelectorAll('button')];
      const at = items.findIndex((item) => item === document.activeElement);
      items[at + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
    }
  });
  box.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !box.contains(event.relatedTarget)) setOpen(false);
  });

  /** @param {string} text */
  const nameOf = (text) => {
    const name = document.createElement('span');
    name.className = 'wex-admin-template-layer-picker__name';
    name.textContent = text;
    return name;
  };
  /** Draws the tree under `root` with `selected` chosen. @param {Element} root @param {Element} selected */
  const show = (root, selected) => {
    setOpen(false);
    menu.replaceChildren();
    /** @param {Element} field @param {number} depth */
    const add = (field, depth) => {
      const label = field === root ? 'Main wrapper' : field.getAttribute('data-field-label') ?? 'Div';
      const type = field === root ? 'root' : field.getAttribute('data-template-element') ?? 'div';
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'wex-dropdown-menu__item--default';
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(field === selected));
      item.setAttribute('aria-pressed', String(field === selected));
      if (depth > 0) {
        const indents = document.createElement('span');
        indents.className = 'wex-admin-template-layer__indents';
        for (let step = 0; step < depth; step++) indents.append(document.createElement('span'));
        item.append(indents);
      }
      item.append(createTemplateElementIcon(document, type), nameOf(label));
      item.addEventListener('click', () => {
        setOpen(false);
        onPick(field);
        trigger.focus();
      });
      menu.append(item);
      if (field === selected) {
        trigger.setAttribute('aria-label', `Layer: ${label}`);
        trigger.replaceChildren(createTemplateElementIcon(document, type), nameOf(label), createSystemIcon(document, 'chevron-down'));
      }
      for (const child of templateElementsIn(field)) add(child, depth + 1);
    };
    add(root, 0);
  };
  return { element: box, show };
}
