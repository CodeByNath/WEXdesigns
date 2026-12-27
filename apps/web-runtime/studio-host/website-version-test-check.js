// Fixture and test only: what a host does with a published record and its website version before it stores the two (ADR 0051,
// docs/integration/qsd-website-delivery.md). Not part of the Studio build.
import { WEX_WEBSITE_VERSION_BYTES_MAX, WexWebsiteFoundationSchema, WexWebsitePartSchema } from '@weerax/schemas';
import { recordDigest } from '../src/website/website-version.js';

/** @param {string} reason */
const refuse = (reason) => { throw new Error(`Refused: ${reason}`); };

/**
 * Throws unless `text`, the version's JSON text, is valid, small enough and made from exactly `record`, another JSON text.
 * @param {'part' | 'foundation'} kind @param {string} record @param {string} text
 */
export async function checkWebsiteVersion(kind, record, text) {
  if (new TextEncoder().encode(text).length > WEX_WEBSITE_VERSION_BYTES_MAX) refuse('too large');
  const version = (kind === 'part' ? WexWebsitePartSchema : WexWebsiteFoundationSchema).parse(JSON.parse(text));
  if (version.record !== await recordDigest(record)) refuse('made from another record');
  if ('template' in version && version.template !== JSON.parse(record).id) refuse('made for another template');
  return version;
}

/**
 * Checks a Publish and gives the two texts to store together. Without a website version it is an older Studio's: refused where one is
 * stored, which would then show what is no longer published; accepted where none is.
 * @param {'part' | 'foundation'} kind @param {unknown} published @param {{ record: string } & Record<string, unknown> | undefined} website
 * @param {boolean} stored whether the slot has a website version now
 */
export async function checkPublish(kind, published, website, stored) {
  if (!website) return stored ? refuse('an older Studio cannot publish over a website version') : { record: JSON.stringify(published), version: null };
  const version = JSON.stringify(website[kind]);
  await checkWebsiteVersion(kind, website.record, version);
  return { record: website.record, version };
}
