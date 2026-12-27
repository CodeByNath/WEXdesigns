import { createMoreActionIcon } from './admin-station-system-icons.js';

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
 * @typedef {{ text: string, run?: () => void, form?: () => { element: HTMLElement, focus: () => void }, disabled?: boolean, folded?: boolean }} TemplateAction */

/**
 * The actions of a layer, or of a template's card, sit in one three dots button whose Dropdown Menu is the Modal header's
 * Edit options list (Owner-directed, 10 December 2026).
 * @param {Document} document @param {string} label @param {readonly TemplateAction[]} actions
 */
export function createTemplateActions(document, label, actions) {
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
  /** @type {Map<string, HTMLButtonElement>} */
  const entries = new Map();
  const close = () => { list.hidden = true; more.setAttribute('aria-expanded', 'false'); };
  /** @param {TemplateAction} action */
  const item = ({ text, run, form, disabled = false, folded = false }) => {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'wex-dropdown-menu__item--default';
    entry.setAttribute('role', 'menuitem');
    entry.textContent = text;
    entry.disabled = disabled;
    entries.set(text, entry);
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
  const show = () => {
    list.hidden = false;
    placeMenu(list, more);
    more.setAttribute('aria-expanded', 'true');
  };
  more.addEventListener('click', () => { if (list.hidden) show(); else close(); });
  root.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); close(); more.focus(); } });
  root.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node && root.contains(event.relatedTarget))) close(); });
  root.append(more, list);
  return {
    element: root,
    /** Opens the menu at one action, as a click on it would. @param {string} text */
    openAt(text) {
      show();
      const entry = entries.get(text);
      if (entry?.getAttribute('aria-expanded') !== 'true') entry?.click();
    },
    /** Folds the open forms and closes the menu. */
    close() {
      entries.forEach((entry) => { if (entry.getAttribute('aria-expanded') === 'true') entry.click(); });
      close();
    },
  };
}
