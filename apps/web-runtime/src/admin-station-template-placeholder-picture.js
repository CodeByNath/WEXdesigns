const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** The placeholder picture of an Image without one: hills and a sun, after the Owner's Elementor reference (26 December 2026). It
 * fills whatever shape the Image has; `admin-station-template-media.css` gives its two colours. @param {Document} document */
export function createPlaceholderPicture(document) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 1251 834');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('focusable', 'false');
  const hills = document.createElementNS(SVG_NAMESPACE, 'path');
  hills.setAttribute('d', 'M0 536C40 484 75 456 121 456C215 456 300 535 370 597C380 606 392 610 405 610C535 610 600 217 834 217C960 217 1110 360 1251 570V834H0Z');
  const sun = document.createElementNS(SVG_NAMESPACE, 'circle');
  for (const [name, value] of [['cx', '362'], ['cy', '371'], ['r', '52']]) sun.setAttribute(/** @type {string} */ (name), /** @type {string} */ (value));
  svg.append(hills, sun);
  return svg;
}
