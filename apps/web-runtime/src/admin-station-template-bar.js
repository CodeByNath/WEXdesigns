import { createSystemIcon } from './admin-station-system-icons.js';
import { previewTemplateMenus } from './admin-station-template-menus.js';

export const ADMIN_TEMPLATE_SAVE_EVENT = 'wex:admin-template-save';
export const ADMIN_TEMPLATE_PUBLISH_EVENT = 'wex:admin-template-publish';
export const ADMIN_TEMPLATE_PERSIST_FAILED_EVENT = 'wex:admin-template-persist-failed';

/**
 * The template editor's top bar (Owner-directed, 24 December 2026): the device switcher in the middle, and at the end an eye that previews, then a
 * split button: Publish, and beside it a chevron whose menu lists Preview, Save, Display Conditions (a Header or a Footer that is stored), Undo, Discard and Cancel. It is the
 * frame's first row, outside everything that scrolls, so it is always in view.
 * Save and Publish go through the host's template adapter (ADR 0047) and announce themselves once it has confirmed them.
 * @param {Document} document @param {HTMLElement} devices @param {() => void} leave
 */
export function createTemplateBar(document, devices, leave) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-bar';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Template actions');
  element.hidden = true;
  // A split button: Publish acts at once; the chevron beside it only opens the menu, which does not list Publish.
  const publish = document.createElement('button');
  publish.type = 'button';
  publish.className = 'wex-button wex-button--small wex-button--primary';
  publish.textContent = 'Publish';
  publish.disabled = true;
  const root = document.createElement('div');
  root.className = 'wex-admin-shell__drawer-action-menu';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-button wex-button--small wex-button--primary wex-action-button-icon-only--small';
  toggle.setAttribute('aria-label', 'More actions');
  toggle.title = 'More actions';
  toggle.setAttribute('aria-haspopup', 'menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'admin-template-editor-action-choices');
  toggle.append(createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.id = 'admin-template-editor-action-choices';
  menu.className = 'wex-dropdown-menu--default wex-admin-shell__drawer-action-choices';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Editor actions');
  menu.hidden = true;
  /** @param {string} text */
  const menuItem = (text) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--default';
    item.setAttribute('role', 'menuitem');
    item.textContent = text;
    menu.append(item);
    return item;
  };
  // Preview leads the menu and is always offered; while previewing, Edit in the bar goes back. Undo is one step back,
  // Discard all of them. Cancel is last and always there, to leave the editor.
  const preview = menuItem('Preview');
  const save = menuItem('Save');
  const conditions = menuItem('Display Conditions');
  const undo = menuItem('Undo');
  const discardAll = menuItem('Discard');
  const cancel = menuItem('Cancel');
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small';
  edit.setAttribute('aria-label', 'Edit');
  edit.title = 'Edit';
  edit.append(createSystemIcon(document, 'pencil-square'));
  edit.hidden = true;
  // Preview in one click, before Publish; while previewing Edit, a pencil, takes its place (Owner-directed, 28 December 2026).
  const eye = document.createElement('button');
  eye.type = 'button';
  eye.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small';
  eye.setAttribute('aria-label', 'Preview');
  eye.title = 'Preview';
  eye.append(createSystemIcon(document, 'eye'));
  root.append(publish, toggle, menu);
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-bar__actions';
  actions.append(eye, edit, root);
  element.append(devices, actions);

  const closeMenu = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => {
    conditions.hidden = !conditionsOf.offered();
    if (menu.hidden) { menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); } else closeMenu();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeMenu();
    toggle.focus();
  });
  document.addEventListener('click', (event) => { if (!(event.target instanceof Node) || !root.contains(event.target)) closeMenu(); });

  /** @type {(on: boolean) => void} */ let previewed = () => {};
  /** Shows the page alone (admin-station-template-preview.css), or the Editor again. @param {boolean} on */
  const setPreview = (on) => {
    element.toggleAttribute('data-template-previewing', on);
    eye.hidden = on;
    edit.hidden = !on;
    preview.hidden = on;
    previewTemplateMenus(document, on);
    previewed(on);
  };
  const leavePreview = () => { setPreview(false); eye.focus(); };
  for (const each of [eye, preview]) each.addEventListener('click', () => { closeMenu(); setPreview(true); edit.focus(); });
  edit.addEventListener('click', leavePreview);
  /** The Modal keeps Escape from the page, so the bar listens on itself too. @param {KeyboardEvent} event */
  const onEscape = (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !element.hasAttribute('data-template-previewing')) return;
    event.preventDefault();
    leavePreview();
  };
  element.addEventListener('keydown', onEscape);
  document.addEventListener('keydown', onEscape);

  /** @type {() => void} */ let undoStep = () => {};
  /** @type {() => void} */ let discard = () => {};
  /** @type {(action: 'save' | 'publish') => void} */ let persist = () => {};
  let conditionsOf = { offered: () => false, open: () => {} };
  conditions.addEventListener('click', () => { closeMenu(); conditionsOf.open(); });
  // The menu stays open for another step back; with none left it closes.
  undo.addEventListener('click', () => { undoStep(); if (menu.hidden) toggle.focus(); });
  cancel.addEventListener('click', () => { closeMenu(); leave(); });
  publish.addEventListener('click', () => {
    closeMenu();
    persist('publish');
  });
  save.addEventListener('click', () => {
    closeMenu();
    persist('save');
    toggle.focus();
  });
  discardAll.addEventListener('click', () => { closeMenu(); discard(); toggle.focus(); });

  /** Each action is offered only when it does something; Preview and Cancel always are. Publish waits while one is written.
   * @param {import('./admin-station-template-configuration.js').TemplateState | null} state */
  const refresh = (state) => {
    publish.disabled = !state?.publishable || state.busy;
    save.hidden = !state?.saveable || state.busy;
    undo.hidden = !state?.canUndo;
    discardAll.hidden = !state?.changed || state.busy;
    if (undo.hidden) closeMenu();
  };

  return {
    element, refresh, setPreview,
    /** The open template's name is for screen readers only: the Editor's heading shows it. With none the bar is hidden. @param {string | null} template */
    show: (template) => { element.hidden = template === null; element.setAttribute('aria-label', `${template ?? 'Template'} actions`); },
    /** @param {(on: boolean) => void} run */ onPreview: (run) => { previewed = run; },
    /** @param {() => void} run */ onUndo: (run) => { undoStep = run; },
    /** @param {(action: 'save' | 'publish') => void} run */ onPersist: (run) => { persist = run; },
    /** @param {() => void} run */ onDiscard: (run) => { discard = run; },
    /** @param {{ offered: () => boolean, open: () => void }} work */ onConditions: (work) => { conditionsOf = work; },
  };
}
