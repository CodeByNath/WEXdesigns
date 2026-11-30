/**
 * The Admin Modal Editor shell: a centred Header, Body and Footer frame over the Admin Body, built with the
 * Drawer's header, footer, menu and button styles. The requester supplies the label, the Body content and
 * what the actions do; the shell never holds domain data or infers readiness. Three width modes (Default,
 * Wide, Full width) are chosen from the Header's three-dots menu.
 */
import { closeAdminDrawer } from './admin-station-drawer.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';

/** @typedef {'default' | 'wide' | 'full'} AdminModalMode */
/** @typedef {'publish' | 'save' | 'reset'} AdminModalAction */
/** @typedef {{ canUndo: boolean, dirty: boolean, publishable: boolean, resettable: boolean }} AdminModalState */
/**
 * @typedef {{ owner: string, label: string, body: Element, trigger?: HTMLElement,
 *   actions: { state: () => AdminModalState, undo: () => void, run: (action: AdminModalAction) => unknown },
 *   onClose?: () => void }} AdminModalRequest
 */

/** @type {ReadonlyArray<readonly [AdminModalMode, string]>} */
const MODES = [['default', 'Default'], ['wide', 'Wide'], ['full', 'Full width']];
/** @type {ReadonlyArray<readonly [AdminModalAction, string]>} */
const ACTIONS = [['publish', 'Publish'], ['save', 'Save'], ['reset', 'Reset']];

/**
 * The Drawer's order of next action: Publish leads when it applies, otherwise Save, then Reset. Publish stays
 * listed, disabled, when it does not apply, so an untouched record offers only a disabled Publish.
 * @param {Omit<AdminModalState, 'canUndo'>} state
 * @returns {Array<{ action: AdminModalAction, disabled: boolean }>}
 */
export function modalActionChoices({ dirty, publishable, resettable }) {
  /** @param {AdminModalAction} action @param {boolean} [disabled] */
  const choice = (action, disabled = false) => ({ action, disabled });
  return [
    ...(publishable ? [choice('publish')] : []),
    ...(dirty ? [choice('save')] : []),
    ...(resettable ? [choice('reset')] : []),
    ...(publishable ? [] : [choice('publish', true)]),
  ];
}

/** @type {WeakMap<Element, { owner: string, close: (restoreFocus?: boolean) => void }>} */
const openModals = new WeakMap();

/** @param {Element} shell */
export function closeAdminModalEditor(shell) {
  openModals.get(shell)?.close();
}

/** @param {Document} document @param {string} tag @param {string} className */
function element(document, tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

/** @param {Document} document @param {string} className @param {string} [label] */
function button(document, className, label) {
  const node = /** @type {HTMLButtonElement} */ (element(document, 'button', className));
  node.type = 'button';
  if (label) { node.setAttribute('aria-label', label); node.title = label; }
  return node;
}

/**
 * A toggle with its Dropdown Menu list, with the Drawer's keyboard behaviour. Only the keyboard moves focus
 * into the list.
 * @param {HTMLButtonElement} toggle @param {HTMLElement} list
 */
function dropdown(toggle, list) {
  const document = toggle.ownerDocument;
  toggle.setAttribute('aria-haspopup', 'menu');
  const close = () => { list.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  const open = () => { list.hidden = false; toggle.setAttribute('aria-expanded', 'true'); };
  const items = () => [...list.querySelectorAll('button')].filter((item) => !item.hidden && !item.disabled);
  close();
  toggle.addEventListener('click', () => { if (list.hidden) open(); else close(); });
  toggle.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault(); open();
    (event.key === 'ArrowUp' ? items().at(-1) : items()[0])?.focus();
  });
  list.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') { close(); toggle.focus(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const found = items();
    const index = found.findIndex((item) => item === document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? found.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length;
    found[next]?.focus();
  });
  return { toggle, list, close };
}

