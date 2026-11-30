import { createOverviewFrame } from './admin-station-overview.js';

export const FOUNDATION_OWNER = 'foundation';

/** Row by row: the accent colours fill the first column, the neutrals the other two. */
const colourSwatches = Object.freeze(/** @type {Array<[colour: string, name: string]>} */ ([
  ['accent', 'Accent 1'], ['black', 'Black'], ['white', 'White'],
  ['accent-dark', 'Accent 2'], ['dark', 'Dark'], ['light', 'Light'],
  ['accent-light', 'Accent 3'], ['dark-grey', 'Dark Grey'], ['light-grey', 'Light Grey'],
]));

/** Same layout for the status colours: Warning, Success and Error each fill a column. */
const statusSwatches = Object.freeze(/** @type {Array<[colour: string, name: string]>} */ ([
  ['yellow', 'Warning 1'], ['green', 'Success 1'], ['red', 'Error 1'],
  ['yellow-dark', 'Warning 2'], ['green-dark', 'Success 2'], ['red-dark', 'Error 2'],
  ['yellow-light', 'Warning 3'], ['green-light', 'Success 3'], ['red-light', 'Error 3'],
]));

/** @param {Document} document @param {string} colour @param {string} name */
function createSwatch(document, colour, name) {
  const item = document.createElement('li'); item.className = 'wex-admin-foundation__swatch';
  const square = document.createElement('span'); square.className = `wex-admin-foundation__square wex-admin-foundation__square--${colour}`; square.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span'); label.className = 'wex-type-body-small-regular'; label.textContent = name;
  item.append(square, label);
  return item;
}

/** @param {Document} document @param {ReadonlyArray<[colour: string, name: string]>} colours */
function createSwatchList(document, colours) {
  const list = document.createElement('ul'); list.className = 'wex-admin-foundation__swatches';
  list.append(...colours.map(([colour, name]) => createSwatch(document, colour, name)));
  return list;
}

/** Mounts the Foundation workspace with the Colours module at the top.
 * @param {HTMLElement} shell
 */
export function mountFoundationBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;

  const document = shell.ownerDocument;
  const page = document.createElement('div'); page.className = 'wex-admin-foundation';
  const mount = document.createElement('div'); mount.className = 'wex-admin-foundation__colours';
  const frame = createOverviewFrame(document, { title: 'Colours', titleId: 'wex-admin-colours-title' });
  const divider = document.createElement('hr'); divider.className = 'wex-admin-foundation__divider';
  frame.append(createSwatchList(document, colourSwatches), divider, createSwatchList(document, statusSwatches)); mount.append(frame); page.append(mount); main.replaceChildren(page);
}
