import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { createSectionHead, createSectionNav } from './admin-station-product-sections.js';
import { createTemplateAddNew, createWireframeCard } from './admin-station-template-add-new.js';
import { createTemplateCard } from './admin-station-template-card.js';
import { createTemplateConditions } from './admin-station-template-conditions.js';
import { createTemplateColours } from './admin-station-template-colours.js';
import { createTemplateFormEditor } from './admin-station-template-form-editor.js';
import { createTemplateWrapper } from './admin-station-template-elements.js';
import { ADMIN_TEMPLATE_PUBLISH_EVENT, ADMIN_TEMPLATE_SAVE_EVENT } from './admin-station-template-bar.js';
import { COMPONENT_KIND, copyOfTemplate, createTemplateId, createTemplateLibrary, PAGE_KIND, relatedTemplates, templateFrom } from './admin-station-template-library.js';
import { createShelfNote, createTemplatePicture } from './admin-station-template-shelf.js';
import { openTemplateStore, templateStoreFor } from './admin-station-template-configuration.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

export const TEMPLATE_EDITOR_OWNER = 'templates';
const ALL_TEMPLATES = 'All Templates';
/** What was saved from a Div or a Main wrapper as no website part of its own (ADR 0049). */
const COMPONENTS = 'Components';

/** @typedef {ReadonlyArray<readonly [title: string, names: readonly string[]]>} TemplateGroups */

/** @param {string} name */
const templateId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/**
 * The kind's editor: the shell where the website part is built up, drawn with the WEX root tokens like every
 * editor frame (nothing of the Foundation builds the editor).
 * The shell is the editor's one field, so the Form Editor selects it and its Layout controls it. The form key is
 * the kind. Its template identity is the kind, or its own for every other template (ADR 0047). Every kind opens with one empty Main wrapper, ready to
 * build in, one saved before and one from Add New (`path`) alike (Owner-directed, 26 December 2026).
 * @param {Document} document @param {string} kindName @param {{ path?: string, id?: string, title?: string }} [own]
 */
function templateEditor(document, kindName, { path, id: ownId, title } = {}) {
  const id = templateId(kindName);
  const name = title || kindName;
  const editor = document.createElement('div');
  editor.className = 'wex-admin-product-editor';
  editor.dataset.adminProductEditor = path ? `template-new-${id}` : `template-${ownId ?? id}`;
  if (path) {
    editor.dataset.adminTemplatePath = path;
    editor.dataset.adminTemplatePlace = id === 'footer' ? 'bottom' : 'top';
  }
  editor.dataset.adminTemplateEditor = '';
  editor.dataset.adminTemplateName = name;
  editor.dataset.templateId = ownId ?? (path ? createTemplateId(id) : id);
  if (title) editor.dataset.templateTitle = title;
  editor.dataset.templateKind = id;
  editor.dataset.formId = `template-${id}`;
  editor.dataset.formScope = 'local';
  editor.hidden = true;
  // No heading in the editor view (Owner-directed): the shell starts at the top of the body shell.
  editor.append(createTemplateWrapper(document, name));
  return editor;
}

/**
 * One section per navigation entry: its heading with the step count, then its cards, drawn again whenever a template is saved.
 * @param {Document} document @param {string} title @param {number} place @param {number} total @param {() => Element[]} cards @param {boolean} rows each card is a row
 * @param {() => boolean} loaded nothing is said to be missing before the saved ones are read @param {() => string[]} withheld names of what WEX sent without its files
 */
function templateSection(document, title, place, total, cards, rows, loaded, withheld) {
  const unit = document.createElement('section');
  unit.className = 'wex-admin-drawer-section';
  unit.dataset.adminTemplateUnit = templateId(title);
  unit.setAttribute('aria-label', title);
  const list = document.createElement('ul');
  list.className = 'wex-admin-template-cards';
  const note = createShelfNote(document, 'No components yet. In a template, open the three dots of a Div and choose Save as Template.');
  const missing = createShelfNote(document, '');
  unit.append(createSectionHead(document, title, place, total), missing, list, note);
  const draw = () => {
    // The cards are new ones, so the focus stays at its place among them.
    const held = [...list.querySelectorAll('button')].findIndex((button) => button === document.activeElement);
    list.replaceChildren(...cards());
    if (held >= 0) list.querySelectorAll('button')[held]?.focus();
    // A wireframe of what is missing keeps a card's width.
    list.classList.toggle('wex-admin-template-cards--rows', rows && !list.querySelector('[data-admin-template-create]'));
    note.hidden = !loaded() || list.children.length > 0;
    const names = withheld();
    missing.hidden = !names.length;
    missing.textContent = names.length ? `${names.join(', ')} from WEX cannot be shown yet: its pictures are not in your media library, or your website has no https address. Ask WEX for help.` : '';
  };
  draw();
  return { unit, draw };
}

