import { WexFoundationColourNameSchema } from '@weerax/schemas';
import { createColourBlock, createColourEditor, rootColour } from './admin-station-colour-editor.js';
import { foundationProfileStoreFor, swatchKey } from './admin-station-foundation-profile.js';
import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createOverviewFrame } from './admin-station-overview.js';
import { createSystemIcon } from './admin-station-system-icons.js';

export const FOUNDATION_OWNER = 'foundation';

/** Row by row: the accent colours fill the first column, the neutrals the other two. */
const colourSwatches = Object.freeze(/** @type {Array<[colour: ColourName, name: string]>} */ ([
  ['accent', 'Accent 1'], ['black', 'Black'], ['white', 'White'],
  ['accent-dark', 'Accent 2'], ['dark', 'Dark'], ['light', 'Light'],
  ['accent-light', 'Accent 3'], ['dark-grey', 'Dark Grey'], ['light-grey', 'Light Grey'],
]));

/** Same layout for the status colours: Warning, Success and Error each fill a column. */
const statusSwatches = Object.freeze(/** @type {Array<[colour: ColourName, name: string]>} */ ([
  ['yellow', 'Warning 1'], ['green', 'Success 1'], ['red', 'Error 1'],
  ['yellow-dark', 'Warning 2'], ['green-dark', 'Success 2'], ['red-dark', 'Error 2'],
  ['yellow-light', 'Warning 3'], ['green-light', 'Success 3'], ['red-light', 'Error 3'],
]));

/** The editor's presets: all 18 in the profile's order, so each family of three sits together. */
const colourNames = new Map([...colourSwatches, ...statusSwatches]);
const presets = Object.freeze(WexFoundationColourNameSchema.options.map((colour) => /** @type {const} */ ([colour, colourNames.get(colour) ?? colour])));

/** @typedef {import('./admin-station-foundation-profile.js').ColourName} ColourName */
/** @typedef {import('./admin-station-foundation-profile.js').FoundationProfileStore} FoundationProfileStore */
/** @typedef {import('@weerax/schemas').WexFoundationSwatchGroup} SwatchGroup */

/** One card: a colour block with its HEX, the name and the eyedropper.
 * @param {Document} document @param {ReturnType<typeof createColourBlock>} block
 */
function createCard(document, block) {
  const item = document.createElement('li'); item.className = 'wex-admin-foundation__swatch';
  const meta = document.createElement('div'); meta.className = 'wex-admin-foundation__meta';
  const label = document.createElement('span'); label.className = 'wex-type-body-small-regular';
  const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  edit.setAttribute('aria-haspopup', 'dialog'); edit.setAttribute('aria-expanded', 'false');
  edit.append(createSystemIcon(document, 'eye-dropper'));
  meta.append(label, edit); item.append(block.element, meta);
  /** @param {string} name */
  const setName = (name) => { label.textContent = name; edit.setAttribute('aria-label', `Edit ${name} colour`); edit.title = `Edit ${name} colour`; };
  return { item, edit, setName };
}

/** One root colour's card, whose eyedropper opens the editor.
 * @param {HTMLElement} shell @param {FoundationProfileStore} store @param {ColourName} colour @param {string} name
 */
function createSwatch(shell, store, colour, name) {
  const document = shell.ownerDocument;
  const block = createColourBlock(document, colour);
  const { item, edit, setName } = createCard(document, block);
  setName(name);

  const paint = () => { block.paint(store.value(colour)); };

  edit.addEventListener('click', () => {
    /** @type {ReturnType<typeof openAdminModalEditor>} */
    let modal = null;
    const editor = createColourEditor(document, { store, colour, name, presets, onChange: () => { paint(); modal?.refresh(); } });
    modal = openAdminModalEditor(shell, { owner: `foundation-colour-${colour}`, label: name, icon: 'eye-dropper', body: editor.element, actions: editor.actions, onClose: editor.close, trigger: edit });
    if (!modal) return;
    editor.show();
    editor.focus();
  });
  return { item, paint };
}

/** @param {HTMLElement} shell @param {FoundationProfileStore} store @param {ReadonlyArray<[colour: ColourName, name: string]>} colours */
function createSwatchList(shell, store, colours) {
  const list = shell.ownerDocument.createElement('ul'); list.className = 'wex-admin-foundation__swatches';
  const swatches = colours.map(([colour, name]) => createSwatch(shell, store, colour, name));
  list.append(...swatches.map(({ item }) => item));
  return { list, paint: () => swatches.forEach((swatch) => swatch.paint()) };
}

const newSwatchId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * A module's own swatches: a divider across the module, its label, then the same cards. Shown only once there
 * is one. `add` opens the editor for a new swatch, which starts from the module's first colour.
 * @param {HTMLElement} shell @param {FoundationProfileStore} store
 * @param {{ group: SwatchGroup, title: string, start: ColourName }} options
 */
