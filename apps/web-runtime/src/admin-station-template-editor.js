import { createTemplateElementName } from './admin-station-template-element-icons.js';
import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createSectionHead, createSectionNav } from './admin-station-product-sections.js';
import { createTemplateColours } from './admin-station-template-colours.js';
import { createTemplateFormEditor } from './admin-station-template-form-editor.js';
import { createTemplateElementId } from './admin-station-template-elements.js';
import { openTemplateStore, templateStoreFor } from './admin-station-template-configuration.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

export const TEMPLATE_EDITOR_OWNER = 'templates';
const ALL_TEMPLATES = 'All Templates';
// Only the Header is built for now (Owner-directed): its workflow is finished first, then carried to the rest.
const BUILT_KINDS = ['Header'];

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
 * the kind. Its template identity is the kind, or a new one for a template Add New makes (ADR 0047). A new template (`path`, from Add New) opens blank: a Header with its one shell
 * at the top of the body shell, every other kind with an empty body shell (Owner-directed).
 * @param {Document} document @param {string} name @param {string} [path]
 */
function templateEditor(document, name, path) {
  const id = templateId(name);
  const editor = document.createElement('div');
  editor.className = 'wex-admin-product-editor';
  editor.dataset.adminProductEditor = path ? `template-new-${id}` : `template-${id}`;
  if (path) {
    editor.dataset.adminTemplatePath = path;
    editor.dataset.adminTemplatePlace = id === 'footer' ? 'bottom' : 'top';
  }
  editor.dataset.adminTemplateEditor = '';
  editor.dataset.adminTemplateName = name;
  editor.dataset.templateId = path ? `${id}-${createTemplateElementId()}` : id;
  editor.dataset.templateKind = id;
  editor.dataset.formId = `template-${id}`;
  editor.dataset.formScope = 'local';
  editor.hidden = true;
  const shell = document.createElement('div');
  shell.className = 'wex-admin-template-canvas';
  shell.dataset.fieldName = createTemplateElementId();
  shell.dataset.fieldLabel = name;
  shell.setAttribute('aria-label', `${name} shell`);
  // The Main wrapper shows its icon and name, as every Div (Owner-directed).
  shell.append(createTemplateElementName(document, 'root', 'Main wrapper'));
  // No heading in the editor view (Owner-directed): the shell starts at the top of the body shell.
  // Only the Header is built for now (Owner-directed): the other kinds' body shells stay empty until the Header is
  // settled and carried over.
  if (BUILT_KINDS.includes(name)) editor.append(shell);
  return editor;
}

/**
 * The options menu's Add New: it opens, inside the same menu, a select of every kind a template can be made of
 * (grouped by its section; the value is the template's path) and a small Create button under it. The select is the
 * Search Input (Small) field, as the colour editor's HEX field; Create is the small neutral button at the end.
 * @param {Document} document @param {TemplateGroups} groups @param {(path: string, name: string) => void} create
 * @param {() => void} close
 */
