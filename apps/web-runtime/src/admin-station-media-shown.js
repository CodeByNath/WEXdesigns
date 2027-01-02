import { wexMediaIn } from '@weerax/schemas';

/**
 * Shows in the Studio what a record has from the media library (ADR 0067). A record keeps the address that the file has for anyone once it is published;
 * until then nobody gets anything there, so the Studio shows it as the person signed in may see it. What is stored is never changed by it.
 * @typedef {import('./admin-station-media-state.js').MediaAdapter} MediaAdapter
 * @typedef {import('./admin-station-media-state.js').MediaAsset} MediaAsset
 */

/** How long an address to look at a file is used, well within the hour that it is good for. */
const KEPT = 30 * 60 * 1000;
const SHOWS = ':is(img, video, source)[src*="/wex-media/"]';

/** What is shown in place of what. @type {WeakMap<Element, { reference: string, shown: string | null }>} */
const shownIn = new WeakMap();

/** The address that a picture was given, whatever it is shown from. @param {Element} picture */
export function sourceOf(picture) {
  const src = picture.getAttribute('src');
  const held = shownIn.get(picture);
  return held && held.shown === src ? held.reference : src;
}

/** @typedef {{ find: (address: string) => Promise<MediaAsset | null>, watch: (root: Node) => () => void }} StoredMedia */
/** @type {WeakMap<Document, StoredMedia>} */
const ofDocument = new WeakMap();

/** @param {MediaAdapter} adapter @param {() => number} [now] @returns {StoredMedia} */
export function createStoredMedia(adapter, now = Date.now) {
  /** @type {Map<string, { until: number, asset: Promise<MediaAsset | null> }>} */
  const asked = new Map();
  /** The file that an address is of, or null when the library does not have it. Rejects when that cannot be told. @param {string} address */
  const find = (address) => {
    const id = wexMediaIn(address)?.id;
    if (!id) return Promise.resolve(null);
    const before = asked.get(address);
    if (before && before.until > now()) return before.asset;
    const asset = adapter.get(id).then(
      // The same file in the library of another business is not this one.
      (found) => (found.reference === address ? found : null),
      (cause) => {
        if (cause?.status === 404) return null;
        asked.delete(address);
        throw cause;
      },
    );
    asked.set(address, { until: now() + KEPT, asset });
    return asset;
  };
  /** @param {Element} picture */
  const show = (picture) => {
    const reference = picture.getAttribute('src') ?? '';
    if (!wexMediaIn(reference)) return;
    const held = { reference, shown: /** @type {string | null} */ (null) };
    shownIn.set(picture, held);
    void find(reference).then((asset) => {
      // It may have been given another one since.
      if (!asset || shownIn.get(picture) !== held || picture.getAttribute('src') !== reference) return;
      held.shown = asset.preview;
      picture.setAttribute('src', asset.preview);
    }, () => {});
  };
  return {
    find,
    /** From now on, for everything in `root`. */
    watch(root) {
      const all = () => { for (const picture of /** @type {ParentNode & Node} */ (root).querySelectorAll(SHOWS)) if (shownIn.get(picture)?.reference !== picture.getAttribute('src')) show(picture); };
      const view = (root.ownerDocument ?? /** @type {Document} */ (root)).defaultView;
      const Observer = /** @type {(Window & typeof globalThis) | null} */ (view)?.MutationObserver ?? MutationObserver;
      const observer = new Observer((changes) => {
        // The same address given again is shown again.
        for (const { type, target } of changes) {
          if (type === 'attributes' && target.nodeType === 1 && shownIn.get(/** @type {Element} */ (target))?.reference === /** @type {Element} */ (target).getAttribute('src')) show(/** @type {Element} */ (target));
        }
        all();
      });
      observer.observe(root, { childList: true, subtree: true, attributeFilter: ['src'] });
      all();
      return () => observer.disconnect();
    },
  };
}

/** @param {Document} document @param {MediaAdapter} adapter */
export function showStoredMedia(document, adapter) {
  const stored = createStoredMedia(adapter);
  ofDocument.set(document, stored);
  stored.watch(document);
}

/** @param {Document} document */
export const storedMediaOf = (document) => ofDocument.get(document) ?? null;
