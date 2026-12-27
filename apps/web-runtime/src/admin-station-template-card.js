import { WEX_TEMPLATE_NAME_MAX } from '@weerax/schemas';
import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateActions } from './admin-station-template-actions.js';
import { createTemplateForm, createTemplateQuestion } from './admin-station-template-shelf.js';

/**
 * What a card can do with its template (ADR 0049). Each answers false when the host did not confirm it. `rename` is left out for a website part's
 * own card, which is called what it is; without `filled` there is nothing to copy yet, and without `stored`, as for one WEX only sent, nothing to
 * delete; without `remove` the host cannot delete.
 * @typedef {{ edit: () => void, filled: boolean, stored: boolean, rename?: (name: string) => Promise<boolean>, duplicate: (name: string) => Promise<boolean>,
 *   remove?: () => Promise<boolean> }} TemplateCardWork
 */

/**
 * One card per template: its title with the three dots menu and Delete at the top end, then its picture: its kind's wireframe, or
 * what was saved. The picture is the shortcut that opens its editor. Delete opens the menu at its question, so nothing goes at one click.
 * @param {Document} document @param {string} id @param {string} name @param {Element} picture @param {TemplateCardWork} work
 */
export function createTemplateCard(document, id, name, picture, { edit, filled, stored, rename, duplicate, remove: deleteStored }) {
  const item = document.createElement('li');
  item.className = 'wex-admin-template-card';
  const head = document.createElement('div');
  head.className = 'wex-admin-template-card__head';
  const title = document.createElement('span');
  title.className = 'wex-admin-template-card__title wex-type-navigation-small-semibold';
  title.textContent = name;
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-card__actions';
  /** @param {(name: string) => Promise<boolean>} save */
  const saving = (save) => async (/** @type {string} */ given) => { if (!await save(given)) return 'Not saved. Please try again.'; };
  const canDelete = stored && Boolean(deleteStored);
  const menu = createTemplateActions(document, name, [
    { text: 'Edit', run: edit },
    ...(rename ? [{ text: 'Rename', form: () => createTemplateForm(document, { button: 'Save', value: name, submit: saving(rename) }) }] : []),
    { text: 'Duplicate', disabled: !filled, form: () => createTemplateForm(document, {
      button: 'Duplicate', value: `${name.slice(0, WEX_TEMPLATE_NAME_MAX - 5)} copy`, submit: saving(duplicate),
    }) },
    { text: 'Delete', disabled: !canDelete, form: () => createTemplateQuestion(document, {
      text: `Delete ${name}? This cannot be undone.`, button: 'Delete',
      submit: async () => { if (!await deleteStored?.()) return 'Not deleted. Please try again.'; },
    }) },
  ]);
  // The Foundation rows' icon only button.
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  remove.setAttribute('aria-label', `Delete ${name}`);
  remove.title = `Delete ${name}`;
  remove.disabled = !canDelete;
  remove.append(createSystemIcon(document, 'trash'));
  remove.addEventListener('click', () => menu.openAt('Delete'));
  actions.append(menu.element, remove);
  head.append(title, actions);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'wex-admin-template-card__open';
  open.dataset.adminTemplateOpen = id;
  open.setAttribute('aria-label', `Edit ${name} template`);
  open.append(picture);
  item.append(head, open);
  return item;
}