function addNewOptions(document, groups, create, close) {
  const root = document.createElement('div');
  root.className = 'wex-admin-template-add';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-dropdown-menu__item--default';
  toggle.setAttribute('role', 'menuitem');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'Add New';
  const panel = document.createElement('div');
  panel.className = 'wex-admin-template-add__panel';
  panel.hidden = true;
  const field = document.createElement('label');
  field.className = 'wex-search-input wex-search-input--small';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Template to create');
  for (const [title, names] of groups) {
    const group = document.createElement('optgroup');
    group.label = title;
    for (const name of names) {
      const option = document.createElement('option');
      option.value = `${templateId(title)}/${templateId(name)}`;
      option.textContent = name;
      group.append(option);
    }
    select.append(group);
  }
  field.append(select);
  const submit = document.createElement('button');
  submit.type = 'button';
  submit.className = 'wex-button wex-button--small wex-button--neutral';
  submit.textContent = 'Create';
  panel.append(field, submit);
  root.append(toggle, panel);
  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
  });
  submit.addEventListener('click', () => {
    const option = select.selectedOptions[0];
    if (!option) return;
    close();
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    create(option.value, option.textContent ?? '');
  });
  return root;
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
 * What is saved is in the template editor's own top bar, so there is no footer. Templates opens straight from the main navigation, so there is no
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
  // Stored templates are read at once, so one is there when it is opened.
  for (const editor of editors) void openTemplateStore(shell, editor)?.load();
  // The connections shell holds the template's own Editor (its heading, tabs and Layout), shown only in
  // the editor view; it is built beside the locked service Editor, never through it.
  const connections = document.createElement('div');
  connections.className = 'wex-admin-drawer-connections';
  /** @type {() => void} */
  let leaveEditor = () => {};
  const formEditor = createTemplateFormEditor(document, connections, main, () => leaveEditor(), createTemplateColours(shell, main));
  /** @type {(path: string, name: string) => void} */
  let create = () => {};
  const body = document.createDocumentFragment();
  body.append(main, connections);
  const modal = openAdminModalEditor(shell, {
    owner: TEMPLATE_EDITOR_OWNER, label: 'Templates', icon: 'layers', body, trigger, layout: 'sections', mode: 'full', footer: false, dismiss: false,
    options: (close) => addNewOptions(document, groups, (path, name) => create(path, name), close),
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
  // The top bar is the frame's first row, in the Modal header's place while the Editor controls a template.
  content.before(formEditor.bar);
  const section = content.dataset.adminProductSelected ?? '';
  // The Modal's Header label names the open template's kind (Header, Footer, Single Page...), Templates otherwise
  // (Owner-directed).
  const title = surface.querySelector('.wex-admin-shell__drawer-header-label');
  /** @param {string} text */
  const setTitle = (text) => { if (title) title.textContent = text; };

  /** The new template Add New made, while its editor is open. @type {HTMLElement | null} */
  let created = null;
  /** The template a card is opening. @type {HTMLElement | null} */
  let opening = null;

  /** Leaves the editor view for the cards of the section the navigation holds. */
  const leave = () => {
    if (!surface.hasAttribute('data-admin-drawer-editing')) return;
    formEditor.select(null);
    surface.removeAttribute('data-admin-drawer-editing');
    setTitle('Templates');
    editors.forEach((editor) => { editor.hidden = true; });
    created?.remove();
    created = null;
    const selected = nav.querySelector('[aria-pressed="true"]');
    const id = sections.find(([title]) => title === selected?.textContent)?.[0];
    content.dataset.adminProductSelected = templateId(id ?? section);
    content.dataset.adminProductSection = content.dataset.adminProductSelected;
    onShow(content.dataset.adminProductSelected);
  };
  leaveEditor = leave;
  // While a template is edited, the Modal header shows a box-less x (the Modal's own Close button) in place of the
  // three dots, and it closes the editor back to the cards (Owner-directed, 10 December 2026).
  const closeEditor = document.createElement('button');
  closeEditor.type = 'button';
  closeEditor.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular wex-admin-template-editor-close';
  closeEditor.setAttribute('aria-label', 'Close editor');
  closeEditor.title = 'Close editor';
  closeEditor.append(createSystemIcon(document, 'x'));
  closeEditor.addEventListener('click', leave);
  surface.querySelector('.wex-admin-shell__drawer-header-actions')?.append(closeEditor);

  /** A card opens its kind's editor straight in the Editor (no content editor): its first field, the shell the
   * part is built in, is selected and the Editor controls it. @param {string} id */
  const open = (id) => {
    const editor = editors.find((candidate) => candidate.dataset.adminProductEditor === `template-${id}`);
    if (!editor) return;
    // Shown once its stored template is; when that could not be read it opens as it is, and nothing is written over it.
    opening = editor;
    void (templateStoreFor(editor)?.load() ?? Promise.resolve()).then(() => {
      if (opening === editor && !surface.hasAttribute('data-admin-drawer-editing')) show(editor);
    });
  };
  /** Shows one editor in the editor view, its first field selected. @param {HTMLElement} editor */
  const show = (editor) => {
    if (created && created !== editor) { created.remove(); created = null; }
    units.forEach((unit) => { unit.hidden = true; });
    editors.forEach((candidate) => { candidate.hidden = candidate !== editor; });
    content.dataset.adminProductSelected = editor.dataset.adminProductEditor;
    content.dataset.adminProductSection = editor.dataset.adminProductEditor;
    surface.toggleAttribute('data-admin-drawer-editing', true);
    formEditor.select(editor.querySelector(':scope > [data-field-name]:not([hidden])'));
    setTitle(editor.dataset.adminTemplateName ?? 'Templates');
  };
  // Add New → Create: a fresh blank editor for the chosen kind, its path assigned, with its one shell.
  create = (path, name) => {
    formEditor.select(null);
    const editor = templateEditor(document, name, path);
    editor.hidden = false;
    main.append(editor);
    openTemplateStore(shell, editor);
    show(editor);
    created = editor;
  };

  main.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest('[data-admin-template-open]');
    if (card instanceof HTMLElement && card.dataset.adminTemplateOpen) open(card.dataset.adminTemplateOpen);
    // In the editor the canvas answers clicks itself (admin-station-template-canvas.js).
  });
  // Choosing a section in the navigation while editing leaves the editor for that section's cards.
  nav.addEventListener('click', () => { opening = null; leave(); });
}
