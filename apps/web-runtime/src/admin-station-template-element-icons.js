import { createSystemIcon } from './admin-station-system-icons.js';
import { createPlaceholderPicture } from './admin-station-template-placeholder-picture.js';

/** Element glyphs, all from the system icon registry (Heroicons outline).
 * @param {Document} document @param {string} type */
export function createTemplateElementIcon(document, type) {
  if (type === 'root') return createSystemIcon(document, 'layers');
  if (type === 'div') return createSystemIcon(document, 'columns');
  if (type === 'text') return createSystemIcon(document, 'alignment-left');
  if (type === 'image') return createSystemIcon(document, 'photo');
  if (type === 'menu') return createSystemIcon(document, 'bars-3');
  if (type === 'dropdown') return createSystemIcon(document, 'chevron-down');
  if (type === 'dropdown-entry') return createSystemIcon(document, 'tag');
  if (type === 'dropdown-panel') return createSystemIcon(document, 'square-2-stack');
  return createSystemIcon(document, 'star');
}

/** The words an empty Text shows (Owner-directed, 26 December 2026). They are never content, so they are not stored. */
export const TEMPLATE_TEXT_STAND_IN = 'This is the heading';

/** What stands in the body shell for an element without content: a Text's sample words, an Image's placeholder picture,
 * else its icon, which is all a Div has. No names (Owner-directed, 26 December 2026): Layers has those.
 * @param {Document} document @param {string} type */
export function createTemplateStandIn(document, type) {
  const standIn = document.createElement('span');
  standIn.className = 'wex-admin-template-body-element__placeholder';
  standIn.setAttribute('aria-hidden', 'true');
  if (type === 'text') standIn.append(TEMPLATE_TEXT_STAND_IN);
  else standIn.append(type === 'image' ? createPlaceholderPicture(document) : createTemplateElementIcon(document, type));
  return standIn;
}

/** Visible empty element in the body shell. No invented product content or uploaded media.
 * @param {Document} document @param {string} type @param {string} label */
export function createTemplateBodyElement(document, type, label) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-body-element';
  element.dataset.templateElement = type;
  element.dataset.fieldLabel = label;
  element.setAttribute('aria-label', label);
  element.append(createTemplateStandIn(document, type));
  return element;
}