/** Puts each group's kinds in a list of their own under it (Owner-directed, 26 December 2026); the navigation itself is the service
 * Drawer's, unchanged. @param {HTMLElement} nav @param {ReadonlyArray<{ id: string, under?: string }>} entries */
function nestSections(nav, entries) {
  const buttons = [...nav.querySelectorAll('button')];
  /** @type {Map<string, HTMLElement>} */
  const lists = new Map();
  entries.forEach(({ id, under }, index) => {
    const button = buttons[index];
    const item = button?.parentElement;
    if (!button || !item) return;
    button.dataset.templateSection = id;
    if (!under) return;
    let list = lists.get(under);
    if (!list) {
      list = nav.ownerDocument.createElement('ol');
      list.className = 'wex-admin-template-sublist';
      nav.querySelector(`[data-template-section="${under}"]`)?.after(list);
      lists.set(under, list);
    }
    list.append(item);
  });
}

/**
 * Opens the template editor in the Admin Modal Editor, in Full mode, on the service Drawer's Full frame: All
 * Templates, the three sections with their kinds under them, and Components in the section navigation (it moves above the content below the frame's 840px, as in the Drawer) and
 * the main content shell with the selected section's cards, stretched across the connections shell's room.
 * What is saved is in the template editor's own top bar, so there is no footer. Templates opens straight from the main navigation, so there is no
 * Close in its Header (closing would leave an empty page); no other modal changes.
 * @param {HTMLElement} shell @param {TemplateGroups} groups @param {HTMLElement} trigger
 */
