import { createRowList } from './admin-station-module-rows.js';
import { createOverviewFrame } from './admin-station-overview.js';
import { openTemplateEditor } from './admin-station-template-editor.js';

export const TEMPLATES_OWNER = 'templates';

/**
 * The Templates groups and what each holds, in the Owner's order (6 December 2026). Each name is a kind of template,
 * not a single template; the rows' edit buttons and the plus menus open nothing yet.
 */
export const templateGroups = Object.freeze(/** @type {Array<readonly [title: string, names: readonly string[]]>} */ ([
  ['Template Parts', ['Header', 'Footer', 'Sidebar', 'Navigation']],
  ['Page Templates', ['Single Page', 'Search Results', 'Archive', '404 Page', 'Dynamic Detail']],
  ['Section Templates', ['Hero', 'Content', 'Services Grid', 'Call to Action', 'Testimonials']],
]));

/** Mounts the Templates workspace: one module for each group, side by side, on the shared module frame and rows.
 * @param {HTMLElement} shell
 */
export function mountTemplatesBody(shell) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;

  const document = shell.ownerDocument;
  const page = document.createElement('div'); page.className = 'wex-admin-templates';
  const modules = document.createElement('div'); modules.className = 'wex-admin-modules';
  templateGroups.forEach(([title, names], place) => {
    const titleId = `wex-admin-templates-module-${place + 1}`;
    // Template Parts' Add New opens the template editor (Owner-directed, 6 December 2026); the others open nothing yet.
    // It opens after the menu's click has finished, with the plus button as its trigger, as Foundation's Add New does.
    const onAddNew = place === 0 ? () => document.defaultView?.setTimeout(() => {
      const plus = frame.querySelector('.wex-admin-overview__scope > button');
      if (plus instanceof HTMLElement) openTemplateEditor(shell, templateGroups, plus);
    }, 0) : undefined;
    const frame = createOverviewFrame(document, { title, titleId, onAddNew });
    frame.append(createRowList(document, titleId, names));
    modules.append(frame);
  });
  page.append(modules);
  main.replaceChildren(page);
}
