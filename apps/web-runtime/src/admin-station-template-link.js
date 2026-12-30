import { WEX_TEMPLATE_LINK_MAX, WexTemplateLinkSchema } from '@weerax/schemas';
import { registeredElement } from './admin-station-element-registration.js';
import { createTextBox } from './admin-station-property-controls.js';
import { templateElementType } from './admin-station-template-elements.js';
import { endTyping, trackTyping } from './admin-station-template-history.js';

/**
 * Where a Div, a Text, an Image or an Icon goes when it is pressed (a linked Div with a Text in it is a button; Owner-directed, 26 December 2026; ADR 0046). It is the same on all
 * devices and is kept on the element as `data-template-link`, as it was typed. Only an address that is safe to follow is saved;
 * nothing is followed while editing.
 */
export const TEMPLATE_LINK = 'data-template-link';

/** The Main wrapper, the whole template, has none. @param {Element} field */
export const holdsLink = (field) => registeredElement(templateElementType(field))?.link === true
  && !field.classList?.contains('wex-admin-template-canvas');

/** Whether it is an entry of a Menu with pictures behind its button, where it is a link (ADR 0059). @param {Element} field */
const isCard = (field) => Boolean(field.parentElement?.matches?.('[data-template-element="menu"][data-template-menu-more="on"][data-template-menu-behind="pictures"]'));

/** Whether it is a Dropdown that its whole entry opens, so that nothing of it is a link. @param {Element} field */
const opensWhole = (field) => templateElementType(field) === 'dropdown' && !['arrow', 'more', 'below'].includes(field.getAttribute('data-template-dropdown-opens') ?? '') && !isCard(field);

/** Whether its link has no use: what is in a Dropdown's entry opens the Dropdown, and what holds a Menu cannot be one link (ADR 0055).
 * @param {Element} field */
const linkMeetsMenu = (field) => field.hasAttribute(TEMPLATE_LINK)
  && Boolean(field.parentElement?.closest('[data-template-element="dropdown-entry"]') || field.querySelector('[data-template-element="menu"], [data-template-element="dropdown"]'));

/** Whether an element around it or in it has a link too: a page cannot have one link in another. @param {Element} field */
export const linkMeetsAnother = (field) => field.hasAttribute(TEMPLATE_LINK)
  && Boolean(field.parentElement?.closest(`[${TEMPLATE_LINK}]`) || field.querySelector(`[${TEMPLATE_LINK}]`));

/** The link as it can be saved, or null. @param {Element} field */
export function storableLink(field) {
  const parsed = WexTemplateLinkSchema.safeParse(field.getAttribute(TEMPLATE_LINK));
  return parsed.success ? parsed.data : null;
}

/** The field its address is typed in; one that cannot be saved is said to be so. @param {Document} document @param {Element} field */
export function createLinkField(document, field) {
  const note = document.createElement('p');
  note.className = 'wex-admin-property-text__note wex-type-body-small-regular';
  note.setAttribute('role', 'status');
  const check = () => {
    note.textContent = field.getAttribute(TEMPLATE_LINK) && !storableLink(field)
      ? 'This link is not saved yet. Start with https://, mailto:, tel:, / or #.'
      : field.hasAttribute(TEMPLATE_LINK) && opensWhole(field) ? 'This link is used only with Opens by set to Arrow only.'
      : linkMeetsMenu(field) ? 'This link is not used: an entry only opens its panel, and a menu cannot be inside a link.'
      : linkMeetsAnother(field) ? 'An element around this one or inside it has a link too. Only one can work, so remove one.' : '';
  };
  const box = createTextBox(document, {
    label: 'Link', value: field.getAttribute(TEMPLATE_LINK) ?? '', placeholder: 'Type or paste your URL', maxLength: WEX_TEMPLATE_LINK_MAX,
    onType: (value) => { trackTyping(field, TEMPLATE_LINK, value.trim() || null); note.textContent = ''; },
    onTyped: () => { endTyping(field); check(); },
  });
  check();
  box.append(note);
  return box;
}
