import { drawerActionChoices } from './admin-station-drawer-footer.js';
import { templateChangeCount } from './admin-station-template-history.js';
import { createSystemIcon } from './admin-station-system-icons.js';

const EDITOR_ACTIONS = /** @type {const} */ ([['publish', 'Publish'], ['save', 'Save'], ['discard', 'Discard']]);
export const ADMIN_TEMPLATE_SAVE_EVENT = 'wex:admin-template-save';
export const ADMIN_TEMPLATE_PUBLISH_EVENT = 'wex:admin-template-publish';

/**
 * The template editor's top bar (Owner-directed, 24 December 2026): the device switcher in the middle, and at the end the
 * Publish button whose menu lists Preview, Publish, Save, Undo (one step back) and Discard, offered as the service Editor offers
 * them (`drawerActionChoices`, editing), and Cancel last, always there to leave the editor. It is the
 * frame's first row, outside everything that scrolls, so it is always in view.
 * No template host stores anything yet: Save and Publish only announce themselves.
 * @param {Document} document @param {HTMLElement} devices @param {() => void} leave
 */
export function createTemplateBar(document, devices, leave) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-bar';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Template actions');
  element.hidden = true;
  const root = document.createElement('div');
  root.className = 'wex-admin-shell__drawer-action-menu';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-button wex-button--small wex-button--primary wex-action-button-label-only--small-menu';
  toggle.setAttribute('aria-haspopup', 'menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'admin-template-editor-action-choices');
  const label = document.createElement('span');
  toggle.append(label, createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.id = 'admin-template-editor-action-choices';
  menu.className = 'wex-dropdown-menu--default wex-admin-shell__drawer-action-choices';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Editor actions');
  menu.hidden = true;
  // Preview leads the menu and is always offered; while previewing, Edit in the bar goes back.
  const preview = document.createElement('button');
  preview.type = 'button';
  preview.className = 'wex-dropdown-menu__item--default';
  preview.setAttribute('role', 'menuitem');
  preview.textContent = 'Preview';
  menu.append(preview);
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'wex-button wex-button--small wex-button--neutral';
  edit.textContent = 'Edit';
  edit.hidden = true;
  for (const [action, text] of EDITOR_ACTIONS) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--default';
    item.setAttribute('role', 'menuitem');
    item.dataset.adminEditorAction = action;
    item.textContent = text;
    item.hidden = true;
    menu.append(item);
  }
  // Undo sits above Discard: one step back, then all of them.
  const undo = document.createElement('button');
  undo.type = 'button';
  undo.className = 'wex-dropdown-menu__item--default';
  undo.setAttribute('role', 'menuitem');
  undo.textContent = 'Undo';
  undo.hidden = true;
  menu.querySelector('[data-admin-editor-action="discard"]')?.before(undo);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'wex-dropdown-menu__item--default';
  cancel.setAttribute('role', 'menuitem');
  cancel.textContent = 'Cancel';
  menu.append(cancel);
  root.append(toggle, menu);
  const actions = document.createElement('div');
  actions.className = 'wex-admin-template-bar__actions';
  actions.append(edit, root);
  element.append(devices, actions);

  const closeMenu = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => {
    if (menu.hidden) { menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); } else closeMenu();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeMenu();
    toggle.focus();
  });
  document.addEventListener('click', (event) => { if (!(event.target instanceof Node) || !root.contains(event.target)) closeMenu(); });

  /** Shows the page alone (admin-station-template-preview.css), or the Editor again. @param {boolean} on */
  const setPreview = (on) => {
    element.toggleAttribute('data-template-previewing', on);
    edit.hidden = !on;
    preview.hidden = on;
  };
  const leavePreview = () => { setPreview(false); toggle.focus(); };
  preview.addEventListener('click', () => { closeMenu(); setPreview(true); edit.focus(); });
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
  // The menu stays open for another step back; with none left it closes.
  undo.addEventListener('click', () => { undoStep(); if (menu.hidden) toggle.focus(); });
  cancel.addEventListener('click', () => { closeMenu(); leave(); });
  const choiceItems = /** @type {HTMLButtonElement[]} */ ([...menu.querySelectorAll('[data-admin-editor-action]')]);
  for (const item of choiceItems) {
    item.addEventListener('click', () => {
      if (item.disabled || item.hidden) return;
      closeMenu();
      const action = item.dataset.adminEditorAction;
      if (action === 'discard') discard();
      else element.dispatchEvent(new CustomEvent(action === 'publish' ? ADMIN_TEMPLATE_PUBLISH_EVENT : ADMIN_TEMPLATE_SAVE_EVENT, { bubbles: true }));
      toggle.focus();
    });
  }

  /** Untouched: a disabled Publish above Cancel; once edited, Publish leads with Save and Discard listed. @param {Element | null} form */
  const refresh = (form) => {
    const steps = form ? templateChangeCount(form) : 0;
    const choices = drawerActionChoices({ dirty: steps > 0, publishable: steps > 0, viewEdit: true, editing: true });
    const enabled = choices.filter((choice) => !choice.disabled);
    const main = enabled[0] ?? choices[0];
    for (const item of choiceItems) {
      const choice = choices.find((candidate) => candidate.action === item.dataset.adminEditorAction);
      item.hidden = !choice;
      item.disabled = choice?.disabled === true;
      item.toggleAttribute('data-admin-drawer-action-main', enabled[0]?.action === item.dataset.adminEditorAction);
    }
    label.textContent = main?.label ?? '';
    // The button always opens its menu, for Cancel; with nothing to publish it only looks darker.
    toggle.toggleAttribute('data-template-unchanged', enabled.length === 0);
    undo.hidden = steps === 0;
    if (steps === 0) closeMenu();
  };

  return {
    element, refresh, setPreview,
    /** The open template's name is for screen readers only: the Editor's heading shows it. With none the bar is hidden. @param {string | null} template */
    show: (template) => { element.hidden = template === null; element.setAttribute('aria-label', `${template ?? 'Template'} actions`); },
    /** @param {() => void} run */ onUndo: (run) => { undoStep = run; },
    /** @param {() => void} run */ onDiscard: (run) => { discard = run; },
  };
}
