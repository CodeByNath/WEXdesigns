import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';
import { createSectionHead, createSectionNav } from './admin-station-product-sections.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

export const TEMPLATE_EDITOR_OWNER = 'templates';
const ALL_TEMPLATES = 'All Templates';

/** @typedef {ReadonlyArray<readonly [title: string, names: readonly string[]]>} TemplateGroups */

/** @param {string} name */
const templateId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/**
 * One card per kind of template: its title with the three dots menu and Remove at the top end, then its
 * wireframe. The wireframe is the shortcut that will open the kind's content editor. The menu, Remove and the
 * shortcut open nothing yet.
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
  open.setAttribute('aria-label', `Edit ${name} template`);
  open.append(createTemplateWireframe(document, name));
  item.append(head, open);
  return item;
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
 * Nothing is saved, so there is no footer.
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
  main.append(...units);
  // Only presentation for now: no connections shell (the cards' shell takes its room) and no footer.
  const body = document.createDocumentFragment();
  body.append(main);
  const modal = openAdminModalEditor(shell, {
    owner: TEMPLATE_EDITOR_OWNER, label: 'Templates', icon: 'layers', body, trigger, layout: 'sections', mode: 'full', footer: false,
    actions: {
      state: () => ({ dirty: false, publishable: false, saveable: false, canUndo: false }),
      undo: () => {},
      menu: () => [],
      run: () => {},
    },
  });
  if (!modal) return;
  const content = main.parentElement;
  if (!(content instanceof HTMLElement)) return;
  /** Only the shown section is in the main content shell. @param {string} id */
  const onShow = (id) => units.forEach((unit) => { unit.hidden = unit.dataset.adminTemplateUnit !== id; });
  content.prepend(createSectionNav(content, sections.map(([title]) => ({ id: templateId(title), label: title })), { label: 'Template sections', onShow }));
}
