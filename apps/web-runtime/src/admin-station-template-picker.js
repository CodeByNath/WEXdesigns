import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * The Editor's full width dropdown (Owner-directed, 25 December 2026): the existing select, the chooser field
 * (`admin-station-choice-field.js`) without its label pill, with its Dropdown Menu Default, filled as the Search Input. The layer picker
 * and the page picker are both this one.
 * @param {Document} document @param {string} label what its menu lists
 */
export function createTemplatePicker(document, label) {
  const element = document.createElement('div');
  element.className = 'wex-admin-outlined-field wex-admin-choice-field wex-admin-template-layer-picker';
  const control = document.createElement('div');
  control.className = 'wex-admin-choice-field__control wex-type-navigation-small-semibold';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wex-admin-choice-field__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-choice-field__menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', label);
  control.append(trigger, menu);
  element.append(control);

  /** @param {boolean} open */
  const setOpen = (open) => {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) return;
    /** @type {HTMLElement | null} */ (menu.querySelector('[aria-pressed="true"]'))?.focus();
  };
  setOpen(false);
  trigger.addEventListener('click', () => setOpen(Boolean(menu.hidden)));
  element.addEventListener('keydown', (event) => {
    // The elements a plus opened answer their own keys first.
    if (menu.hidden || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      // Only the dropdown closes, not the Editor or the Modal.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = [.../** @type {NodeListOf<HTMLElement>} */ (menu.querySelectorAll('[role="menuitemradio"]'))];
      const at = items.findIndex((item) => item.parentElement?.contains(document.activeElement));
      items[at + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
    }
  });
  element.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !element.contains(event.relatedTarget)) setOpen(false);
  });

  /** @param {string} text */
  const nameOf = (text) => {
    const name = document.createElement('span');
    name.className = 'wex-admin-template-layer-picker__name';
    name.textContent = text;
    return name;
  };
  return {
    element, menu, trigger, setOpen,
    /** One row of the menu, in it already. @param {boolean} chosen @param {Element} icon @param {string} text @param {() => void} onPick */
    row(chosen, icon, text, onPick) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'wex-dropdown-menu__item--default';
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(chosen));
      item.setAttribute('aria-pressed', String(chosen));
      item.append(icon, nameOf(text));
      item.addEventListener('click', () => {
        setOpen(false);
        onPick();
        trigger.focus();
      });
      const row = document.createElement('div');
      row.className = 'wex-admin-template-layer-picker__row';
      row.append(item);
      menu.append(row);
      return { row, item };
    },
    /** What it shows while closed. @param {string} kind @param {Element} icon @param {string} text */
    showChosen(kind, icon, text) {
      trigger.setAttribute('aria-label', `${kind}: ${text}`);
      trigger.replaceChildren(icon, nameOf(text), createSystemIcon(document, 'chevron-down'));
    },
  };
}
