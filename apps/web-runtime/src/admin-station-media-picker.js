import { WEX_TEMPLATE_ALT_MAX } from '@weerax/schemas';
import { ADMIN_MEDIA_PICK_EVENT, imageFieldImages, setImageFieldImages } from './admin-station-image-field.js';
import { createMediaBrowser } from './admin-station-media-browser.js';
import { button, element } from './admin-station-media-parts.js';
import { showStoredMedia } from './admin-station-media-shown.js';
import { mediaAdapterFor, mediaProblem } from './admin-station-media-state.js';

/**
 * Chooses from the media library (ADR 0067): one picker for every field that shows a file. Choosing changes nothing in the library and shows nothing to
 * anyone: whoever asked gets the address that the file has for good, and it is public once the host publishes a record with it.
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
  const note = element(document, 'p', 'wex-admin-template-question__text wex-type-body-small-regular', 'What you choose stays private until you publish it.');
  note.setAttribute('role', 'status');
  const cancel = button(document, 'neutral', 'Cancel');
  const send = button(document, 'primary', 'Choose');
  send.disabled = true;
  /** @type {readonly MediaAsset[]} */
  let chosen = [];
  /** Until the host says that it can, nothing is chosen: it would never be there for visitors. */
  let stores = false;
  const draw = () => { send.disabled = !stores || !chosen.length; };
  const browser = createMediaBrowser(document, adapter, { kinds, pick: { multiple, changed: (now) => { chosen = now; draw(); } } });
  const actions = element(document, 'div', 'wex-admin-template-question__actions wex-admin-media-picker__actions');
  actions.append(cancel, send);
  body.append(title, browser.element, note, actions);
  dialog.append(body);

  void adapter.open().then((library) => {
    stores = library.stores;
    if (!stores) note.textContent = 'This website cannot use files of the media library yet. Nothing can be chosen.';
    draw();
  }, (cause) => { note.textContent = mediaProblem(cause); });

  const close = () => { dialog.close(); dialog.remove(); if (from.isConnected) from.focus(); done?.(); };
  cancel.addEventListener('click', close);
  // What is behind it closes at a click or Escape outside of it, and this is not outside.
  for (const name of ['click', 'pointerdown', 'keydown']) dialog.addEventListener(name, (event) => event.stopPropagation());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', (event) => { if (event.target === dialog) { event.preventDefault(); close(); } });
  send.addEventListener('click', () => {
    if (send.disabled) return;
    const problem = choose(chosen.map(({ id, reference, alt, kind }) => ({ id, src: reference, alt, kind })));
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
  const adapter = mediaAdapterFor(shell);
  if (!adapter) return;
  showStoredMedia(shell.ownerDocument, adapter);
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
