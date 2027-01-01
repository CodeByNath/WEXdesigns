// Fixture and test only: a stand-in host for the website settings over a Storage-like object. Not part of the Studio build.

const KEY = 'wex-fixture-website-settings';
/** @typedef {import('@weerax/schemas').WexWebsiteSettings} Settings */

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {{ state?: string, wait?: number }} [options] `state`: `ready` (at first; all on, as a website is before anyone chose), `reader` (may not change),
 *   `partly` (two of them not available), `changed` (each change comes too late), `refuse` (nothing is stored), `ignore` (says yes and changes nothing),
 *   `later` (has one of a later Studio) or `fail` (nothing can be read)
 */
export function createTestWebsiteSettingsAdapter(storage, { state = 'ready', wait = 0 } = {}) {
  /** @returns {{ revision: number, values: Record<string, boolean> }} */
  const held = () => JSON.parse(storage.getItem(KEY) ?? 'null') ?? { revision: 1, values: { 'admin-bar': true, 'page-title': true, 'exit-link': true } };
  const pause = () => new Promise((resolve) => { setTimeout(resolve, wait); });
  /** @returns {Settings} */
  const now = () => {
    if (state === 'fail') throw new Error('The website gave no answer.');
    const { revision, values } = held();
    const settings = Object.entries(values).map(([id, value]) => ({ id, value: /** @type {boolean | null} */ (value), reason: /** @type {string | null} */ (null) }));
    if (state === 'partly') settings.splice(1, 2, { id: 'page-title', value: null, reason: 'This theme prints its own titles.' });
    if (state === 'later') settings.push({ id: 'of-a-later-studio', value: true, reason: null });
    return { platform: 'WordPress', mayChange: state !== 'reader', revision: `state-${revision}`, settings };
  };
  return {
    async load() { await pause(); return now(); },
    /** @param {string} id @param {boolean} value @param {string} revision */
    async save(id, value, revision) {
      await pause();
      const { revision: count, values } = held();
      if (state === 'reader') throw new Error('Only an administrator of this website can change this.');
      if (state === 'refuse') throw new Error('The website could not store this.');
      if (state === 'ignore') return now();
      if (!(id in values)) throw new Error('This website has no such setting.');
      if (state === 'changed' || revision !== `state-${count}`) {
        storage.setItem(KEY, JSON.stringify({ revision: count + 1, values }));
        throw new Error('The settings were changed since you opened them. Look at them again.');
      }
      storage.setItem(KEY, JSON.stringify({ revision: count + 1, values: { ...values, [id]: value } }));
      return now();
    },
  };
}
