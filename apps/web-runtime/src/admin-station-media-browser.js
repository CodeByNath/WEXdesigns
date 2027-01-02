import { createMediaUploads } from './admin-station-media-uploads.js';
import { button, createMediaCard, createMoveForm, element } from './admin-station-media-parts.js';
import { foldersFor, foldersInOrder, mediaProblem } from './admin-station-media-state.js';
import { createChoiceButtons, createSmallSelect } from './admin-station-property-controls.js';
import { createTemplateActions } from './admin-station-template-actions.js';
import { askTemplateQuestion } from './admin-station-template-question.js';
import { createTemplateForm } from './admin-station-template-shelf.js';

/**
 * The media library to look through (ADR 0067), after the Owner's Elementor reference: the folders at the start; search, kind, order, view and Add
 * files on top; the files beside them. The Media page and the picker are both this one.
 * @typedef {import('./admin-station-media-state.js').MediaAdapter} MediaAdapter
 * @typedef {import('./admin-station-media-state.js').MediaAsset} MediaAsset
 * @typedef {import('./admin-station-media-state.js').MediaKind} MediaKind
 */
const ALL = 'all';
const BIN = 'bin';
const KINDS = Object.freeze(/** @type {const} */ ([['image', 'Images'], ['video', 'Videos'], ['document', 'Documents']]));
const ORDERS = Object.freeze([{ code: 'new', name: 'Newest first' }, { code: 'old', name: 'Oldest first' }, { code: 'name', name: 'Name' }, { code: 'size', name: 'Largest first' }]);
const VIEWS = Object.freeze([{ code: 'grid', name: 'Grid', icon: 'table' }, { code: 'list', name: 'List', icon: 'list' }]);
/** After the last letter typed. */
const TYPING = 300;
/** The view stays as it was chosen while the Studio is open. */
let lastView = 'grid';

/**
 * @param {Document} document @param {MediaAdapter} adapter
 * @param {{ open?: (asset: MediaAsset, from: HTMLElement) => void, kinds?: readonly MediaKind[], pick?: { multiple: boolean, changed: (chosen: readonly MediaAsset[]) => void } }} [use]
 *   `open` shows one in full; with `pick` it is chosen instead, there is no Bin and nothing is changed but what is added
 */
