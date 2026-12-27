/** @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template */

/** The same whatever order a host's storage gives the keys back in. @param {unknown} value @returns {string} */
const canonical = (value) => JSON.stringify(value, (_key, held) => (typeof held === 'object' && held !== null && !Array.isArray(held)
  ? Object.fromEntries(Object.entries(held).sort(([a], [b]) => (a < b ? -1 : 1)))
  : held));

/** @param {Template} a @param {Template} b */
export const sameTemplate = (a, b) => canonical(a) === canonical(b);

/** What tells one version of a template from another, whatever the order of its keys. @param {Template} template */
export async function templateDigest(template) {
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(template))));
  return `sha256-${[...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Whether what a business stored is a version WEX published before, untouched by the business, so that WEX's newer one may be shown in its
 * place (ADR 0052). When that cannot be told, it is the business's own. @param {Template} stored @param {Template | null} sent @param {readonly string[]} versions
 */
export async function isEarlierVersion(stored, sent, versions) {
  if (!sent || !versions.length || sameTemplate(stored, sent)) return false;
  return templateDigest(stored).then((digest) => versions.includes(digest), () => false);
}
