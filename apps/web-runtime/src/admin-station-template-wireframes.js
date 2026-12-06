/**
 * Template card wireframes: a sketch of the website part each kind of template prints, drawn only from Foundation
 * values (the website's own colours, spacing, radius and type), so they read as the frontend, not the admin UI.
 * A sketch is data: strips, rows, columns and grids holding bars, blocks, dots, pills and two words of text.
 */

/** @typedef {'bar-s' | 'bar-m' | 'bar-l' | 'block' | 'block-tall' | 'dot' | 'pill' | 'field' | 'spacer'} WireframePart */
/** @typedef {WireframePart | { text: string } | { big: string } | ['strip' | 'row' | 'col' | 'grid' | 'aside', ...Wireframe[]]} Wireframe */

/** @type {Readonly<Record<string, readonly Wireframe[]>>} */
export const templateWireframes = Object.freeze({
  Header: [['strip', { text: 'Logo' }, 'spacer', 'bar-s', 'bar-s', 'bar-s', 'bar-s']],
  Footer: ['spacer', ['strip', ['col', { text: 'Logo' }], ['col', 'bar-m', 'bar-s', 'bar-s'], ['col', 'bar-m', 'bar-s', 'bar-s'], ['col', 'bar-m', 'bar-s', 'bar-s']]],
  Sidebar: [['row', ['aside', 'bar-m', 'bar-l', 'bar-l', 'bar-l', 'bar-l', 'bar-l'], ['col', 'block', 'bar-l', 'bar-l', 'bar-m']]],
  Navigation: [['strip', 'bar-s', 'bar-s', 'bar-s', 'bar-s', 'bar-s', 'spacer', 'pill']],
  'Single Page': ['bar-m', 'block-tall', 'bar-l', 'bar-l', 'bar-m', ['strip', 'spacer', { text: 'CTA' }, 'spacer']],
  'Search Results': [['strip', 'field', 'dot'], 'bar-m', ['row', 'block', ['col', 'bar-l', 'bar-m']], ['row', 'block', ['col', 'bar-l', 'bar-m']], ['row', 'block', ['col', 'bar-l', 'bar-m']]],
  Archive: ['bar-m', ['grid', ['col', 'block', 'bar-l', 'bar-m'], ['col', 'block', 'bar-l', 'bar-m'], ['col', 'block', 'bar-l', 'bar-m'], ['col', 'block', 'bar-l', 'bar-m'], ['col', 'block', 'bar-l', 'bar-m'], ['col', 'block', 'bar-l', 'bar-m']]],
  '404 Page': ['spacer', 'bar-m', { big: '404' }, 'pill', 'spacer'],
  'Dynamic Detail': [['row', 'block-tall', ['col', 'bar-l', 'bar-m', 'bar-l', 'bar-s', 'pill']], 'bar-l', 'bar-l', 'bar-m'],
  Hero: [['strip', 'spacer', ['col', 'bar-l', 'bar-m', 'pill'], 'spacer'], 'bar-l', 'bar-m'],
  Content: ['bar-m', 'bar-l', 'bar-l', 'bar-l', 'bar-m', 'spacer', 'bar-l', 'bar-l', 'bar-s'],
  'Services Grid': ['bar-m', ['grid', ['col', 'block', 'bar-l', 'bar-m', 'pill'], ['col', 'block', 'bar-l', 'bar-m', 'pill'], ['col', 'block', 'bar-l', 'bar-m', 'pill']]],
  'Call to Action': ['spacer', ['strip', 'spacer', ['col', 'bar-l', 'bar-m', 'pill'], 'spacer'], 'spacer'],
  Testimonials: ['bar-m', ['grid', ['col', 'dot', 'bar-l', 'bar-l', 'bar-m'], ['col', 'dot', 'bar-l', 'bar-l', 'bar-m'], ['col', 'dot', 'bar-l', 'bar-l', 'bar-m']]],
});

/** @param {Document} document @param {Wireframe} part @returns {HTMLElement} */
function draw(document, part) {
  const node = document.createElement('span');
  if (typeof part === 'string') { node.className = `wex-wf__${part}`; return node; }
  if (Array.isArray(part)) {
    const [kind, ...children] = part;
    node.className = `wex-wf__${kind}`;
    node.append(...children.map((child) => draw(document, child)));
    return node;
  }
  if ('big' in part) { node.className = 'wex-wf__big wex-type-heading-large-semibold'; node.textContent = part.big; return node; }
  node.className = 'wex-wf__text wex-type-body-small-regular';
  node.textContent = part.text;
  return node;
}

/** The wireframe of one kind of template, empty for a kind with no sketch. @param {Document} document @param {string} name */
export function createTemplateWireframe(document, name) {
  const frame = document.createElement('span');
  frame.className = 'wex-wf';
  frame.setAttribute('aria-hidden', 'true');
  frame.append(...(templateWireframes[name] ?? []).map((part) => draw(document, part)));
  return frame;
}
