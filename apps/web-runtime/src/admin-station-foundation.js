import { WexFoundationColourNameSchema } from '@weerax/schemas';
import { createColourBlock, createColourEditor } from './admin-station-colour-editor.js';
import { foundationProfileStoreFor } from './admin-station-foundation-profile.js';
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

/** One colour: its block with the HEX, its name and the eyedropper that opens the editor.
 * @param {HTMLElement} shell @param {FoundationProfileStore} store @param {ColourName} colour @param {string} name
 */
function createSwatch(shell, store, colour, name) {
  const document = shell.ownerDocument;
  const item = document.createElement('li'); item.className = 'wex-admin-foundation__swatch';
  const block = createColourBlock(document, colour);
  const meta = document.createElement('div'); meta.className = 'wex-admin-foundation__meta';
  const label = document.createElement('span'); label.className = 'wex-type-body-small-regular'; label.textContent = name;
  const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  edit.setAttribute('aria-label', `Edit ${name} colour`); edit.title = `Edit ${name} colour`; edit.setAttribute('aria-haspopup', 'dialog'); edit.setAttribute('aria-expanded', 'false');
  edit.append(createSystemIcon(document, 'eye-dropper'));
  meta.append(label, edit); item.append(block.element, meta);

  const paint = () => { block.paint(store.value(colour)); };

  edit.addEventListener('click', () => {
    /** @type {ReturnType<typeof openAdminModalEditor>} */
    let modal = null;
    const editor = createColourEditor(document, { store, colour, name, presets, onChange: () => { paint(); modal?.refresh(); } });
    modal = openAdminModalEditor(shell, { owner: `foundation-colour-${colour}`, label: name, body: editor.element, actions: editor.actions, onClose: editor.close, trigger: edit });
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

/** Mounts the Foundation workspace with the Colours and Status modules side by side.
 * @param {HTMLElement} shell
 */
export function mountFoundationBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;

  const document = shell.ownerDocument;
  const page = document.createElement('div'); page.className = 'wex-admin-foundation';
  const mount = document.createElement('div'); mount.className = 'wex-admin-foundation__colours';
  const store = foundationProfileStoreFor(shell);
  /** @param {string} title @param {string} titleId @param {ReadonlyArray<[colour: ColourName, name: string]>} swatches */
  const createModule = (title, titleId, swatches) => {
    const frame = createOverviewFrame(document, { title, titleId });
    const { list, paint } = createSwatchList(shell, store, swatches);
    frame.append(list);
    return { frame, paint };
  };
  const colours = createModule('Colours', 'wex-admin-colours-title', colourSwatches);
  const statuses = createModule('Status', 'wex-admin-status-title', statusSwatches);
  mount.append(colours.frame, statuses.frame); page.append(mount); main.replaceChildren(page);
  const paint = () => { colours.paint(); statuses.paint(); };
  paint();
  void store.load().then(paint);
  // As the landing page it can mount before the stylesheet applies; the root HEX values are read from it.
  if (document.readyState !== 'complete') document.defaultView?.addEventListener('load', paint, { once: true });
}
