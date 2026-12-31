// Fixture and test only: a stand-in host for Connections over a Storage-like object. Not part of the Studio build.

const KEY = 'wex-fixture-connections';
/** @typedef {import('@weerax/schemas').WexConnections} Connections */
/** @typedef {import('@weerax/schemas').WexConnection} Connection */

/** @type {import('@weerax/schemas').WexConnectionAbout} */
const ABOUT = {
  provider: 'WEX, the maker of this Studio.',
  purpose: 'A Header that stays on screen while a page is scrolled, and a menu that fills the screen.',
  resources: 'One script from the Studio release this website already uses. The website checks it and serves its own copy.',
  runs: 'In the visitor\'s browser, on public pages that show a published Header or Footer.',
  permissions: 'It reads and moves the Header, the menus and the scroll position. It runs as a trusted script of this website and is not shut off from the rest of the page. It is given no keys.',
  ifApproved: 'Templates that need it can be published, and the pages that show them load it. Later releases that keep to this description do not ask again.',
  ifDeclined: 'Everything else works as before. A Header that needs it can be saved but not published, and one already published stands still.',
};

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {{ state?: string, draws?: string[] }} [options] `state`: `ask` (at first), `approved`, `declined`, `waiting`, `unavailable`, `reader` (may not
 *   decide), `changed` (each decision comes too late), `fail` (nothing can be read) or `empty`. `draws`: the template adapter's `websiteDraws`, changed in place.
 */
export function createTestConnectionAdapter(storage, { state = 'ask', draws } = {}) {
  /** @returns {{ revision: number, is: 'approved' | 'declined' | null, at: string }} */
  const held = () => JSON.parse(storage.getItem(KEY) ?? 'null') ?? { revision: 0, is: state === 'approved' || state === 'waiting' ? 'approved' : state === 'declined' ? 'declined' : null, at: '2026-12-31T00:00:00+00:00' };
  const offer = () => `offer-${held().revision}`;
  /** @returns {Connections} */
  const now = () => {
    if (state === 'fail') throw new Error('The stored approval could not be read.');
    if (state === 'empty') return { mayDecide: true, connections: [] };
    const { is, at } = held();
    const lost = state === 'waiting' || state === 'unavailable';
    /** @type {Connection} */
    const scroll = {
      id: 'scroll', name: 'Moving Header and full screen menu', about: ABOUT,
      status: is === 'approved' ? (lost ? 'waiting' : 'active') : lost ? 'unavailable' : is ?? 'ask',
      reason: lost ? 'This website\'s copy is missing or failed its check. Opening the Studio again tries to copy it.' : null,
      decision: is ? { is, by: 'Fixture', at } : null, offer: offer(),
    };
    const place = draws?.indexOf('scroll') ?? -1;
    if (draws && scroll.status === 'active' && place < 0) draws.push('scroll');
    if (draws && scroll.status !== 'active' && place >= 0) draws.splice(place, 1);
    return { mayDecide: state !== 'reader', connections: [scroll, ...(state === 'unavailable'
      ? [{ id: null, name: 'studio-example.js', about: null, status: /** @type {const} */ ('unavailable'), reason: 'This website does not know this part of the Studio release, so it does not use it.', decision: null, offer: null }] : [])] };
  };
  return {
    async load() { return now(); },
    /** @param {string} id @param {'approved' | 'declined'} decision @param {string} shown */
    async decide(id, decision, shown) {
      if (state === 'reader') throw new Error('Only an administrator of this website can decide this.');
      if (id !== 'scroll') throw new Error('This website has no such connection.');
      if (state === 'changed' || shown !== offer()) {
        storage.setItem(KEY, JSON.stringify({ ...held(), revision: held().revision + 1 }));
        throw new Error('This was changed since you opened it. Look at it again, then decide.');
      }
      storage.setItem(KEY, JSON.stringify({ revision: held().revision + 1, is: decision, at: new Date().toISOString() }));
      return now();
    },
  };
}