/** @param {Document} document @param {string} className @param {string} label */
function menuList(document, className, label) {
  const list = element(document, 'div', `wex-dropdown-menu--default ${className}`);
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', label);
  return list;
}

/** @param {Document} document @param {string} text */
function menuItem(document, text) {
  const item = button(document, 'wex-dropdown-menu__item--default');
  item.setAttribute('role', 'menuitem');
  item.textContent = text;
  return item;
}

/**
 * Opens the Admin Modal Editor for one requester, replacing any open one. Closing keeps the requester's
 * changes, as closing the Drawer does; nothing is saved unless an action is chosen. Asking again for the
 * same owner keeps the open one.
 * @param {HTMLElement} shell @param {AdminModalRequest} request
 */
export function openAdminModalEditor(shell, { owner, label, body, actions, onClose, trigger }) {
  const current = openModals.get(shell);
  if (current?.owner === owner) return null;
  current?.close(false);
  closeAdminDrawer(shell);

  const document = shell.ownerDocument;
  const modal = element(document, 'div', 'wex-admin-modal');
  modal.dataset.adminModalOwner = owner;
  const frame = element(document, 'div', 'wex-admin-modal__frame');
  frame.dataset.adminModalMode = 'default';
  frame.setAttribute('role', 'dialog');
  frame.setAttribute('aria-label', label);

  const header = element(document, 'header', 'wex-admin-shell__drawer-header wex-admin-modal__header');
  const start = element(document, 'div', 'wex-admin-shell__drawer-header-start');
  const title = element(document, 'span', 'wex-admin-shell__drawer-header-label wex-component-title');
  title.textContent = label;
  start.append(title);
  const headerActions = element(document, 'div', 'wex-admin-shell__drawer-header-actions');
  const modeRoot = element(document, 'div', 'wex-admin-shell__drawer-header-menu');
  const modeToggle = button(document, 'wex-button wex-button--default wex-button--subtle wex-option-button--default', 'Modal size');
  modeToggle.append(createMoreActionIcon(document));
  const modeList = menuList(document, 'wex-admin-shell__drawer-header-menu-list', 'Modal size');
  const modes = dropdown(modeToggle, modeList);
  modeRoot.append(modeToggle, modeList);
  const dismiss = button(document, 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular', 'Close');
  dismiss.append(createSystemIcon(document, 'x'));
  headerActions.append(modeRoot, dismiss);
  header.append(start, headerActions);

  const content = element(document, 'div', 'wex-admin-modal__body');
  content.append(body);

  const footer = element(document, 'footer', 'wex-admin-shell__drawer-footer wex-admin-modal__footer');
  const footerActions = element(document, 'div', 'wex-admin-shell__drawer-footer-actions');
  const undo = button(document, 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small', 'Undo last change');
  undo.append(createSystemIcon(document, 'chevron-left'));
  const actionRoot = element(document, 'div', 'wex-admin-shell__drawer-action-menu');
  const actionToggle = button(document, 'wex-button wex-button--small wex-button--primary wex-action-button-label-only--small-menu');
  const actionLabel = document.createElement('span');
  actionToggle.append(actionLabel, createSystemIcon(document, 'chevron-down'));
  const actionList = menuList(document, 'wex-admin-shell__drawer-action-choices', 'Editor actions');
  const items = ACTIONS.map(([action, text]) => ({ action, text, item: menuItem(document, text) }));
  actionList.append(...items.map(({ item }) => item));
  const commands = dropdown(actionToggle, actionList);
  actionRoot.append(actionToggle, actionList);
  footerActions.append(undo, actionRoot);
  footer.append(footerActions);

  frame.append(header, content, footer);
  modal.append(frame);

  let busy = false;
  /** Shows what the requester reports as available. */
  function refresh() {
    const state = actions.state();
    const choices = modalActionChoices(state);
    const main = choices.find((choice) => !choice.disabled) ?? choices[0];
    for (const { action, item } of items) {
      const choice = choices.find((candidate) => candidate.action === action);
      item.hidden = !choice;
      item.disabled = choice?.disabled === true;
      item.toggleAttribute('data-admin-drawer-action-main', main?.action === action);
    }
    actionLabel.textContent = items.find(({ action }) => action === main?.action)?.text ?? '';
    const held = document.activeElement;
    actionToggle.disabled = busy || choices.every((choice) => choice.disabled);
    undo.disabled = busy || !state.canUndo;
    // A control that just became unavailable would drop the focus out of the modal.
    if ((held === undo && undo.disabled) || (held === actionToggle && actionToggle.disabled)) dismiss.focus();
  }

  /** The modes that change something at this width: Wide only where it is wider than Default. */
  function offerModes() {
    const chosen = frame.dataset.adminModalMode;
    const width = (/** @type {AdminModalMode} */ mode) => { frame.dataset.adminModalMode = mode; return frame.getBoundingClientRect().width; };
    const wider = width('wide') > width('default') + 1;
    frame.dataset.adminModalMode = chosen;
    modeList.replaceChildren(...MODES.filter(([mode]) => mode !== chosen && (mode !== 'wide' || wider)).map(([mode, text]) => {
      const item = menuItem(document, text);
      item.dataset.adminModalModeChoice = mode;
      item.addEventListener('click', () => { frame.dataset.adminModalMode = mode; modes.close(); modeToggle.focus(); });
      return item;
    }));
  }
  modeToggle.addEventListener('click', offerModes, true);
  modeToggle.addEventListener('keydown', offerModes, true);

  const main = shell.querySelector('[data-admin-station-region="main"]');
  let pressedInside = false;
  const pressed = (/** @type {Event} */ event) => { pressedInside = event.composedPath().includes(frame); };
  /** As with the Drawer, a click outside closes it; the Sidebar's own controls do not. @param {Event} event */
  const outside = (event) => {
    const path = event.composedPath();
    for (const menu of [modes, commands]) { if (!path.includes(menu.toggle) && !path.includes(menu.list)) menu.close(); }
    // A drag that began inside and ended outside is part of the gesture.
    if (pressedInside) { pressedInside = false; return; }
    if (path.includes(frame) || (trigger && path.includes(trigger))) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-sidebar-control], .wex-admin-shell__sidebar-tab--group')) return;
    close(false);
  };

  /** @param {boolean} [restoreFocus] */
  function close(restoreFocus = true) {
    if (openModals.get(shell)?.close !== close) return;
    openModals.delete(shell);
    document.removeEventListener('pointerdown', pressed, true);
    document.removeEventListener('click', outside);
    modal.remove();
    delete shell.dataset.adminModal;
    if (main instanceof HTMLElement) main.inert = false;
    trigger?.setAttribute('aria-expanded', 'false');
    onClose?.();
    if (restoreFocus) trigger?.focus();
  }

  undo.addEventListener('click', () => { commands.close(); actions.undo(); refresh(); });
  for (const { action, item } of items) {
    item.addEventListener('click', async () => {
      if (item.disabled || item.hidden || busy) return;
      commands.close();
      busy = true; actionToggle.focus(); refresh();
      try {
        await actions.run(action);
      } finally {
        busy = false; refresh();
        if (frame.isConnected && !frame.contains(document.activeElement)) (actionToggle.disabled ? dismiss : actionToggle).focus();
      }
    });
  }
  dismiss.addEventListener('click', () => close());
  frame.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault(); event.stopPropagation();
    const menu = [modes, commands].find(({ list }) => !list.hidden);
    if (menu) { menu.close(); menu.toggle.focus(); } else close();
  });

  openModals.set(shell, { owner, close });
  shell.append(modal);
  shell.dataset.adminModal = 'open';
  if (main instanceof HTMLElement) main.inert = true;
  trigger?.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', pressed, true);
  document.addEventListener('click', outside);
  refresh();
  return { close, refresh };
}
