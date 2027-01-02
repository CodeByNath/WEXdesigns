import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateActions } from './admin-station-template-actions.js';
import { foldersInOrder, sizeWords } from './admin-station-media-state.js';

/**
 * What the media library is drawn with (ADR 0067). All of it is WEX's own: the template card, its three dots menu and the fields in it.
 * @typedef {import('./admin-station-media-state.js').MediaAsset} MediaAsset
 * @typedef {import('./admin-station-media-state.js').MediaFolder} MediaFolder
 */
export const KIND_ICONS = Object.freeze(/** @type {const} */ ({ image: 'photo', video: 'tv', document: 'document' }));
/** Where what is in no folder is. */
export const NO_FOLDER = 'top';

/** @param {Document} document @param {string} tag @param {string} className @param {string} [text] */
export function element(document, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** @param {Document} document @param {string} tone @param {string} label @param {import('./admin-station-system-icons.js').SystemIconName} [icon] */
export function button(document, tone, label, icon) {
  const node = /** @type {HTMLButtonElement} */ (element(document, 'button', `wex-button wex-button--small wex-button--${tone}`));
  node.type = 'button';
  node.append(...(icon ? [createSystemIcon(document, icon)] : []), label);
  return node;
}

/** The asset itself, as far as a picture goes. @param {Document} document @param {MediaAsset} asset @param {boolean} [plays] with the controls of a video */
export function createMediaPreview(document, asset, plays = false) {
  if (asset.kind === 'image') {
    const image = document.createElement('img');
    image.src = asset.preview;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.draggable = false;
    return image;
  }
  if (asset.kind === 'video') {
    const video = document.createElement('video');
    video.src = asset.preview;
    video.preload = 'metadata';
    video.muted = !plays;
    video.controls = plays;
    video.playsInline = true;
    return video;
  }
  return createSystemIcon(document, KIND_ICONS.document);
}

/** @param {MediaAsset} asset */
export const factsOf = (asset) => [
  ...(asset.width && asset.height ? [`${asset.width} × ${asset.height}`] : []),
  sizeWords(asset.size),
  new Date(asset.added).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }),
];

/** @param {readonly MediaFolder[]} folders as choices, each with the names it is in */
export function folderChoices(folders) {
  /** @type {Map<string, string>} */
  const paths = new Map();
  return [{ code: NO_FOLDER, name: 'No folder' }, ...foldersInOrder(folders).map(({ id, name, parent }) => {
    const path = parent === null ? name : `${paths.get(parent)} / ${name}`;
    paths.set(id, path);
    return { code: id, name: path };
  })];
}

/** Where something goes, with a button: in a three dots menu, as the name's form there. @param {Document} document @param {readonly MediaFolder[]} folders
 * @param {string | null} now @param {(folder: string | null) => Promise<string | void>} submit gives back words to show, when it could not be done */
export function createMoveForm(document, folders, now, submit) {
  const form = element(document, 'div', 'wex-admin-template-add__panel');
  const box = element(document, 'label', 'wex-search-input wex-search-input--small');
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Folder');
  for (const { code, name } of folderChoices(folders)) {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = name;
    option.selected = code === (now ?? NO_FOLDER);
    select.append(option);
  }
  box.append(select);
  const move = button(document, 'neutral', 'Move');
  const note = element(document, 'p', 'wex-admin-template-shelf__note wex-type-body-small-regular');
  note.setAttribute('role', 'status');
  note.hidden = true;
  move.addEventListener('click', async () => {
    move.disabled = true;
    const problem = await submit(select.value === NO_FOLDER ? null : select.value);
    note.hidden = !problem;
    note.textContent = problem ?? '';
    move.disabled = false;
  });
  form.append(box, move, note);
  return { element: form, focus: () => select.focus() };
}

/**
 * One asset: its name with its three dots, then itself. In a picker it is a choice, and pressed when chosen.
 * @param {Document} document @param {MediaAsset} asset
 * @param {{ actions: readonly import('./admin-station-template-actions.js').TemplateAction[], chosen: boolean | null, press: (button: HTMLButtonElement) => void }} given `chosen` is null where nothing is chosen
 */
export function createMediaCard(document, asset, { actions, chosen, press }) {
  const item = element(document, 'li', 'wex-admin-template-card wex-admin-media-card');
  item.dataset.mediaAsset = asset.id;
  const head = element(document, 'div', 'wex-admin-template-card__head');
  const about = element(document, 'div', 'wex-admin-template-card__about');
  const state = element(document, 'span', 'wex-admin-template-card__state');
  state.toggleAttribute('data-published', asset.public);
  state.setAttribute('role', 'img');
  state.title = asset.public ? (asset.binned ? 'Still public' : 'Public') : 'Private';
  state.setAttribute('aria-label', state.title);
  const name = element(document, 'span', 'wex-admin-template-card__title wex-admin-media-card__name wex-type-navigation-small-semibold', asset.name);
  name.title = asset.name;
  const facts = element(document, 'span', 'wex-admin-template-card__fact wex-admin-media-card__facts wex-type-body-small-regular', [...(asset.binned && asset.public ? ['Still public'] : []), ...factsOf(asset)].join(', '));
  about.append(state, name, facts);
  head.append(about);
  if (actions.length) {
    const holder = element(document, 'div', 'wex-admin-template-card__actions');
    holder.append(createTemplateActions(document, asset.name, actions).element);
    head.append(holder);
  }
  const open = /** @type {HTMLButtonElement} */ (element(document, 'button', 'wex-admin-template-card__open wex-admin-media-card__open'));
  open.type = 'button';
  open.dataset.mediaKind = asset.kind;
  if (chosen === null) open.setAttribute('aria-haspopup', 'dialog');
  else open.setAttribute('aria-pressed', String(chosen));
  open.setAttribute('aria-label', chosen === null ? `Open ${asset.name}` : asset.name);
  open.append(createMediaPreview(document, asset));
  open.addEventListener('click', () => press(open));
  item.append(head, open);
  return item;
}