function createAddedSwatches(shell, store, { group, title, start }) {
  const document = shell.ownerDocument;
  const element = document.createElement('div'); element.className = 'wex-admin-foundation__custom';
  const heading = document.createElement('h3'); heading.id = `wex-admin-foundation-${group}-custom`; heading.className = 'wex-admin-foundation__custom-title wex-type-navigation-small-semibold'; heading.textContent = title;
  const list = document.createElement('ul'); list.className = 'wex-admin-foundation__swatches'; list.setAttribute('aria-labelledby', heading.id);
  element.append(heading, list);
  element.hidden = true;
  /** Cards are kept by id, so an open editor's trigger stays on the page. @type {Map<string, ReturnType<typeof createCard> & { block: ReturnType<typeof createColourBlock> }>} */
  const cards = new Map();

  function paint() {
    const held = store.swatches(group);
    for (const [id, card] of cards) {
      if (!held.some((added) => added.id === id)) { card.item.remove(); cards.delete(id); }
    }
    for (const added of held) {
      let card = cards.get(added.id);
      if (!card) {
        const block = createColourBlock(document);
        const created = { ...createCard(document, block), block };
        created.edit.addEventListener('click', () => open(added.id, { trigger: created.edit, returnFocus: addToggle() }));
        cards.set(added.id, created); list.append(created.item);
        card = created;
      }
      card.block.paint(added.value);
      card.setName(added.name);
    }
    element.hidden = held.length === 0;
  }

  /** The module's plus button. */
  const addToggle = () => /** @type {HTMLElement | null} */ (element.closest('.wex-admin-overview')?.querySelector('.wex-admin-overview__scope > button') ?? null);

  /** @param {string} id @param {{ trigger?: HTMLElement, returnFocus?: HTMLElement | null }} from */
  function open(id, { trigger, returnFocus }) {
    const label = store.swatch(swatchKey(id))?.name ?? 'New swatch';
    /** @type {ReturnType<typeof openAdminModalEditor>} */
    let modal = null;
    const editor = createColourEditor(document, {
      store, added: { id, group, startHex: () => store.value(start) ?? rootColour(list, start) }, name: label, presets,
      onChange: () => { paint(); modal?.refresh(); },
      onRemoved: () => modal?.close(),
    });
    const onClose = () => {
      editor.close();
      // With no card to return to (the Add New menu item is hidden, or the swatch was removed), focus goes to
      // the plus button.
      if (!trigger?.isConnected && document.activeElement === document.body) returnFocus?.focus({ preventScroll: true });
    };
    modal = openAdminModalEditor(shell, { owner: `foundation-swatch-${id}`, label, icon: 'eye-dropper', body: editor.element, actions: editor.actions, onClose, trigger });
    if (!modal) return;
    editor.show();
    editor.focus();
  }

  /** Opens after the menu's click has finished, so the modal does not read it as a click outside.
   * @param {HTMLElement | null} returnFocus */
  const add = (returnFocus) => { document.defaultView?.setTimeout(() => open(newSwatchId(), { returnFocus }), 0); };
  return { element, paint, add };
}

/** Mounts the Foundation workspace with the Base colours and System colours modules side by side.
 * @param {HTMLElement} shell
 */
export function mountFoundationBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;

  const document = shell.ownerDocument;
  const page = document.createElement('div'); page.className = 'wex-admin-foundation';
  const mount = document.createElement('div'); mount.className = 'wex-admin-foundation__colours';
  const store = foundationProfileStoreFor(shell);
  /** @param {string} title @param {string} titleId @param {ReadonlyArray<[colour: ColourName, name: string]>} swatches
   * @param {{ group: SwatchGroup, title: string }} custom */
  const createModule = (title, titleId, swatches, custom) => {
    const added = createAddedSwatches(shell, store, { ...custom, start: /** @type {[ColourName, string]} */ (swatches[0])[0] });
    const frame = createOverviewFrame(document, { title, titleId, onAddNew: () => added.add(frame.querySelector('.wex-admin-overview__scope > button')) });
    const { list, paint } = createSwatchList(shell, store, swatches);
    frame.append(list, added.element);
    return { frame, paint: () => { paint(); added.paint(); } };
  };
  const colours = createModule('Base colours', 'wex-admin-colours-title', colourSwatches, { group: 'base', title: 'Custom Base colours' });
  const statuses = createModule('System colours', 'wex-admin-status-title', statusSwatches, { group: 'system', title: 'Custom system colours' });
  mount.append(colours.frame, statuses.frame);
  // Three further modules in one row: their frame, title and plus menu only, until they are given content.
  const row = document.createElement('div'); row.className = 'wex-admin-foundation__row';
  row.append(...['Typography', 'Buttons', 'Layout'].map((title, place) => createOverviewFrame(document, { title, titleId: `wex-admin-foundation-module-${place + 1}` })));
  page.append(mount, row); main.replaceChildren(page);
  const paint = () => { colours.paint(); statuses.paint(); };
  paint();
  void store.load().then(paint);
  // As the landing page it can mount before the stylesheet applies; the root HEX values are read from it.
  if (document.readyState !== 'complete') document.defaultView?.addEventListener('load', paint, { once: true });
}
