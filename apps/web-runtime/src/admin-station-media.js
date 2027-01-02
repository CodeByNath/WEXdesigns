import { WEX_MEDIA_LIMITS } from '@weerax/schemas';
import { createMediaBrowser } from './admin-station-media-browser.js';
import { button, createMediaPreview, element, factsOf, folderChoices, NO_FOLDER } from './admin-station-media-parts.js';
import { MEDIA_OWNER, mediaAdapterFor, mediaProblem } from './admin-station-media-state.js';
import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createSmallSelect, createTextBox } from './admin-station-property-controls.js';

/**
 * Site, Media (ADR 0067): the page with the library, and the Modal that shows one file in full with its words.
 * @typedef {import('./admin-station-media-state.js').MediaAsset} MediaAsset
 * @typedef {{ name: string, alt: string, note: string, folder: string | null }} Words
 */
const KIND_WORDS = Object.freeze({ image: 'Image', video: 'Video', document: 'Document' });

/** @param {MediaAsset} asset @returns {Words} */
const wordsOf = ({ name, alt, note, folder }) => ({ name, alt, note, folder });

/**
 * @param {HTMLElement} shell @param {MediaAsset} first @param {HTMLElement} from
 * @param {{ folders: () => readonly import('./admin-station-media-state.js').MediaFolder[], refresh: () => Promise<void>, focusOn: (id: string) => void }} browser @param {Map<string, Words>} drafts what was typed and not saved
 */
