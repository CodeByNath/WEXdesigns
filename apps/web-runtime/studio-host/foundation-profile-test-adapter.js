// Fixture and test only: a Foundation profile adapter over a Storage-like object. Not part of the Studio build.
import { checkPublish } from './website-version-test-check.js';

const KEY = 'wex-fixture-foundation-profile';
const PUBLISHED_KEY = `${KEY}-published`;
const WEBSITE_KEY = `${KEY}-website`;

/** @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {{ fail?: boolean, website?: boolean }} [options] `website`: takes website versions */
export function createTestFoundationProfileAdapter(storage, { fail = false, website = false } = {}) {
  let revision = 0;
  const read = (/** @type {string} */ key) => { const stored = storage.getItem(key); return stored ? JSON.parse(stored) : null; };
  /** Stores the texts together, or none. @param {Record<string, string>} texts */
  const write = (texts) => {
    if (fail) throw new Error('Fixture storage rejected the save.');
    for (const [key, text] of Object.entries(texts)) storage.setItem(key, text);
    revision += 1;
    return { persisted: /** @type {const} */ (true), revision };
  };
  return {
    async load() { return { profile: read(KEY), published: read(PUBLISHED_KEY) }; },
    /** @param {unknown} profile */
    async save(profile) { return write({ [KEY]: JSON.stringify(profile) }); },
    /** @param {unknown} profile @param {{ record: string, foundation: unknown }} [version] */
    async publish(profile, version) {
      if (!website) return write({ [PUBLISHED_KEY]: JSON.stringify(profile) });
      const checked = await checkPublish('foundation', profile, version, read(WEBSITE_KEY) !== null);
      return write({ [PUBLISHED_KEY]: checked.record, [WEBSITE_KEY]: checked.version ?? 'null' });
    },
    ...(website ? { async website() { const held = read(WEBSITE_KEY); return held && { contract: held.schema }; } } : {}),
  };
}

/** What a website reads: the published Foundation's website version, or null. @param {Pick<Storage, 'getItem'>} storage */
export const publishedTestFoundation = (storage) => JSON.parse(storage.getItem(WEBSITE_KEY) ?? 'null');
