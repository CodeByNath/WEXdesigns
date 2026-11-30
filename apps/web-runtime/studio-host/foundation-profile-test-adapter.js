// Fixture and test only: a Foundation profile adapter over a Storage-like object. Not part of the Studio build.
const KEY = 'wex-fixture-foundation-profile';
const PUBLISHED_KEY = `${KEY}-published`;

/** @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {{ fail?: boolean }} [options] */
export function createTestFoundationProfileAdapter(storage, { fail = false } = {}) {
  let revision = 0;
  const read = (/** @type {string} */ key) => { const stored = storage.getItem(key); return stored ? JSON.parse(stored) : null; };
  /** @param {string} key @param {unknown} profile */
  const write = (key, profile) => {
    if (fail) throw new Error('Fixture storage rejected the save.');
    storage.setItem(key, JSON.stringify(profile));
    revision += 1;
    return { persisted: /** @type {const} */ (true), revision };
  };
  return {
    async load() { return { profile: read(KEY), published: read(PUBLISHED_KEY) }; },
    /** @param {unknown} profile */
    async save(profile) { return write(KEY, profile); },
    /** @param {unknown} profile */
    async publish(profile) { return write(PUBLISHED_KEY, profile); },
  };
}