function openAsset(shell, first, from, browser, drafts) {
  const adapter = mediaAdapterFor(shell);
  if (!adapter) return;
  const document = shell.ownerDocument;
  let asset = first;
  let words = drafts.get(asset.id) ?? wordsOf(asset);
  const body = element(document, 'div', 'wex-admin-connection wex-admin-media-asset');
  const message = element(document, 'p', 'wex-admin-connection__words wex-type-navigation-small-semibold');
  message.setAttribute('role', 'status');
  const preview = element(document, 'div', 'wex-admin-media-asset__preview');
  preview.append(createMediaPreview(document, asset, true));
  const fields = element(document, 'div', 'wex-admin-connection__facts');
  const facts = element(document, 'dl', 'wex-admin-connection__parts');
  body.append(message, preview, fields, facts);
  const choices = element(document, 'div', 'wex-admin-shell__drawer-footer-actions');
  let busy = false;
  const isChanged = () => JSON.stringify(words) !== JSON.stringify(wordsOf(asset));

  /** @param {Partial<Words>} next */
  const type = (next) => {
    words = { ...words, ...next };
    if (isChanged()) drafts.set(asset.id, words); else drafts.delete(asset.id);
    drawChoices();
  };
  function drawFields() {
    const folder = element(document, 'div', 'wex-admin-property-text');
    folder.append(element(document, 'span', 'wex-admin-property-text__name wex-type-body-small-regular', 'Folder'),
      createSmallSelect(document, 'Folder', folderChoices(browser.folders()), words.folder ?? NO_FOLDER, (code) => { type({ folder: code === NO_FOLDER ? null : code }); drawFields(); }));
    fields.replaceChildren(
      createTextBox(document, { label: 'Name', value: words.name, maxLength: WEX_MEDIA_LIMITS.name, onType: (name) => type({ name }), onTyped: () => {} }),
      ...(asset.kind === 'image' ? [createTextBox(document, { label: 'Alt text', value: words.alt, placeholder: 'What is in the picture', maxLength: WEX_MEDIA_LIMITS.alt, lines: 2, onType: (alt) => type({ alt }), onTyped: () => {} })] : []),
      createTextBox(document, { label: 'Note', value: words.note, placeholder: 'Only for you and your team', maxLength: WEX_MEDIA_LIMITS.note, lines: 2, onType: (note) => type({ note }), onTyped: () => {} }),
      folder,
    );
  }
  function drawFacts() {
    /** @type {Array<[string, string | HTMLElement]>} */
    const said = [['Kind', [KIND_WORDS[asset.kind], ...factsOf(asset)].join(', ')],
      ['Who can see it', asset.public ? (asset.binned ? 'Anyone who has its address, also while it is in the Bin. Make it private to stop that.' : 'Anyone, as it is on your website or was made public.') : 'Only who is signed in to this Studio.']];
    const link = document.createElement('a');
    link.href = asset.address ?? asset.preview;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = asset.address ?? 'Open the file';
    said.push([asset.address ? 'Address' : 'File', link]);
    facts.replaceChildren(...said.map(([name, what]) => {
      const part = element(document, 'div', 'wex-admin-connection__part');
      const value = element(document, 'dd', 'wex-type-body-small-regular');
      value.append(what);
      part.append(element(document, 'dt', 'wex-type-navigation-small-semibold', name), value);
      return part;
    }));
  }
  function drawChoices() {
    const turn = button(document, 'neutral', asset.public ? 'Make private' : 'Make public');
    const save = button(document, 'primary', 'Save');
    // From the Bin it can be made private, and not public.
    turn.disabled = busy || Boolean(asset.binned && !asset.public);
    save.disabled = busy || !isChanged() || !words.name.trim();
    turn.addEventListener('click', () => { void run(() => (asset.public ? adapter?.unpublish(asset.id) : adapter?.publish(asset.id)), 'Done.'); });
    save.addEventListener('click', () => { void run(async () => { const saved = await adapter?.change(asset.id, asset.revision, words); drafts.delete(asset.id); return saved; }, 'Saved.', true); });
    choices.replaceChildren(turn, save);
  }
  /** @param {() => Promise<MediaAsset | undefined> | undefined} work @param {string} done @param {boolean} [isSaved] what was typed is stored by it */
  async function run(work, done, isSaved = false) {
    if (busy) return;
    busy = true;
    message.textContent = 'Saving…';
    drawChoices();
    try {
      const now = await work();
      if (now) {
        asset = now;
        if (isSaved) { words = wordsOf(asset); drawFields(); }
      }
      message.textContent = done;
    } catch (cause) {
      message.textContent = mediaProblem(cause);
    }
    busy = false;
    drawFacts();
    drawChoices();
    /** @type {HTMLElement | null} */ (choices.querySelector('button:not(:disabled)'))?.focus();
    void browser.refresh();
  }
  const modal = openAdminModalEditor(shell, {
    // The cards were drawn anew by what was saved here.
    onClose: () => { if (!from.isConnected) browser.focusOn(asset.id); },
    owner: `${MEDIA_OWNER}-${asset.id}`, label: asset.name, icon: 'photo', body, trigger: from, choices, action: element(document, 'span', ''),
    actions: { state: () => ({ dirty: false, publishable: false, saveable: false, canUndo: false }), undo: () => {}, menu: () => [], run: () => {} },
  });
  if (!modal) return;
  drawFields();
  drawFacts();
  drawChoices();
  if (drafts.has(asset.id)) message.textContent = 'This has changes that are not saved.';
}

/** @param {HTMLElement} shell */
export function mountMediaBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  const adapter = mediaAdapterFor(shell);
  if (!(main instanceof HTMLElement) || !adapter) return;
  const document = shell.ownerDocument;
  /** @type {Map<string, Words>} */
  const drafts = new Map();
  const page = element(document, 'div', 'wex-admin-connections');
  const module = element(document, 'section', 'wex-admin-overview wex-admin-media-page');
  // The Header says Media already; the library's own heading is the folder that is shown.
  module.setAttribute('aria-label', 'Media');
  const browser = createMediaBrowser(document, adapter, { open: (asset, from) => openAsset(shell, asset, from, browser, drafts) });
  module.append(browser.element);
  page.append(module);
  main.replaceChildren(page);
}
export { MEDIA_OWNER };
