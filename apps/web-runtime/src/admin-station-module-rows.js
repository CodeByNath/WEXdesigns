import { createSystemIcon } from './admin-station-system-icons.js';

/** A row's edit button, which opens nothing yet. @param {Document} document @param {string} name */
export function createRowEdit(document, name) {
  const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  edit.setAttribute('aria-label', `Edit ${name}`); edit.title = `Edit ${name}`;
  edit.append(createSystemIcon(document, 'pencil-square'));
  return edit;
}

/** One row: the name at the start and its edit button at the end. @param {Document} document @param {string} name */
function createModuleRow(document, name) {
  const item = document.createElement('li'); item.className = 'wex-admin-module-row';
  const label = document.createElement('span'); label.className = 'wex-type-body-small-regular'; label.textContent = name;
  item.append(label, createRowEdit(document, name));
  return item;
}

/** Rows of a name and its edit button, shared by every module that lists names (Foundation, Templates).
 * @param {Document} document @param {string} labelledBy @param {readonly string[]} names */
export function createRowList(document, labelledBy, names) {
  const list = document.createElement('ul'); list.className = 'wex-admin-module-rows'; list.setAttribute('aria-labelledby', labelledBy);
  list.append(...names.map((name) => createModuleRow(document, name)));
  return list;
}
