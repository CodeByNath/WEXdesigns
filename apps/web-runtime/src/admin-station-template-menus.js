import { createTemplateStandIn } from './admin-station-template-element-icons.js';
import { propertiesByDevice } from './admin-station-element-registration.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { TEMPLATE_COPY } from './admin-station-template-elements.js';
import { separateAttribute, settingAttribute, showTemplateDevice, valueOnDevice } from './admin-station-template-responsive.js';
import { showTemplateText } from './admin-station-template-text.js';

/**
 * Menus that open (ADR 0055), on the canvas. `admin-station-template-menu.css` draws a Menu and a Dropdown closed, as the website has them, and
 * `admin-station-template-menu-open.css` opens the one that is selected, or holds what is. A Menu that is behind its button on the shown
 * device is out of the bar's row, so the button stands there in its place: it is drawn only, never an element and never stored. In
 * Preview they open and close as on the website, where the browser does it without any of this.
 */
const BUTTON = 'wex-admin-template-menu-button';
const ROW = 'wex-admin-template-menu-row';
const OPEN = 'data-template-open';
/** How a Menu sits among the others, which its button then does. */
const PLACE = ['align-self', 'flex-size', 'order', 'visibility'];

/** @param {Document} document */
const isPreviewing = (document) => Boolean(document.querySelector('[data-template-previewing]'));

/** The Menu whose button, or drawn row, `target` is in. @param {Element | null} target @returns {Element | null} */
export const menuOfButton = (target) => {
  let at = target?.closest(`.${BUTTON}, .${ROW}`) ?? null;
  while (at && (at.classList.contains(BUTTON) || at.classList.contains(ROW))) at = at.nextElementSibling;
  return at;
};

/** The row of a Menu shown as Both: a copy without identities, looking as on the nearest wider device where the Menu is only a row, as on the
 * website. @param {HTMLElement} menu @param {'desktop' | 'tablet' | 'mobile'} device */
function createRow(menu, device) {
  const devices = /** @type {const} */ (['desktop', 'tablet', 'mobile']);
  const from = devices.slice(0, devices.indexOf(device)).reverse().find((each) => (valueOnDevice(menu, 'menu-as', each).value ?? 'row') === 'row') ?? device;
  const holder = menu.ownerDocument.createElement('div');
  const row = /** @type {HTMLElement} */ (menu.cloneNode(true));
  holder.append(row);
  showTemplateDevice(holder, { follow: propertiesByDevice('follow'), separate: [] }, from);
  showTemplateText(holder, from);
  const all = [row, ...row.querySelectorAll('[data-template-element]')];
  const originals = [menu, ...menu.querySelectorAll('[data-template-element]')];
  all.forEach((copy, at) => {
    const original = /** @type {Element} */ (originals[at]);
    const own = copy === row ? [...PLACE, 'menu-as'] : ['visibility', 'menu-place'];
    for (const property of own) {
      const value = property === 'visibility' ? original.getAttribute(separateAttribute(device, property)) : valueOnDevice(original, property, device).value;
      if (value === null) copy.removeAttribute(`data-template-${property}`);
      else copy.setAttribute(`data-template-${property}`, value);
    }
    for (const name of ['data-field-name', 'data-form-builder-selected', 'aria-label', OPEN]) copy.removeAttribute(name);
    copy.setAttribute(TEMPLATE_COPY, '');
  });
  row.removeAttribute('data-template-order');
  row.classList.add(ROW);
  return row;
}

/** Draws the button of every Menu that has one on the shown device, and the row beside it of one shown as Both.
 * @param {Element | null} editor @param {'desktop' | 'tablet' | 'mobile'} [device] */
