import { WEX_WEBSITE_FOUNDATION_SCHEMA, WEX_WEBSITE_PART_SCHEMA, WEX_WEBSITE_VERSION_BYTES_MAX, WexWebsiteFoundationSchema, WexWebsitePartSchema } from '@weerax/schemas';
import { drawBusinessFoundation, drawTemplate } from './render-template.js';

/**
 * What goes with a record when it is published (ADR 0051): its exact JSON text, and the website version made from that text and no
 * other, which names it by its digest. A host stores both or neither, and refuses a version that names another record.
 */

/** @param {string} text */
const bytesOf = (text) => new TextEncoder().encode(text);

/** @param {string} text the record's exact JSON text */
export async function recordDigest(text) {
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytesOf(text)));
  return `sha256-${[...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/** @template T @param {T} version */
function bounded(version) {
  if (bytesOf(JSON.stringify(version)).length > WEX_WEBSITE_VERSION_BYTES_MAX) throw new Error('The website version is too large.');
  return version;
}

/** @param {import('@weerax/schemas').WexTemplateConfiguration} template @param {import('../business-logo.js').Picture | null} [logo] the business's */
export async function templateForWebsite(template, logo = null) {
  const record = JSON.stringify(template);
  const part = WexWebsitePartSchema.parse({ schema: WEX_WEBSITE_PART_SCHEMA, template: template.id, record: await recordDigest(record), ...drawTemplate(JSON.parse(record), { logo }) });
  return { record, part: bounded(part) };
}

/** @param {import('@weerax/schemas').WexFoundationProfile} profile */
export async function foundationForWebsite(profile) {
  const record = JSON.stringify(profile);
  const foundation = WexWebsiteFoundationSchema.parse({ schema: WEX_WEBSITE_FOUNDATION_SCHEMA, record: await recordDigest(record), ...drawBusinessFoundation(JSON.parse(record)) });
  return { record, foundation: bounded(foundation) };
}
