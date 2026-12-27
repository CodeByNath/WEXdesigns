import { createTemplateElementIcon, createTemplateStandIn } from './admin-station-template-element-icons.js';
import { settingAttribute } from './admin-station-template-responsive.js';

/**
 * Menus that open (ADR 0055), on the canvas. `admin-station-template-menu.css` draws a Menu and a Dropdown closed, as the website has them, and
 * `admin-station-template-menu-open.css` opens the one that is selected, or holds what is. A Menu that is behind its button on the shown
 * device is out of the bar's row, so the button stands there in its place: it is drawn only, never an element and never stored. In
 * Preview they open and close as on the website, where the browser does it without any of this.
 */
const BUTTON = 'wex-admin-template-menu-button';
const OPEN = 'data-template-open';
/** How a Menu sits among the others, which its button then does. */
const PLACE = ['align-self', 'flex-size', 'order', 'visibility'];

/** @param {Document} document */
const isPreviewing = (document) => Boolean(document.querySelector('[data-template-previewing]'));

/** The Menu whose button `target` is in. @param {Element | null} target @returns {Element | null} */
export const menuOfButton = (target) => target?.closest(`.${BUTTON}`)?.nextElementSibling ?? null;

/** Draws the button of every Menu that is behind one on the shown device. @param {Element | null} editor */
export function showTemplateMenuButtons(editor) {
  if (!editor) return;
  editor.querySelectorAll(`.${BUTTON}`).forEach((button) => button.remove());
  for (const menu of editor.querySelectorAll('[data-template-element="menu"][data-template-menu-as="button"]')) {
    if (!(menu instanceof HTMLElement)) continue;
    const document = menu.ownerDocument;
    const button = document.createElement('div');
    button.className = `wex-admin-template-body-element ${BUTTON}`;
    button.setAttribute('aria-label', 'Menu');
    for (const property of PLACE) {
      const value = menu.getAttribute(`data-template-${property}`);
      if (value !== null) button.setAttribute(`data-template-${property}`, value);
    }
    // An Icon like any other, in the Menu's own colour for it.
    const icon = document.createElement('div');
    icon.className = 'wex-admin-template-body-element';
    icon.dataset.templateElement = 'icon';
    icon.dataset.templateIcon = 'bars-3';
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
    holder.setAttribute('data-icon', 'bars-3');
    holder.replaceChildren(createTemplateElementIcon(document, 'menu'));
    icon.append(holder);
    button.append(icon);
    menu.before(button);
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
