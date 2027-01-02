import { WEX_TEMPLATE_ALT_MAX } from '@weerax/schemas';
import { ADMIN_MEDIA_PICK_EVENT, imageFieldImages, setImageFieldImages } from './admin-station-image-field.js';
import { createMediaBrowser } from './admin-station-media-browser.js';
import { button, element } from './admin-station-media-parts.js';
import { mediaAdapterFor, mediaProblem } from './admin-station-media-state.js';

/**
 * Chooses from the media library (ADR 0067): one picker for every field that shows a file. What is chosen is made public first, as it is for the
 * website, and is then known to whoever asked by its address, which stays the same for good.
 * @typedef {import('./admin-station-media-state.js').MediaAsset} MediaAsset
 * @typedef {{ id: string, src: string, alt: string, kind: import('./admin-station-media-state.js').MediaKind }} PickedMedia
 */

/**
 * Opens over whatever is there; everything behind it waits and is as it was.
 * @param {HTMLElement} shell
 * @param {{ kinds?: readonly import('./admin-station-media-state.js').MediaKind[], multiple?: boolean, from: HTMLElement, choose: (picked: PickedMedia[]) => string | void, done?: () => void }} options
 *   `choose` may give back why it cannot use them; `done` follows when it is closed, whichever way
 */
export function openMediaPicker(shell, { kinds = ['image'], multiple = false, from, choose, done }) {
  const adapter = mediaAdapterFor(shell);
  if (!adapter) return false;
  const document = shell.ownerDocument;
  const what = kinds.length > 1 ? 'media' : `${kinds[0]}${multiple ? 's' : ''}`;
  const dialog = document.createElement('dialog');
  dialog.className = 'wex-admin-template-question wex-admin-media-picker';
  dialog.setAttribute('aria-label', `Choose ${what}`);
  const body = element(document, 'div', 'wex-admin-media-picker__body');
  const title = element(document, 'h2', 'wex-admin-template-question__title wex-component-title', `Choose ${what}`);
  const note = element(document, 'p', 'wex-admin-template-question__text wex-type-body-small-regular', 'What you choose can be seen by anyone on your website.');
  note.setAttribute('role', 'status');
  const cancel = button(document, 'neutral', 'Cancel');
  const send = button(document, 'primary', 'Choose');
  send.disabled = true;
  /** @type {readonly MediaAsset[]} */
  let chosen = [];
  const browser = createMediaBrowser(document, adapter, { kinds, pick: { multiple, changed: (now) => { chosen = now; send.disabled = !now.length; } } });
  const actions = element(document, 'div', 'wex-admin-template-question__actions wex-admin-media-picker__actions');
  actions.append(cancel, send);
  body.append(title, browser.element, note, actions);
  dialog.append(body);

  let busy = false;
  const close = () => { dialog.close(); dialog.remove(); if (from.isConnected) from.focus(); done?.(); };
  const leave = () => { if (!busy) close(); };
  cancel.addEventListener('click', leave);
  // What is behind it closes at a click or Escape outside of it, and this is not outside.
  for (const name of ['click', 'pointerdown', 'keydown']) dialog.addEventListener(name, (event) => event.stopPropagation());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) leave(); });
  dialog.addEventListener('cancel', (event) => { if (event.target === dialog) { event.preventDefault(); leave(); } });
  send.addEventListener('click', async () => {
    if (busy || !chosen.length) return;
    busy = true;
    send.disabled = cancel.disabled = true;
    note.textContent = 'One moment…';
    /** @type {string | void} */
    let problem;
    try {
      /** @type {PickedMedia[]} */
      const picked = [];
      for (const { id } of chosen) {
        const { address, alt, kind } = await adapter.publish(id);
        if (address) picked.push({ id, src: address, alt, kind });
      }
      problem = choose(picked);
    } catch (cause) {
      problem = mediaProblem(cause);
    }
    busy = false;
    send.disabled = cancel.disabled = false;
    if (problem) { note.textContent = problem; cancel.focus(); return; }
    close();
  });
  // In the Modal, whose tokens it takes and whose outside click it is then no part of.
  (from.closest('.wex-admin-modal__surface') ?? shell).append(dialog);
  dialog.showModal();
  browser.focus();
  return true;
}

/**
 * Every image field of the Studio opens the picker in place of the device's own chooser, where the host has a library. The fields are as they were:
 * this is the answer that they have always asked their host for.
 * @param {HTMLElement} shell
 */
export function answerMediaPicks(shell) {
  if (!mediaAdapterFor(shell)) return;
  shell.addEventListener(ADMIN_MEDIA_PICK_EVENT, (event) => {
    const field = event.target;
    // A host that answered by itself has done so.
    if (!(event instanceof CustomEvent) || event.defaultPrevented || !(field instanceof HTMLElement)) return;
    event.preventDefault();
    const { multiple = false, choose: give } = event.detail;
    const place = field.parentElement;
    openMediaPicker(shell, {
      multiple, from: /** @type {HTMLElement} */ (field.querySelector('[data-image-add]') ?? field),
      choose: (picked) => {
        const images = picked.map(({ src, alt }) => ({ src, alt: alt.slice(0, WEX_TEMPLATE_ALT_MAX) }));
        // A template keeps the picture itself; any other field is given it and says that it changed.
        if (typeof give === 'function') return give(images[0]) ? undefined : 'This cannot be used here. A template takes pictures from an https address only.';
        setImageFieldImages(field, multiple ? [...imageFieldImages(field), ...images] : images.slice(0, 1));
        field.dispatchEvent(new Event('input', { bubbles: true }));
      },
      // The template's field is drawn anew with its picture.
      done: () => { if (!field.isConnected) /** @type {HTMLElement | null | undefined} */ (place?.querySelector('[data-image-add]'))?.focus(); },
    });
  });
}
