import { WEBSITE_DEVICES, websiteAttribute } from './website-devices.js';

/**
 * A website version written as HTML and CSS (ADR 0051). A host does the same, in its own language, from the same data: this is the
 * reference its output is compared with, byte for byte (`docs/integration/website-version-fixtures.json`). It only writes. What the
 * data may be is for the schemas to say, before it comes here.
 * @typedef {import('@weerax/schemas').WexWebsiteNode} Node
 * @typedef {import('@weerax/schemas').WexWebsitePart} Part
 * @typedef {import('@weerax/schemas').WexWebsiteFoundation} Foundation
 */

/** @param {string} value */
const escaped = (value) => value.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** @param {Node} node @returns {string} */
function html(node) {
  if (typeof node === 'string') return escaped(node);
  const attributes = Object.entries(node.attributes).map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${escaped(value)}"`)).join('');
  return `<${node.tag}${attributes}>${node.tag === 'img' ? '' : `${node.children.map(html).join('')}</${node.tag}>`}`;
}

/** @param {Record<string, string>} set */
const stated = (set) => Object.entries(set).map(([name, value]) => `${name}: ${value};`).join(' ');

/** Each device's rules in its media query; one with none is left out. @param {(device: string) => string[]} rulesFor */
const perDevice = (rulesFor) => WEBSITE_DEVICES.map(([device, when]) => {
  const rules = rulesFor(device);
  return rules.length ? `@media ${when} {\n${rules.join('\n')}\n}\n` : '';
}).join('');

/** @param {Pick<Part, 'root' | 'values'>} part @returns {{ html: string, css: string }} */
export function writeWebsitePart({ root, values }) {
  // An element is stated three times to count for more than the default each has in the rules.
  const css = perDevice((device) => values.filter((each) => each.device === device)
    .map(({ element, set }) => `${`[data-wex-id="${element}"]`.repeat(3)} { ${stated(set)} }`));
  return { html: html(root), css };
}

/** @param {Pick<Foundation, 'values' | 'inks'>} foundation */
export function writeWebsiteFoundation({ values, inks }) {
  const everywhere = values.find(({ device }) => device === 'all');
  return (everywhere ? `:root { ${stated(everywhere.set)} }\n` : '') + perDevice((device) => [
    ...values.filter((each) => each.device === device).map(({ set }) => `:root { ${stated(set)} }`),
    ...inks.map(({ background, ink }) => `[data-wex-element][${websiteAttribute(/** @type {'desktop'} */ (device), 'background')}="${background}"] { --wex-template-ink: var(--wex-color-${ink}); }`),
  ]);
}
