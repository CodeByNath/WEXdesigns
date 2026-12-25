import { createSystemIcon } from './admin-station-system-icons.js';

/** Element glyphs, all from the system icon registry (Heroicons outline).
 * @param {Document} document @param {string} type */
export function createTemplateElementIcon(document, type) {
  if (type === 'root') return createSystemIcon(document, 'layers');
  if (type === 'div') return createSystemIcon(document, 'columns');
  if (type === 'text') return createSystemIcon(document, 'alignment-left');
  if (type === 'image') return createSystemIcon(document, 'photo');
  return createSystemIcon(document, 'star');
}

/** An element's icon and name in the body shell. @param {Document} document @param {string} type @param {string} label */
export function createTemplateElementName(document, type, label) {
  const name = document.createElement('span');
  name.className = 'wex-admin-template-body-element__placeholder wex-type-body-small-regular';
  name.setAttribute('aria-hidden', 'true');
  name.append(createTemplateElementIcon(document, type), document.createTextNode(label));
  return name;
}

/** Visible empty element in the body shell. No invented product content or uploaded media.
 * @param {Document} document @param {string} type @param {string} label */
export function createTemplateBodyElement(document, type, label) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-body-element';
  element.dataset.templateElement = type;
  element.dataset.fieldLabel = label;
  element.setAttribute('aria-label', label);
  element.append(createTemplateElementName(document, type, label));
  return element;
}
