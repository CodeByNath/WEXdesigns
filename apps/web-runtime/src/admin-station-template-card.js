import { WEX_TEMPLATE_NAME_MAX } from '@weerax/schemas';
import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateActions } from './admin-station-template-actions.js';
import { createTemplateForm, createTemplateQuestion } from './admin-station-template-shelf.js';

/**
 * What a card can do with its template (ADR 0049). Each answers false when the host did not confirm it. A kind's own card has `create` and nothing
 * else: it always stays its sketch and starts a new one, and what is built has a card of its own; without `filled` there is nothing to copy yet, and without `stored`, as for one WEX only sent, nothing to
 * delete; without `remove` the host cannot delete.
 * `useSent` is there while the business's own is another than what WEX sent: it opens WEX's in its place, not saved.
 * @typedef {{ create?: (name: string) => void, edit?: () => void, useSent?: () => void, filled?: boolean, stored?: boolean, rename?: (name: string) => Promise<boolean>, duplicate?: (name: string) => Promise<boolean>,
 *   remove?: () => Promise<boolean>, conditions?: () => void }} TemplateCardWork
 * `facts` is what the host tells of it. `places`, given in the list of one kind, makes the card a row of its own, with who changed it and when, Edit,
 * and where it is shown under its picture.
 * @typedef {{ facts?: import('@weerax/schemas').WexTemplateOverview[number] | null, places?: string }} TemplateCardLook
 */

/**
 * One card per template: its title with the three dots menu and Delete at the top end, then its picture: its kind's wireframe, or
 * what was saved. The picture is the shortcut that opens its editor, or Add New on a kind's own card. Delete opens the menu at its question, so nothing goes at one click.
 * @param {Document} document @param {string} id @param {string} name @param {Element} picture @param {TemplateCardWork} work @param {TemplateCardLook} [look]
 */
export function createTemplateCard(document, id, name, picture, { create, edit, useSent, filled = false, stored = false, rename, duplicate, remove: deleteStored, conditions }, { facts = null, places } = {}) {
  const item = document.createElement('li');
  item.className = 'wex-admin-template-card';
  const head = document.createElement('div');
  head.className = 'wex-admin-template-card__head';
  const title = document.createElement('span');
  title.className = 'wex-admin-template-card__title wex-type-navigation-small-semibold';
  title.textContent = name;
  const about = document.createElement('div');
  about.className = 'wex-admin-template-card__about';
  if (facts) {
    const state = document.createElement('span');
    state.className = 'wex-admin-template-card__state';
    state.toggleAttribute('data-published', facts.published);
    state.setAttribute('role', 'img');
    state.title = facts.published ? 'Published' : 'Not published';
    state.setAttribute('aria-label', state.title);
    about.append(state);
  }
  about.append(title);
  /** @param {import('./admin-station-system-icons.js').SystemIconName} icon @param {string} text */
  const fact = (icon, text) => {
    const each = document.createElement('span');
    each.className = 'wex-admin-template-card__fact wex-type-body-small-regular';
    each.append(createSystemIcon(document, icon), text);
    return each;
  };
  if (places !== undefined && facts?.author) about.append(fact('user', facts.author));
  if (places !== undefined && facts?.updated) about.append(fact('clock', new Date(facts.updated).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })));
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-card__actions';
  /** @param {(name: string) => Promise<boolean>} save */
  const saving = (save) => async (/** @type {string} */ given) => { if (!await save(given)) return 'Not saved. Please try again.'; };
  const canDelete = stored && Boolean(deleteStored);
  /** @type {ReturnType<typeof createTemplateActions>} */
  const menu = createTemplateActions(document, name, [
    ...(create ? [{ text: 'Add New', form: () => createTemplateForm(document, {
      button: 'Create', required: false, submit: (given) => { menu.close(); create(given); },
    }) }] : []),
    { text: 'Edit', run: edit, disabled: !edit },
    ...(conditions ? [{ text: 'Display Conditions', run: conditions }] : []),
    ...(useSent ? [{ text: 'Use WEX version', run: useSent }] : []),
    ...(rename ? [{ text: 'Rename', form: () => createTemplateForm(document, { button: 'Save', value: name, submit: saving(rename) }) }] : []),
    { text: 'Duplicate', disabled: !filled, form: () => createTemplateForm(document, {
      button: 'Duplicate', value: `${name.slice(0, WEX_TEMPLATE_NAME_MAX - 5)} copy`, submit: saving(async (given) => await duplicate?.(given) ?? false),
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
  if (places !== undefined && edit) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-button wex-button--small wex-button--borderless';
    button.append(createSystemIcon(document, 'pencil-square'), 'Edit');
    button.addEventListener('click', edit);
    actions.append(button);
  }
  actions.append(menu.element, remove);
  head.append(about, actions);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'wex-admin-template-card__open';
  if (create) open.addEventListener('click', () => menu.openAt('Add New'));
  else open.dataset.adminTemplateOpen = id;
  open.setAttribute('aria-label', create ? `Add New ${name}` : `Edit ${name} template`);
  open.append(picture);
  item.append(head, open);
  if (places !== undefined) {
    const foot = document.createElement('div');
    foot.className = 'wex-admin-template-card__foot';
    foot.append(fact('sitemap', `Instances: ${places}`));
    if (conditions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wex-button wex-button--small wex-button--borderless';
      button.textContent = 'Edit Conditions';
      button.addEventListener('click', conditions);
      foot.append(button);
    }
    item.append(foot);
  }
  return item;
}
