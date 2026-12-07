import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createSectionHead, createSectionNav } from './admin-station-product-sections.js';
import { createTemplateFormEditor } from './admin-station-template-form-editor.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

export const TEMPLATE_EDITOR_OWNER = 'templates';
const ALL_TEMPLATES = 'All Templates';

/** @typedef {ReadonlyArray<readonly [title: string, names: readonly string[]]>} TemplateGroups */

/** @param {string} name */
const templateId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/**
 * One card per kind of template: its title with the three dots menu and Remove at the top end, then its
 * wireframe. The wireframe is the shortcut that opens the kind's editor. The menu and Remove open nothing yet.
 * @param {Document} document @param {string} name
 */
function templateCard(document, name) {
  const item = document.createElement('li');
  item.className = 'wex-admin-template-card';
  const head = document.createElement('div');
  head.className = 'wex-admin-template-card__head';
  const title = document.createElement('span');
  title.className = 'wex-admin-template-card__title wex-type-navigation-small-semibold';
  title.textContent = name;
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-card__actions';
  // The service list item's three dots button, and the Foundation rows' icon only button.
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'wex-button wex-button--small wex-button--subtle wex-option-button--small';
  more.setAttribute('aria-label', `Actions for ${name}`);
  more.setAttribute('aria-haspopup', 'menu');
  more.setAttribute('aria-expanded', 'false');
  more.append(createMoreActionIcon(document, 'small'));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  remove.setAttribute('aria-label', `Remove ${name}`);
  remove.title = `Remove ${name}`;
  remove.append(createSystemIcon(document, 'trash'));
  actions.append(more, remove);
  head.append(title, actions);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'wex-admin-template-card__open';
  open.dataset.adminTemplateOpen = templateId(name);
  open.setAttribute('aria-label', `Edit ${name} template`);
  open.append(createTemplateWireframe(document, name));
  item.append(head, open);
  return item;
}

/**
 * The kind's editor: the shell where the website part is built up, drawn with the WEX root tokens like every
 * editor frame (nothing of the Foundation builds the editor).
 * The shell is the editor's one field, so the Form Editor selects it and its Layout controls it. The form key is
 * the kind; no host stores it yet.
 * @param {Document} document @param {string} name
 */
function templateEditor(document, name) {
  const id = templateId(name);
  const editor = document.createElement('div');
  editor.className = 'wex-admin-product-editor';
  editor.dataset.adminProductEditor = `template-${id}`;
  editor.dataset.adminTemplateEditor = '';
  editor.dataset.formId = `template-${id}`;
  editor.dataset.formScope = 'local';
  editor.hidden = true;
  const shell = document.createElement('div');
  shell.className = 'wex-admin-template-canvas';
  shell.dataset.fieldName = id;
  shell.dataset.fieldLabel = name;
  shell.setAttribute('aria-label', `${name} shell`);
  // No heading in the editor view (Owner-directed): the shell starts at the top of the body shell.
  // Only the Header is built for now (Owner-directed): the other kinds' body shells stay empty until the Header is
  // settled and carried over.
  if (id === 'header') editor.append(shell);
  return editor;
}

/**
 * One section per group: its heading with the step count, then a card for each of its kinds.
 * @param {Document} document @param {string} title @param {readonly string[]} names @param {number} place @param {number} total
 */
function templateSection(document, title, names, place, total) {
  const unit = document.createElement('section');
  unit.className = 'wex-admin-drawer-section';
  unit.dataset.adminTemplateUnit = templateId(title);
  unit.setAttribute('aria-label', title);
  const cards = document.createElement('ul');
  cards.className = 'wex-admin-template-cards';
  cards.append(...names.map((name) => templateCard(document, name)));
  unit.append(createSectionHead(document, title, place, total), cards);
  return unit;
}

/**
 * Opens the template editor in the Admin Modal Editor, in Full mode, on the service Drawer's Full frame: All
 * Templates and the three sections in the section navigation (it moves above the content below the frame's 840px, as in the Drawer) and
 * the main content shell with the selected section's cards, stretched across the connections shell's room.
 * Nothing is saved, so there is no footer. Templates opens straight from the main navigation, so there is no
 * Close in its Header (closing would leave an empty page); no other modal changes.
 * @param {HTMLElement} shell @param {TemplateGroups} groups @param {HTMLElement} trigger
 */