export function createMediaBrowser(document, adapter, { open, kinds = KINDS.map(([kind]) => kind), pick } = {}) {
  const root = element(document, 'div', 'wex-admin-media');
  /** @type {import('@weerax/schemas').WexMediaLibrary | null} */
  let library = null;
  let place = ALL;
  let words = '';
  let kind = ALL;
  let order = 'new';
  /** @type {MediaAsset[]} */
  let assets = [];
  let total = 0;
  /** @type {MediaAsset[]} */
  let chosen = [];
  /** Only the answer to what was asked last counts. */
  let asked = 0;

  const places = element(document, 'nav', 'wex-admin-media__places');
  places.setAttribute('aria-label', 'Folders');
  const content = element(document, 'section', 'wex-admin-media__content');
  const head = element(document, 'div', 'wex-admin-media__head');
  const heading = element(document, 'h2', 'wex-component-title wex-admin-media__title', 'All media');
  heading.tabIndex = -1;
  const tools = element(document, 'div', 'wex-admin-media__tools');
  const status = element(document, 'p', 'wex-admin-media__words wex-type-body-small-regular', 'Loading…');
  status.setAttribute('role', 'status');
  const list = element(document, 'ul', 'wex-admin-template-cards wex-admin-media__assets');
  list.setAttribute('aria-label', 'Files');
  const more = button(document, 'neutral', 'Show more');
  more.classList.add('wex-admin-media__more');
  more.hidden = true;
  const uploads = createMediaUploads(document, adapter, kinds, (asset) => { if (pick) choose(asset, true); void refresh(); });
  const add = button(document, 'primary', 'Add files', 'plus');
  add.addEventListener('click', () => uploads.choose(folderNow));

  const mayChange = () => library?.may.includes('change') === true;
  const folderNow = () => (place === ALL || place === BIN ? null : place);
  const folders = () => library?.folders ?? [];
  const placeName = () => (place === ALL ? 'All media' : place === BIN ? 'Bin' : folders().find(({ id }) => id === place)?.name ?? 'All media');

  /** Does one thing to the library, and says so or why not. @param {() => Promise<unknown>} work @param {string} [done] @returns {Promise<string | void>} */
  async function change(work, done = '') {
    try {
      await work();
    } catch (cause) {
      status.textContent = mediaProblem(cause);
      return status.textContent;
    }
    await refresh(done);
  }

  /** @param {MediaAsset} asset @param {boolean} [only] added just now: it is chosen, not turned round */
  function choose(asset, only = false) {
    const isIn = chosen.some(({ id }) => id === asset.id);
    const others = chosen.filter(({ id }) => id !== asset.id);
    chosen = pick?.multiple ? (isIn && !only ? others : [...others, asset]) : (isIn && !only ? [] : [asset]);
    for (const card of list.children) {
      if (card instanceof HTMLElement) card.querySelector('[aria-pressed]')?.setAttribute('aria-pressed', String(chosen.some(({ id }) => id === card.dataset.mediaAsset)));
    }
    pick?.changed(chosen);
  }

  /** @param {MediaAsset} asset @returns {import('./admin-station-template-actions.js').TemplateAction[]} */
  function actionsOf(asset) {
    if (pick || !mayChange()) return [];
    if (asset.binned) {
      return [
        { text: 'Restore', run: () => { void change(() => adapter.restore(asset.id), `${asset.name} is restored.`); } },
        ...(asset.public ? [{ text: 'Make private', run: () => { void change(() => adapter.unpublish(asset.id), `${asset.name} is private, and still in the Bin.`); } }] : []),
        { text: 'Delete for good', disabled: !library?.may.includes('delete'), run: () => askTemplateQuestion(heading, {
          title: `Delete ${asset.name}?`, text: 'It is deleted for good. This cannot be undone.', button: 'Delete',
          submit: async () => { try { await adapter.remove(asset.id); } catch (cause) { return mediaProblem(cause); } }, done: () => { heading.focus(); void refresh(`${asset.name} is deleted.`); },
        }) },
      ];
    }
    return [
      { text: 'Rename', form: () => createTemplateForm(document, { button: 'Save', value: asset.name.replace(/\.[a-z0-9]+$/, ''), submit: (name) => change(() => adapter.change(asset.id, asset.revision, { name })) }) },
      { text: 'Move', form: () => createMoveForm(document, folders(), asset.folder, (folder) => change(() => adapter.change(asset.id, asset.revision, { folder }))) },
      asset.public ? { text: 'Make private', run: () => { void change(() => adapter.unpublish(asset.id), `${asset.name} is private.`); } }
        : { text: 'Make public', run: () => { void change(() => adapter.publish(asset.id), `${asset.name} is public.`); } },
      { text: 'Move to Bin', run: () => {
        if (!asset.public) { void change(() => adapter.bin(asset.id), `${asset.name} is in the Bin.`); return; }
        askTemplateQuestion(heading, {
          title: `Move ${asset.name} to the Bin?`, text: 'It is public, and the Bin does not change that: anyone who has its address still gets it. To stop that, make it private, here or in the Bin.', button: 'Move to Bin',
          submit: async () => { try { await adapter.bin(asset.id); } catch (cause) { return mediaProblem(cause); } }, done: () => { heading.focus(); void refresh(`${asset.name} is in the Bin, and still public.`); },
        });
      } },
    ];
  }

  function drawAssets() {
    const held = document.activeElement?.closest('[data-media-asset]');
    const heldId = held && list.contains(held) ? held.getAttribute('data-media-asset') : null;
    list.replaceChildren(...assets.map((asset) => createMediaCard(document, asset, {
      actions: actionsOf(asset), chosen: pick ? chosen.some(({ id }) => id === asset.id) : null,
      press: (from) => { if (pick) choose(asset); else open?.(asset, from); },
    })));
    // The cards are new ones, so the keyboard stays at the one it was on, or goes to the heading when that is gone.
    if (heldId) /** @type {HTMLElement} */ (list.querySelector(`[data-media-asset="${heldId}"] .wex-admin-media-card__open`) ?? heading).focus();
    list.classList.toggle('wex-admin-template-cards--rows', lastView === 'list');
    more.hidden = assets.length >= total;
  }

  /** @param {string} id @param {string} name @param {number} deep */
  function placeButton(id, name, deep = 0) {
    const item = document.createElement('li');
    const each = button(document, 'subtle', name, id === BIN ? 'trash' : id === ALL ? 'photo' : 'folder');
    each.classList.add('wex-admin-search__filter', 'wex-admin-media__place');
    each.dataset.mediaPlace = id;
    each.dataset.mediaDeep = String(Math.min(deep, 3));
    each.title = name;
    each.setAttribute('aria-pressed', String(id === place));
    each.addEventListener('click', () => { place = id; draw(); void load(); });
    item.append(each);
    return item;
  }

  function drawPlaces() {
    const held = document.activeElement instanceof HTMLElement && places.contains(document.activeElement) ? document.activeElement.dataset.mediaPlace : undefined;
    const all = element(document, 'ul', 'wex-admin-media__folders');
    all.append(placeButton(ALL, 'All media'), ...foldersInOrder(folders()).map(({ id, name, deep }) => placeButton(id, name, deep)), ...(pick ? [] : [placeButton(BIN, 'Bin')]));
    places.replaceChildren(all);
    if (held) /** @type {HTMLElement | null} */ (places.querySelector(`[data-media-place="${held}"]`))?.focus();
  }

  function drawHead() {
    const id = folderNow();
    const folder = folders().find((each) => each.id === id);
    /** @param {string | null} parent */
    const newFolder = (parent) => () => createTemplateForm(document, { button: 'Add', placeholder: 'Folder name', submit: (name) => change(() => adapter.addFolder(name, parent)) });
    heading.textContent = placeName();
    const actions = !mayChange() || place === BIN ? [] : [
      { text: folder ? 'New folder in this one' : 'New folder', form: newFolder(id) },
      ...(folder && !pick ? [
        { text: 'Rename', form: () => createTemplateForm(document, { button: 'Save', value: folder.name, submit: (name) => change(() => adapter.changeFolder(folder.id, { name })) }) },
        { text: 'Move', form: () => createMoveForm(document, foldersFor(folders(), folder.id), folder.parent, (parent) => change(() => adapter.changeFolder(folder.id, { parent }))) },
        { text: 'Delete folder', run: () => { void change(async () => { await adapter.removeFolder(folder.id); place = folder.parent ?? ALL; }, `${folder.name} is deleted.`); } },
      ] : []),
    ];
    add.hidden = !mayChange() || place === BIN;
    const end = element(document, 'div', 'wex-admin-media__end');
    if (actions.length) end.append(createTemplateActions(document, placeName(), actions).element);
    end.append(add);
    head.replaceChildren(heading, end);
  }

  /** The search stays as it is while someone types in it. */
  const search = element(document, 'label', 'wex-search-input wex-search-input--small wex-admin-media__search');
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search media';
  input.maxLength = 200;
  input.setAttribute('aria-label', 'Search media');
  search.append(input);
  let typing = 0;
  const view = document.defaultView;
  input.addEventListener('input', () => {
    view?.clearTimeout(typing);
    typing = view?.setTimeout(() => { words = input.value.trim(); void load(); }, TYPING) ?? 0;
  });

  function drawTools() {
    const held = document.activeElement?.closest('[data-media-tool]')?.getAttribute('data-media-tool');
    const kindChoices = [{ code: ALL, name: 'All kinds' }, ...KINDS.filter(([each]) => kinds.includes(each)).map(([code, name]) => ({ code, name }))];
    /** @param {string} name @param {HTMLElement} control */
    const tool = (name, control) => { control.dataset.mediaTool = name; return control; };
    tools.replaceChildren(
      search,
      ...(kinds.length > 1 ? [tool('kind', createSmallSelect(document, 'Kind', kindChoices, kind, (code) => { kind = code; drawTools(); void load(); }))] : []),
      tool('order', createSmallSelect(document, 'Order', ORDERS, order, (code) => { order = code; drawTools(); void load(); })),
      tool('view', createChoiceButtons(document, 'View', VIEWS, lastView, (code) => { lastView = code; drawTools(); drawAssets(); })),
    );
    if (held) /** @type {HTMLElement | null} */ (tools.querySelector(`[data-media-tool="${held}"] :is([aria-haspopup], [aria-pressed="true"])`))?.focus();
  }

  const draw = () => { drawPlaces(); drawHead(); drawTools(); };

  /** What fits what is chosen on top. @param {string} [said] @param {boolean} [onward] the next ones, after those shown */
  async function load(said = '', onward = false) {
    const turn = asked += 1;
    if (!said) status.textContent = 'Loading…';
    try {
      const only = kind === ALL ? (kinds.length === 1 ? kinds[0] : undefined) : /** @type {MediaKind} */ (kind);
      const page = await adapter.find({
        ...(folderNow() ? { folder: /** @type {string} */ (folderNow()) } : {}), ...(only ? { kind: only } : {}), ...(words ? { words } : {}),
        sort: /** @type {'new' | 'old' | 'name' | 'size'} */ (order), bin: place === BIN, from: onward ? assets.length : 0,
      });
      if (turn !== asked) return;
      const fits = page.assets.filter((asset) => kinds.includes(asset.kind));
      assets = onward ? [...assets, ...fits] : fits;
      total = page.assets.length ? page.total : assets.length;
      const open = place === BIN ? assets.filter((asset) => asset.public).length : 0;
      const count = `${total} file${total === 1 ? '' : 's'}${open ? `, ${open} still public` : ''}`;
      status.textContent = [said, total ? count : words || kind !== ALL ? 'Nothing fits this.' : place === BIN ? 'The Bin is empty.' : 'No files here yet.'].filter(Boolean).join(' ');
      drawAssets();
    } catch (cause) {
      if (turn === asked) status.textContent = mediaProblem(cause);
    }
  }
  more.addEventListener('click', () => { void load('', true); });

  /** All of it again, as someone else may have changed it too. @param {string} [said] */
  async function refresh(said = '') {
    try {
      library = await adapter.open();
    } catch (cause) {
      status.textContent = mediaProblem(cause);
      return;
    }
    if (folderNow() && !folders().some(({ id }) => id === place)) place = ALL;
    draw();
    await load(said);
  }

  // Files can be dropped on it too.
  content.addEventListener('dragover', (event) => { if (mayChange() && place !== BIN && event.dataTransfer?.types.includes('Files')) event.preventDefault(); });
  content.addEventListener('drop', (event) => {
    if (!mayChange() || place === BIN || !event.dataTransfer?.files.length) return;
    event.preventDefault();
    for (const file of event.dataTransfer.files) uploads.add(file, folderNow());
  });

  content.append(head, tools, status, uploads.element, uploads.chooser, list, more);
  root.append(places, content);
  draw();
  void refresh();
  return {
    element: root, refresh, folders, focus: () => input.focus(),
    /** The card of one, as it is drawn now. @param {string} id */
    focusOn: (id) => /** @type {HTMLElement} */ (list.querySelector(`[data-media-asset="${id}"] .wex-admin-media-card__open`) ?? heading).focus(),
  };
}
