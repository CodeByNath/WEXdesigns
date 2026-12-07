import { openTemplateEditor } from './admin-station-template-editor.js';

export const TEMPLATES_OWNER = 'templates';

/**
 * The Templates modal groups, in the Owner's order. Each name is a kind of template.
 */
export const templateGroups = Object.freeze(/** @type {Array<readonly [title: string, names: readonly string[]]>} */ ([
  ['Template Parts', ['Header', 'Footer', 'Sidebar', 'Navigation']],
  ['Page Templates', ['Single Page', 'Search Results', 'Archive', '404 Page', 'Dynamic Detail']],
  ['Section Templates', ['Hero', 'Content', 'Services Grid', 'Call to Action', 'Testimonials']],
]));

/** Opens the Templates modal from the main navigation, with no page body behind it.
 * @param {HTMLElement} shell @param {HTMLElement} trigger
 */
export function openTemplatesWorkspace(shell, trigger) {
  const main = shell.querySelector('[data-admin-station-region="main"]');
  if (!(main instanceof HTMLElement)) return;
  main.replaceChildren();
  openTemplateEditor(shell, templateGroups, trigger);
}