export function showTemplateMenuButtons(editor, device = 'desktop') {
  if (!editor) return;
  editor.querySelectorAll(`.${BUTTON}, .${ROW}`).forEach((button) => button.remove());
  for (const menu of editor.querySelectorAll('[data-template-element="menu"]:is([data-template-menu-as="button"], [data-template-menu-as="both"])')) {
    if (!(menu instanceof HTMLElement)) continue;
    const document = menu.ownerDocument;
    const button = document.createElement('div');
    button.className = `wex-admin-template-body-element ${BUTTON}`;
    button.setAttribute('aria-label', 'Menu');
    for (const property of PLACE) {
      const value = menu.getAttribute(`data-template-${property}`);
      if (value !== null) button.setAttribute(`data-template-${property}`, value);
    }
    const both = menu.getAttribute('data-template-menu-as') === 'both';
    // Beside a row the button leads the bar, or ends it with Order Last; the row stays where the Menu is.
    if (both && button.getAttribute('data-template-order') !== 'last') button.setAttribute('data-template-order', 'first');
    const chosen = menu.getAttribute('data-template-menu-icon');
    const name = chosen === 'bars-2-plus' ? 'bars-2' : chosen === 'plus' ? 'plus' : 'bars-3';
    // An Icon like any other, in the Menu's own colour for it.
    const icon = document.createElement('div');
    icon.className = 'wex-admin-template-body-element';
    icon.dataset.templateElement = 'icon';
    icon.dataset.templateIcon = name;
    for (const device of /** @type {const} */ (['desktop', 'tablet', 'mobile'])) {
      const attribute = settingAttribute({ id: 'icon-color', devices: 'follow' }, device);
      const value = menu.getAttribute(attribute);
      if (value !== null) icon.setAttribute(attribute, value);
    }
    const colour = menu.getAttribute('data-template-icon-color');
    if (colour !== null) icon.dataset.templateIconColor = colour;
    const own = menu.style.getPropertyValue('--wex-admin-template-added-icon');
    if (own) icon.style.setProperty('--wex-admin-template-added-icon', own);
    const holder = createTemplateStandIn(document, 'icon');
    holder.setAttribute('data-icon', name);
    holder.replaceChildren(createSystemIcon(document, name));
    if (menu.getAttribute('data-template-menu-label') === 'on') {
      const word = document.createElement('span');
      word.className = 'wex-admin-template-menu-button__word wex-type-navigation-small-semibold';
      word.textContent = 'Menu';
      holder.prepend(word);
    }
    icon.append(holder);
    button.append(icon);
    menu.before(button, ...(both ? [createRow(menu, device)] : []));
  }
  // On another device in Preview nothing is open, and the new buttons answer too.
  if (isPreviewing(editor.ownerDocument)) previewTemplateMenus(editor.ownerDocument, true);
}

/** What opens something in Preview. @param {Element} main */
const openers = (main) => main.querySelectorAll(`.${BUTTON}, [data-template-element="dropdown-entry"]`);

/** Preview begins or ends: nothing is open, and only in it do they answer the keyboard. @param {Document} document @param {boolean} on */
export function previewTemplateMenus(document, on) {
  const main = document.querySelector('.wex-admin-template-main');
  if (!main) return;
  main.querySelectorAll(`[${OPEN}]`).forEach((opened) => opened.removeAttribute(OPEN));
  for (const opener of openers(main)) {
    if (on) { opener.setAttribute('role', 'button'); opener.setAttribute('tabindex', '0'); opener.setAttribute('aria-expanded', 'false'); }
    else for (const name of ['role', 'tabindex', 'aria-expanded']) opener.removeAttribute(name);
  }
}

/** Opens and closes them in Preview. @param {Document} document @param {HTMLElement} main the body shell
 * @returns {{ isPreviewing: () => boolean }} */
export function createTemplateMenuPreview(document, main) {
  /** @param {Element} field @param {boolean} on */
  const setOpen = (field, on) => {
    field.toggleAttribute(OPEN, on);
    const opener = field.getAttribute('data-template-element') === 'menu' ? field.previousElementSibling : field.querySelector(':scope > [data-template-element="dropdown-entry"]');
    opener?.setAttribute('aria-expanded', String(on));
  };
  /** All but `kept` and what it is in. @param {Element | null} kept */
  const closeOthers = (kept) => main.querySelectorAll(`[${OPEN}]`).forEach((opened) => { if (!kept || !opened.contains(kept)) setOpen(opened, false); });
  /** @param {Element} target */
  const press = (target) => {
    const menu = menuOfButton(target);
    const dropdown = target.closest('[data-template-element="dropdown-entry"]')?.parentElement ?? null;
    const field = menu ?? dropdown;
    if (!field) { closeOthers(target); return; }
    const open = !field.hasAttribute(OPEN);
    // In an open Menu, Dropdowns open in their places and leave each other as they are.
    if (!field.closest(`[data-template-element="menu"][${OPEN}]`)) closeOthers(field);
    setOpen(field, open);
  };
  main.addEventListener('click', (event) => { if (isPreviewing(document) && event.target instanceof Element) press(event.target); });
  main.addEventListener('keydown', (event) => {
    if (!isPreviewing(document) || (event.key !== 'Enter' && event.key !== ' ') || !(event.target instanceof Element) || ![...openers(main)].includes(event.target)) return;
    event.preventDefault();
    press(event.target);
  });
  // Escape closes what is open first; only then does it leave Preview.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isPreviewing(document) || !main.querySelector(`[${OPEN}]`)) return;
    event.preventDefault();
    event.stopPropagation();
    closeOthers(null);
  }, true);
  return { isPreviewing: () => isPreviewing(document) };
}
