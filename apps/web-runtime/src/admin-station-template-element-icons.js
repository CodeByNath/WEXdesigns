import { createSystemIcon } from './admin-station-system-icons.js';

/** Template-local glyphs, beside the locked service icon registry.
 * @param {Document} document @param {string} type */
export function createTemplateElementIcon(document, type) {
  if (type === 'root') return createSystemIcon(document, 'layers');
  if (type === 'div') return createSystemIcon(document, 'columns');
  if (type === 'text') return createSystemIcon(document, 'alignment-left');
  // Heroicons 24/outline photo and star, MIT, Copyright Tailwind Labs.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', type === 'image'
    ? 'M2.25 15.75l5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 20.25h16.5a1.5 1.5 0 0 0 1.5-1.5V5.25a1.5 1.5 0 0 0-1.5-1.5H3.75a1.5 1.5 0 0 0-1.5 1.5v13.5a1.5 1.5 0 0 0 1.5 1.5ZM15.75 8.25h.008v.008h-.008V8.25Z'
    : 'm11.48 3.499-2.125 6.54H2.478a.55.55 0 0 0-.324.995l5.564 4.043-2.125 6.54a.55.55 0 0 0 .847.615L12 18.189l5.56 4.043a.55.55 0 0 0 .847-.615l-2.125-6.54 5.564-4.043a.55.55 0 0 0-.324-.995h-6.877l-2.125-6.54a.55.55 0 0 0-1.04 0Z');
  svg.append(path);
  return svg;
}

/** Visible empty element in the body shell. No invented product content or uploaded media.
 * @param {Document} document @param {string} type @param {string} label */
export function createTemplateBodyElement(document, type, label) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-body-element';
  element.dataset.templateElement = type;
  element.dataset.fieldLabel = label;
  element.setAttribute('aria-label', label);
  const placeholder = document.createElement('span');
  placeholder.className = 'wex-admin-template-body-element__placeholder wex-type-body-small-regular';
  placeholder.setAttribute('aria-hidden', 'true');
  placeholder.append(createTemplateElementIcon(document, type), document.createTextNode(label));
  element.append(placeholder);
  return element;
}