export function openTemplateEditor(shell, groups, trigger) {
  const document = shell.ownerDocument;
  const main = document.createElement('div');
  main.className = 'wex-admin-drawer-main wex-admin-template-main';
  // All Templates comes first and is selected on opening: every template in one list, in the groups' order.
  const kinds = groups.flatMap(([, names]) => names);
  const library = createTemplateLibrary(shell);
  const colours = createTemplateColours(shell, main);
  const conditions = createTemplateConditions(shell);
  /** @param {string} kind */
  const kindName = (kind) => kinds.find((name) => templateId(name) === kind) ?? (kind === PAGE_KIND ? 'Page' : 'Component');
  /** The section and the kind, as Add New has them. @param {string} name */
  const pathOf = (name) => `${templateId(groups.find(([, names]) => names.includes(name))?.[0] ?? '')}/${templateId(name)}`;
  /** @param {import('./admin-station-template-library.js').Template} template */
  const nameOf = ({ kind, name }) => name ?? kindName(kind);
  /** The cards of these kinds: every template there is of each, then the wireframe of each kind that has none, once that is known. `rows`: each is a row of its own (Owner-directed, 27 December 2026).
   * @param {readonly string[]} names @param {boolean} rows */
  const cardsOf = (names, rows) => [...names.flatMap((name) => {
    const id = templateId(name);
    return library.templates(id)
      .map((template) => createTemplateCard(document, template.id, nameOf(template), cardPicture(template.id, name), cardWork(template.id),
        { facts: library.facts(template.id), ...(rows ? { places: conditions.text(template.id) } : {}) }));
  }), ...names.filter((name) => loaded && kinds.includes(name) && !library.templates(templateId(name)).length)
    .map((name) => createWireframeCard(document, name, (kind) => { from = selectedSection(); create(kind); }))];
  /** Whether the saved templates are read. */
  let loaded = false;
  /** The section Back, and leaving a new template, returns to. */
  let from = templateId(ALL_TEMPLATES);
  let selectedSection = () => from;
  /** Whether the wireframes of Add New are shown. */
  let adding = false;
  /** @type {(name: string) => void} */
  let create = () => {};
  /** @type {(id: string, into?: 'sent' | 'conditions') => void} */
  let openTemplate = () => {};
  /** What the card of a template does. @param {string} id @returns {import('./admin-station-template-card.js').TemplateCardWork} */
  const cardWork = (id) => {
    const template = library.find(id);
    return {
      edit: () => openTemplate(id),
      ...(library.differsFromSent(id) ? { useSent: () => openTemplate(id, 'sent') } : {}),
      ...(template && conditions.has(template.kind) && library.isStored(id) ? { conditions: () => openTemplate(id, 'conditions') } : {}),
      filled: Boolean(template),
      stored: library.isStored(id),
      rename: async (/** @type {string} */ name) => {
        if (!template || !await library.save({ ...template, name })) return false;
        const editor = editors.find(({ dataset }) => dataset.templateId === id);
        if (editor) templateStoreFor(editor)?.rename(name);
        toCard(id);
        return true;
      },
      duplicate: async (name) => {
        const copy = template && copyOfTemplate(template, name);
        if (!copy || !await library.save(copy)) return false;
        toCard(copy.id);
        return true;
      },
      ...(library.canRemove ? { remove: async () => {
        if (!await library.remove(id)) return false;
        conditions.forget(id);
        forget(id);
        return true;
      },
      removed: () => (units.find((unit) => !unit.hidden)?.querySelector('button') ?? addNew.button).focus() } : {}),
    };
  };
  /** The cards are drawn again after a change, so the focus goes to the one it is about. @param {string} id */
  const toCard = (id) => /** @type {HTMLElement | null | undefined} */ (units.find((unit) => !unit.hidden)?.querySelector(`[data-admin-template-open="${id}"]`))?.focus();
  /** A deleted template's editor goes too; a website part's own opens blank again. @param {string} id */
  const forget = (id) => {
    const at = editors.findIndex(({ dataset }) => dataset.templateId === id);
    const editor = editors[at];
    if (!editor) return;
    const name = kinds.find((kind) => templateId(kind) === id);
    if (!name) { editor.remove(); editors.splice(at, 1); return; }
    const blank = templateEditor(document, name);
    editor.replaceWith(blank);
    editors[at] = blank;
    void openTemplateStore(shell, blank)?.load();
  };
  /** @param {string} id @param {string} name */
  const cardPicture = (id, name) => {
    const template = library.find(id);
    return template ? createTemplatePicture(document, template, colours) : createTemplateWireframe(document, name);
  };
  // All Templates, then each group with its kinds under it, then what was saved as no part of its own.
  const component = 'Component';
  const groupTitles = [ALL_TEMPLATES, ...groups.map(([title]) => title), COMPONENTS];
  /** @type {Array<{ title: string, names: readonly string[], under?: string, place: number, total: number }>} */
  const sections = [
    { title: ALL_TEMPLATES, names: [...kinds, component], place: 1, total: groupTitles.length },
    ...groups.flatMap(([title, names], index) => [
      { title, names, place: index + 2, total: groupTitles.length },
      ...names.map((name, at) => ({ title: name, names: [name], under: templateId(title), place: at + 1, total: names.length })),
    ]),
    { title: COMPONENTS, names: [component], place: groupTitles.length, total: groupTitles.length },
  ];
  const drawn = sections.map(({ title, names, under, place, total }) => {
    const rows = Boolean(under) && conditions.has(templateId(title));
    return templateSection(document, title, place, total, () => cardsOf(names, rows), rows, () => loaded,
      () => library.withheld().filter(({ kind }) => names.some((name) => templateId(name) === kind)).map(nameOf));
  });
  const units = drawn.map(({ unit }) => unit);
  for (const { onChange } of [library, conditions]) onChange(() => drawn.forEach(({ draw }) => draw()));
  const editors = kinds.map((name) => templateEditor(document, name));
  const addNew = createTemplateAddNew(document, kinds, { create: (name) => create(name), add: () => startAdding(), back: () => navButton(from)?.click() });
  main.append(...units, addNew.view, ...editors);
  const read = library.load().then(() => { loaded = true; drawn.forEach(({ draw }) => draw()); });
  void conditions.load();
  // The pictures are in the business's own colours once those are read.
  void colours.load().then(() => drawn.forEach(({ draw }) => draw()));
  // Stored templates are read at once, so one is there when it is opened.
  for (const editor of editors) void openTemplateStore(shell, editor)?.load();
  // The connections shell holds the template's own Editor (its heading, tabs and Layout), shown only in
  // the editor view; it is built beside the locked service Editor, never through it.
  const connections = document.createElement('div');
  connections.className = 'wex-admin-drawer-connections';
  /** @type {() => void} */
  let leaveEditor = () => {};
  /** New templates Add New made, kept until the editor is left. @type {HTMLElement[]} */
  let created = [];
  /** What of a kind can be opened from the Editor: the website part's own template, then the others, saved or made here.
   * @param {string} name */
  const placesOf = (name) => {
    const kind = templateId(name);
    const own = kinds.includes(name) ? [{ id: kind, name }] : [];
    const saved = library.templates(kind).filter(({ id }) => id !== kind).map((template) => ({ id: template.id, name: nameOf(template) }));
    const unsaved = [...editors, ...created].filter(({ dataset }) => dataset.templateKind === kind && dataset.templateId !== kind && !library.find(dataset.templateId ?? ''));
    return [...own, ...saved, ...unsaved.map(({ dataset }) => ({ id: dataset.templateId ?? '', name: dataset.adminTemplateName ?? name }))];
  };
  /** Another template's editor, kept while the Modal is open so its unsaved changes are too.
   * @param {string} kind @param {string} id @param {string} title */
  const addEditor = (kind, id, title) => {
    const editor = templateEditor(document, kindName(kind), { id, title });
    editors.at(-1)?.after(editor);
    editors.push(editor);
    openTemplateStore(shell, editor);
    return editor;
  };
  const formEditor = createTemplateFormEditor(document, connections, main, () => leaveEditor(), colours, {
    kinds: [...groups.map(([title, names]) => /** @type {const} */ ([title, names.map((name) => /** @type {const} */ ([templateId(name), name]))])), [COMPONENTS, [[COMPONENT_KIND, component]]]],
    templates: (kind) => relatedTemplates(library.templates(), kind, [[COMPONENT_KIND, COMPONENTS], ...kinds.map((name) => /** @type {const} */ ([templateId(name), name]))]),
    nameOf,
    saveAs: (field, kind, name) => library.save(templateFrom(field, kind, name)),
    pages: () => [{ title: 'Pages', pages: true, items: placesOf('Page') }, ...groups.map(([title, names]) => ({ title, items: names.flatMap(placesOf) })),
      { title: COMPONENTS, items: placesOf(component) }],
    openPage: (id) => openTemplate(id),
    addPage: (name) => {
      const id = createTemplateId(PAGE_KIND);
      addEditor(PAGE_KIND, id, name);
      openTemplate(id);
    },
    onChange: library.onChange,
    conditions,
    isStored: library.isStored,
    others: (id) => library.templates(library.find(id)?.kind).filter((template) => template.id !== id).map((template) => ({ id: template.id, name: nameOf(template) })),
  });
  const body = document.createDocumentFragment();
  body.append(main, connections);
  const modal = openAdminModalEditor(shell, {
    owner: TEMPLATE_EDITOR_OWNER, label: 'Templates', icon: 'layers', body, trigger, layout: 'sections', mode: 'full', footer: false, dismiss: false,
    action: addNew.button,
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
  const onShow = (id) => units.forEach((unit) => { unit.hidden = adding || unit.dataset.adminTemplateUnit !== id; });
  const entries = sections.map(({ title, under }) => ({ id: templateId(title), label: title, ...(under ? { under } : {}) }));
  const nav = createSectionNav(content, entries, { label: 'Template sections', onShow });
  nestSections(nav, entries);
  content.prepend(nav);
  // The top bar is the frame's first row, in the Modal header's place while the Editor controls a template.
  content.before(formEditor.bar);
  const section = content.dataset.adminProductSelected ?? '';
  // The Modal's Header label names the open template's kind (Header, Footer, Single Page...), Templates otherwise
  // (Owner-directed).
  const title = surface.querySelector('.wex-admin-shell__drawer-header-label');
  /** @param {string} text */
  const setTitle = (text) => { if (title) title.textContent = text; };

  /** The template a card is opening. @type {HTMLElement | null} */
  let opening = null;

  /** @param {string} id */
  const navButton = (id) => /** @type {HTMLButtonElement | null} */ (nav.querySelector(`[data-template-section="${id}"]`));
  const allTemplates = templateId(ALL_TEMPLATES);
  // What cannot be shown yet is said there, so it is not nothing.
  const isEmpty = () => !library.withheld().length && ![...kinds, component].some((name) => library.templates(templateId(name)).length);
  selectedSection = () => nav.querySelector('[aria-pressed="true"]')?.getAttribute('data-template-section') ?? allTemplates;
  /** The wireframes in place of the templates; no section is selected then, and pointing at one previews nothing. */
  const startAdding = () => {
    opening = null;
    from = selectedSection();
    adding = true;
    nav.querySelectorAll('[aria-pressed]').forEach((each) => each.setAttribute('aria-pressed', 'false'));
    onShow(from);
    addNew.show(true);
  };
  // Before the navigation shows the chosen section.
  nav.addEventListener('click', () => { if (adding) { adding = false; addNew.show(false); } }, true);

  /** Leaves the editor view for the cards of the section the navigation holds. */
  const leave = () => {
    if (!surface.hasAttribute('data-admin-drawer-editing')) return;
    formEditor.select(null);
    surface.removeAttribute('data-admin-drawer-editing');
    setTitle('Templates');
    [...editors, ...created].forEach((editor) => { editor.hidden = true; });
    created.forEach((editor) => editor.remove());
    created = [];
    const selected = nav.querySelector('[aria-pressed="true"]')?.getAttribute('data-template-section');
    content.dataset.adminProductSelected = selected ?? section;
    content.dataset.adminProductSection = content.dataset.adminProductSelected;
    onShow(content.dataset.adminProductSelected);
  };
  // Cancel and the x beside the Editor's heading: the focus goes to the card of the template that was open, or to Add New when it was never saved.
  leaveEditor = () => {
    const id = [...editors, ...created].find((editor) => !editor.hidden)?.dataset.templateId;
    leave();
    addNew.button.focus();
    if (id) toCard(id);
  };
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
   * part is built in, is selected and the Editor controls it. `sent`: with what WEX sent in place of its own;
   * `conditions`: with where it is shown. @param {string} id @param {'sent' | 'conditions'} [into] */
  const open = (id, into) => {
    const saved = library.find(id);
    const editor = [...editors, ...created].find((candidate) => candidate.dataset.templateId === id) ?? (saved && addEditor(saved.kind, id, nameOf(saved)));
    if (!editor) return;
    // Shown once its stored template is; when that could not be read it opens as it is, and nothing is written over it.
    opening = editor;
    void (templateStoreFor(editor)?.load() ?? Promise.resolve()).then(() => {
      if (opening !== editor) return;
      if (into === 'sent') templateStoreFor(editor)?.takeSent();
      show(editor);
      if (into === 'conditions') formEditor.openConditions();
    });
  };
  openTemplate = open;
  /** Shows one editor in the editor view, its first field selected. @param {HTMLElement} editor */
  const show = (editor) => {
    opening = null;
    units.forEach((unit) => { unit.hidden = true; });
    [...editors, ...created].forEach((candidate) => { candidate.hidden = candidate !== editor; });
    content.dataset.adminProductSelected = editor.dataset.adminProductEditor;
    content.dataset.adminProductSection = editor.dataset.adminProductEditor;
    surface.toggleAttribute('data-admin-drawer-editing', true);
    formEditor.select(editor.querySelector(':scope > [data-field-name]:not([hidden])'));
    setTitle(editor.dataset.adminTemplateName ?? 'Templates');
  };
  // A wireframe in Add New: a fresh blank editor for its kind, its path assigned, with its one shell. Leaving it shows a
  // section the new template is in.
  create = (name) => {
    navButton(sections.find(({ title }) => templateId(title) === from)?.names.includes(name) ? from : allTemplates)?.click();
    formEditor.select(null);
    const editor = templateEditor(document, name, { path: pathOf(name) });
    editor.hidden = false;
    editors.at(-1)?.after(editor);
    openTemplateStore(shell, editor);
    created.push(editor);
    show(editor);
  };

  main.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest('[data-admin-template-open]');
    if (card instanceof HTMLElement && card.dataset.adminTemplateOpen) open(card.dataset.adminTemplateOpen);
    // In the editor the canvas answers clicks itself (admin-station-template-canvas.js).
  });
  // Choosing a section in the navigation while editing leaves the editor for that section's cards.
  nav.addEventListener('click', () => { opening = null; leave(); });
  // With nothing made yet Templates opens on Add New, otherwise on the templates (Owner-directed, 28 December 2026); not when another
  // place was chosen meanwhile.
  void read.then(() => {
    if (isEmpty() && !adding && !opening && !surface.hasAttribute('data-admin-drawer-editing') && nav.querySelector('[aria-pressed="true"]') === navButton(allTemplates)) startAdding();
  });
  // What was just saved or published is in the lists at once.
  for (const name of [ADMIN_TEMPLATE_SAVE_EVENT, ADMIN_TEMPLATE_PUBLISH_EVENT]) {
    surface.addEventListener(name, (event) => { if (event instanceof CustomEvent) library.keep(event.detail.template); });
  }
}
