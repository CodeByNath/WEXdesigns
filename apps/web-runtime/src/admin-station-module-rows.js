import { createSystemIcon } from './admin-station-system-icons.js';

/** A row's edit button. @param {Document} document @param {string} name */
export function createRowEdit(document, name) {
  const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  edit.setAttribute('aria-label', `Edit ${name}`); edit.title = `Edit ${name}`;
  edit.append(createSystemIcon(document, 'pencil-square'));
  return edit;
}

/** One row: the name at the start and its edit button at the end. @param {Document} document @param {string} name
 * @param {(name: string, edit: HTMLButtonElement) => void} [connect] */
function createModuleRow(document, name, connect) {
  const item = document.createElement('li'); item.className = 'wex-admin-module-row';
  const label = document.createElement('span'); label.className = 'wex-type-body-small-regular'; label.textContent = name;
  const edit = createRowEdit(document, name);
  connect?.(name, edit);
  item.append(label, edit);
  return item;
}

/** Rows of a name and its edit button, shared by every module that lists names (Foundation, Templates).
 * `connect` gets each edit button; one it does nothing with opens nothing.
 * @param {Document} document @param {string} labelledBy @param {readonly string[]} names
 * @param {(name: string, edit: HTMLButtonElement) => void} [connect] */
export function createRowList(document, labelledBy, names, connect) {
  const list = document.createElement('ul'); list.className = 'wex-admin-module-rows'; list.setAttribute('aria-labelledby', labelledBy);
  list.append(...names.map((name) => createModuleRow(document, name, connect)));
  return list;
}