export function openTemplateEditor(shell, groups, trigger) {
  const document = shell.ownerDocument;
  const main = document.createElement('div');
  main.className = 'wex-admin-drawer-main wex-admin-template-main';
  // All Templates comes first and is selected on opening: every kind's card in one list, in the groups' order.
  /** @type {TemplateGroups} */
  const sections = [[ALL_TEMPLATES, groups.flatMap(([, names]) => names)], ...groups];
  const units = sections.map(([title, names], index) => templateSection(document, title, names, index + 1, sections.length));
  const kinds = groups.flatMap(([, names]) => names);
  const editors = kinds.map((name) => templateEditor(document, name));
  main.append(...units, ...editors);
  // The connections shell holds the template's own Editor (its heading, tabs, Layout, footer and x), shown only in
  // the editor view; it is built beside the locked service Editor, never through it.
  const connections = document.createElement('div');
  connections.className = 'wex-admin-drawer-connections';
  /** @type {() => void} */
  let leaveEditor = () => {};
  const formEditor = createTemplateFormEditor(document, connections, () => leaveEditor());
  const body = document.createDocumentFragment();
  body.append(main, connections);
  const modal = openAdminModalEditor(shell, {
    owner: TEMPLATE_EDITOR_OWNER, label: 'Templates', icon: 'layers', body, trigger, layout: 'sections', mode: 'full', footer: false, dismiss: false,
    actions: {
      state: () => ({ dirty: false, publishable: false, saveable: false, canUndo: false }),
      undo: () => {},
      menu: () => [],
      run: () => {},
    },
  });
  if (!modal) return;
  const content = main.parentElement;
  const surface = content?.closest('.wex-admin-modal__surface');
  if (!(content instanceof HTMLElement) || !(surface instanceof HTMLElement)) return;
  /** Only the shown section is in the main content shell. @param {string} id */
  const onShow = (id) => units.forEach((unit) => { unit.hidden = unit.dataset.adminTemplateUnit !== id; });
  const nav = createSectionNav(content, sections.map(([title]) => ({ id: templateId(title), label: title })), { label: 'Template sections', onShow });
  content.prepend(nav);
  const section = content.dataset.adminProductSelected ?? '';

  /** Leaves the editor view for the cards of the section the navigation holds. */
  const leave = () => {
    if (!surface.hasAttribute('data-admin-drawer-editing')) return;
    formEditor.select(null);
    surface.removeAttribute('data-admin-drawer-editing');
    editors.forEach((editor) => { editor.hidden = true; });
    const selected = nav.querySelector('[aria-pressed="true"]');
    const id = sections.find(([title]) => title === selected?.textContent)?.[0];
    content.dataset.adminProductSelected = templateId(id ?? section);
    content.dataset.adminProductSection = content.dataset.adminProductSelected;
    onShow(content.dataset.adminProductSelected);
  };
  leaveEditor = leave;

  /** A card opens its kind's editor straight in the Editor (no content editor): its first field, the shell the
   * part is built in, is selected and the Editor controls it. @param {string} id */
  const open = (id) => {
    const editor = editors.find((candidate) => candidate.dataset.adminProductEditor === `template-${id}`);
    if (!editor) return;
    units.forEach((unit) => { unit.hidden = true; });
    editors.forEach((candidate) => { candidate.hidden = candidate !== editor; });
    content.dataset.adminProductSelected = `template-${id}`;
    content.dataset.adminProductSection = `template-${id}`;
    surface.toggleAttribute('data-admin-drawer-editing', true);
    formEditor.select(editor.querySelector(':scope > [data-field-name]:not([hidden])'));
  };

  main.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest('[data-admin-template-open]');
    if (card instanceof HTMLElement && card.dataset.adminTemplateOpen) { open(card.dataset.adminTemplateOpen); return; }
    // In the editor a click on a field selects it, one at a time, as in the service Form Editor.
    const field = target?.closest('.wex-admin-product-editor > [data-field-name]');
    if (field && surface.hasAttribute('data-admin-drawer-editing')) formEditor.select(field);
  });
  // Choosing a section in the navigation while editing leaves the editor for that section's cards.
  nav.addEventListener('click', () => leave());
}
