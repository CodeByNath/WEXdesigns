import { WEX_TEMPLATE_NAME_MAX } from '@weerax/schemas';
import { propertiesByDevice } from './admin-station-element-registration.js';
import { createElementFrom } from './admin-station-template-configuration.js';
import { showTemplateMedia } from './admin-station-template-media.js';
import { showTemplateDevice } from './admin-station-template-responsive.js';
import { showTemplateText } from './admin-station-template-text.js';

/**
 * The Editor's Templates tab (Owner-directed, 26 December 2026, after the Owner's page editor reference): the saved templates as small
 * pictures of themselves; and the small form a name is given in. ADR 0049.
 * @typedef {import('./admin-station-template-library.js').Template} Template
 * @typedef {import('./admin-station-template-colours.js').TemplateColours} TemplateColours
 */
const DEVICE_PROPERTIES = { follow: propertiesByDevice('follow'), separate: propertiesByDevice('separate') };

/** A template as it is on Desktop, drawn small by the same rules as the body shell. Only a picture: nothing in it can be reached.
 * @param {Document} document @param {Template} template @param {TemplateColours} colours */
export function createTemplatePicture(document, template, colours) {
  const picture = document.createElement('span');
  picture.className = 'wex-admin-template-picture-frame';
  picture.dataset.templateKind = template.kind;
  picture.setAttribute('aria-hidden', 'true');
  picture.inert = true;
  const page = document.createElement('span');
  page.className = 'wex-admin-template-picture-frame__page';
  for (const root of template.roots) {
    const wrapper = createElementFrom(document, root);
    wrapper.className = 'wex-admin-template-canvas';
    wrapper.removeAttribute('data-template-element');
    page.append(wrapper);
  }
  // An identity belongs to the element itself, never to a picture of it.
  for (const field of page.querySelectorAll('[data-field-name]')) for (const name of ['data-field-name', 'aria-label']) field.removeAttribute(name);
  showTemplateDevice(page, DEVICE_PROPERTIES, 'desktop');
  showTemplateText(page, 'desktop');
  showTemplateMedia(page);
  colours.show(page, 'desktop', page);
  picture.append(page);
  return picture;
}

/** @param {Document} document @param {string} text */
export function createShelfNote(document, text) {
  const note = document.createElement('p');
  note.className = 'wex-admin-template-shelf__note wex-type-body-small-regular';
  note.textContent = text;
  return note;
}

/**
 * A name, and where `groups` are given what kind it is, with a button: Add New, Save as Template, New page and a layer's Rename.
 * @param {Document} document
 * @param {{ button: string, value?: string, placeholder?: string, groups?: ReadonlyArray<readonly [string, ReadonlyArray<readonly [value: string, name: string]>]>, chosen?: string,
 *   selectLabel?: string, required?: boolean, submit: (name: string, value: string) => void | Promise<string | void> }} options `submit` may give
 *   back words to show, when it could not be done.
 */
export function createTemplateForm(document, { button, value = '', placeholder = 'Name', groups, chosen, selectLabel = 'Kind of template', required = true, submit }) {
  const form = document.createElement('div');
  form.className = 'wex-admin-template-add__panel';
  /** @param {HTMLElement} control */
  const field = (control) => {
    const box = document.createElement('label');
    box.className = 'wex-search-input wex-search-input--small';
    box.append(control);
    form.append(box);
  };
  const name = document.createElement('input');
  name.type = 'text';
  name.maxLength = WEX_TEMPLATE_NAME_MAX;
  name.placeholder = placeholder;
  name.value = value;
  name.setAttribute('aria-label', 'Name');
  field(name);
  const select = document.createElement('select');
  select.setAttribute('aria-label', selectLabel);
  for (const [title, kinds] of groups ?? []) {
    const group = document.createElement('optgroup');
    group.label = title;
    for (const [value, label] of kinds) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      option.selected = value === chosen;
      group.append(option);
    }
    select.append(group);
  }
  if (groups) field(select);
  const send = document.createElement('button');
  send.type = 'button';
  send.className = 'wex-button wex-button--small wex-button--neutral';
  send.textContent = button;
  const note = createShelfNote(document, '');
  note.setAttribute('role', 'status');
  note.hidden = true;
  form.append(send, note);
  const refresh = () => { send.disabled = required && !name.value.trim(); };
  refresh();
  name.addEventListener('input', refresh);
  const run = async () => {
    if (send.disabled) return;
    send.disabled = true;
    const problem = await submit(name.value.trim(), select.value);
    note.hidden = !problem;
    note.textContent = problem ?? '';
    if (!problem) name.value = '';
    refresh();
  };
  send.addEventListener('click', () => { void run(); });
  name.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); void run(); } });
  return { element: form, focus: () => { name.focus(); name.select(); } };
}

/** A question before something is lost, in the menu it was asked from: the words, and a red button.
 * @param {Document} document @param {{ text: string, button: string, submit: () => Promise<string | void> }} options `submit` may give back
 *   words to show, when it could not be done. */
export function createTemplateQuestion(document, { text, button, submit }) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-add__panel';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', text);
  // The question has the focus, never its button, so a key held down cannot answer it.
  element.tabIndex = -1;
  const note = createShelfNote(document, text);
  note.setAttribute('role', 'status');
  const send = document.createElement('button');
  send.type = 'button';
  send.className = 'wex-button wex-button--small wex-button--danger';
  send.textContent = button;
  send.addEventListener('click', async () => {
    send.disabled = true;
    const problem = await submit();
    if (problem) note.textContent = problem;
    send.disabled = false;
  });
  element.append(note, send);
  return { element, focus: () => element.focus() };
}

/**
 * The Templates tab: each kind's heading, then its pictures, two in a row, each with its name.
 * @param {Document} document @param {ReadonlyArray<{ title: string, templates: readonly Template[] }>} groups the most related first
 * @param {(template: Template) => string} nameOf
 * @param {TemplateColours} colours @param {string} hint what a click does @param {(template: Template) => void} onPick
 */
export function createTemplateShelf(document, groups, nameOf, colours, hint, onPick) {
  const shelf = document.createElement('div');
  shelf.className = 'wex-admin-template-shelf';
  if (!groups.length) {
    shelf.append(createShelfNote(document, 'No templates yet. In Layers, open the three dots of a Div or a Main wrapper and choose Save as Template.'));
    return shelf;
  }
  /** @param {Template} template */
  const itemOf = (template) => {
    const item = document.createElement('li');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'wex-admin-template-shelf__item';
    pick.dataset.templateShelfItem = template.id;
    const name = document.createElement('span');
    name.className = 'wex-admin-template-shelf__name wex-type-body-small-regular';
    name.textContent = nameOf(template);
    pick.append(createTemplatePicture(document, template, colours), name);
    pick.addEventListener('click', () => onPick(template));
    item.append(pick);
    return item;
  };
  shelf.append(createShelfNote(document, hint));
  for (const { title, templates } of groups) {
    const list = document.createElement('ul');
    list.className = 'wex-admin-template-shelf__list';
    list.setAttribute('aria-label', title);
    list.append(...templates.map(itemOf));
    shelf.append(createShelfNote(document, title), list);
  }
  return shelf;
}
