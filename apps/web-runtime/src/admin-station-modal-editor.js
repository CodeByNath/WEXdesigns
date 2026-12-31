/**
 * The Admin Modal Editor shell: a centred Header, Body and Footer frame over the Admin Body, following the
 * Drawer: its header, footer, menu, button and mode handle styles, its footer order of Publish, Save and
 * Discard, and its place beside the Sidebar. The requester supplies the label,
 * the Body content and what the actions do; the shell never holds domain data or infers readiness. Three
 * width modes (Default, Wide, Full) are chosen with the handle on its left edge, as on the Drawer.
 */
import { closeAdminDrawer } from './admin-station-drawer.js';
import { mountModeHandle } from './admin-station-mode-handle.js';
import { createMoreActionIcon, createSystemIcon } from './admin-station-system-icons.js';

/** @typedef {'default' | 'wide' | 'full'} AdminModalMode */
/** @typedef {'publish' | 'save' | 'discard'} AdminModalAction */
/** @typedef {'reset' | 'remove'} AdminModalMenuAction */
/** @typedef {{ dirty: boolean, publishable: boolean, saveable: boolean }} AdminModalChoiceState */
/** @typedef {AdminModalChoiceState & { canUndo: boolean }} AdminModalState */
/**
 * @typedef {{ owner: string, label: string, icon: import('./admin-station-system-icons.js').SystemIconName, body: Element | DocumentFragment,
 *   trigger?: HTMLElement, layout?: 'sections', mode?: AdminModalMode, footer?: boolean, dismiss?: boolean,
 *   action?: HTMLElement, choices?: HTMLElement,
 *   actions: { state: () => AdminModalState, undo: () => void, menu: () => Array<{ action: AdminModalMenuAction, disabled: boolean }>,
 *     run: (action: AdminModalAction | AdminModalMenuAction) => unknown },
 *   onClose?: () => void }} AdminModalRequest
 */

/** @type {readonly AdminModalMode[]} */
const MODES = ['default', 'wide', 'full'];
/** @type {ReadonlyArray<readonly [AdminModalAction, string]>} */
const ACTIONS = [['publish', 'Publish'], ['save', 'Save'], ['discard', 'Discard']];
/** @type {Record<AdminModalMenuAction, string>} */
const MENU_LABELS = { reset: 'Reset', remove: 'Remove' };

/**
 * The Drawer editor's order: Publish leads when there is something to publish, otherwise Save, then Discard.
 * With nothing to publish, Publish stays listed, disabled, so an untouched record offers only a disabled
 * Publish and the button is disabled.
 * @param {AdminModalChoiceState} state
 * @returns {Array<{ action: AdminModalAction, disabled: boolean }>}
 */
export function modalActionChoices({ dirty, publishable, saveable }) {
  /** @param {AdminModalAction} action @param {boolean} [disabled] */
  const choice = (action, disabled = false) => ({ action, disabled });
  return [
    ...(publishable ? [choice('publish')] : []),
    ...(dirty ? [choice('save', !saveable), choice('discard')] : []),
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
 * changes, as the Drawer's Cancel and Close do; nothing is saved unless an action is chosen. Asking again for
 * the same owner keeps the open one.
 * @param {HTMLElement} shell @param {AdminModalRequest} request
 */
export function openAdminModalEditor(shell, { owner, label, icon, body, actions, onClose, trigger, layout, mode = 'default', footer: withFooter = true, dismiss: withDismiss = true, action: headerAction, choices }) {
  const current = openModals.get(shell);
  if (current?.owner === owner) return null;
  current?.close(false);
  closeAdminDrawer(shell);

  const document = shell.ownerDocument;
  const view = document.defaultView;
  const modal = element(document, 'div', 'wex-admin-modal');
  modal.dataset.adminModalOwner = owner;
  const surface = element(document, 'div', 'wex-admin-modal__surface');
  surface.dataset.adminModalMode = 'default';
  const frame = element(document, 'div', 'wex-admin-modal__frame');
  frame.setAttribute('role', 'dialog');
  frame.setAttribute('aria-label', label);
  const handle = button(document, 'wex-button wex-button--small wex-button--subtle wex-admin-shell__drawer-mode-control');
  handle.setAttribute('aria-label', 'Drag to resize editor');

  const header = element(document, 'header', 'wex-admin-shell__drawer-header wex-admin-modal__header');
  const start = element(document, 'div', 'wex-admin-shell__drawer-header-start');
  const tile = element(document, 'span', 'wex-action-button-icon-only--default wex-action-button-icon-only--circular wex-admin-shell__drawer-header-icon');
  tile.setAttribute('aria-hidden', 'true');
  tile.append(createSystemIcon(document, icon));
  const title = element(document, 'span', 'wex-admin-shell__drawer-header-label wex-component-title');
  title.textContent = label;
  start.append(tile, title);
  const headerActions = element(document, 'div', 'wex-admin-shell__drawer-header-actions');
  const optionsRoot = element(document, 'div', 'wex-admin-shell__drawer-header-menu');
  const optionsToggle = button(document, 'wex-button wex-button--default wex-button--subtle wex-option-button--default', 'Edit options');
  optionsToggle.append(createMoreActionIcon(document));
  const optionsList = menuList(document, 'wex-admin-shell__drawer-header-menu-list', 'Edit options');
  const options = dropdown(optionsToggle, optionsList);
  optionsRoot.append(optionsToggle, optionsList);
  const dismiss = button(document, 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular', 'Close');
  dismiss.append(createSystemIcon(document, 'x'));
  // Each requester chooses its own Header; one that leaves out Close (`dismiss: false`) changes no other modal.
  // One may have its own button in place of the options menu (`action`), when it has nothing to list there.
  headerActions.append(headerAction ?? optionsRoot, ...(withDismiss ? [dismiss] : []));
  header.append(start, headerActions);

  const content = element(document, 'div', 'wex-admin-modal__body');
  content.append(body);
  // The sections layout is the service Drawer's Full frame (navigation, main content, connections shells): the
  // Drawer's layout rules carry a matching selector for a modal marked this way, so both use one definition.
  if (layout === 'sections') {
    modal.dataset.adminDrawerMode = 'full';
    content.dataset.adminDrawerSection = 'presentation';
  }

  const footer = element(document, 'footer', 'wex-admin-shell__drawer-footer wex-admin-modal__footer');
  const cancel = button(document, 'wex-button wex-button--small wex-button--neutral');
  cancel.textContent = 'Cancel';
  const footerActions = element(document, 'div', 'wex-admin-shell__drawer-footer-actions');
  /** One step back; Discard, in the menu, reverts the whole session. */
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
  // One that takes a decision, and has nothing to save, brings its own buttons (`choices`, ADR 0064); leaving it then cancels nothing.
  if (choices) cancel.textContent = 'Close';
  footer.append(cancel, choices ?? footerActions);

  // A requester that only presents (nothing to save) may leave the footer out.
  frame.append(header, content, ...(withFooter ? [footer] : []));
  surface.append(frame, handle);
  modal.append(surface);

  let busy = false;
  /** Where focus goes when the control holding it becomes unavailable. */
  const fallback = withDismiss ? dismiss : headerAction ?? optionsToggle;
  const currentMode = () => /** @type {AdminModalMode} */ (surface.dataset.adminModalMode);

  const menuItems = actions.menu().map(({ action }) => {
    const item = menuItem(document, MENU_LABELS[action]);
    optionsList.append(item);
    return { action, item };
  });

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
    const offered = actions.menu();
    for (const { action, item } of menuItems) item.disabled = busy || offered.find((entry) => entry.action === action)?.disabled !== false;
    // A control that just became unavailable would drop the focus out of the modal.
    if (held && 'disabled' in held && held.disabled === true && frame.contains(held)) fallback.focus();
  }

  /** Rendered width per mode, measured from the mode rules. */
  function modeWidths() {
    const chosen = currentMode();
    const widths = MODES.map((mode) => { surface.dataset.adminModalMode = mode; return { mode, width: surface.getBoundingClientRect().width }; });
    surface.dataset.adminModalMode = chosen;
    return widths;
  }
  /** Wide exists only where it is wider than Default. */
  function availableModes() {
    const widths = modeWidths();
    const narrow = widths[0]?.width ?? 0;
    return widths.filter((entry) => entry.mode !== 'wide' || entry.width > narrow + 1);
  }
  /** As with the Drawer: filling the width beside the Sidebar, the handle sits on their shared seam. */
  function syncSeam() {
    handle.toggleAttribute('data-admin-drawer-mode-control-seam', surface.getBoundingClientRect().width >= modal.getBoundingClientRect().width - 1);
  }
  /** @param {AdminModalMode} mode */
  function setMode(mode) {
    surface.dataset.adminModalMode = availableModes().some((entry) => entry.mode === mode) ? mode : 'default';
    syncSeam();
  }
  const resized = () => setMode(currentMode());

  const main = shell.querySelector('[data-admin-station-region="main"]');
  let pressedInside = false;
  const pressed = (/** @type {Event} */ event) => { pressedInside = event.composedPath().includes(surface); };
  /** As with the Drawer, a click outside closes it; the Sidebar's own controls do not. @param {Event} event */
  const outside = (event) => {
    const path = event.composedPath();
    for (const menu of [options, commands]) { if (!path.includes(menu.toggle) && !path.includes(menu.list)) menu.close(); }
    // A drag that began inside and ended outside is part of the gesture.
    if (pressedInside) { pressedInside = false; return; }
    if (path.includes(surface) || (trigger && path.includes(trigger))) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-sidebar-control], .wex-admin-shell__sidebar-tab--group')) return;
    // Without Close, only choosing another place in the Sidebar leaves it.
    if (!withDismiss && !target?.closest('[data-admin-station-region="sidebar"]')) return;
    close(false);
  };

  /** @param {boolean} [restoreFocus] */
  function close(restoreFocus = true) {
    if (openModals.get(shell)?.close !== close) return;
    openModals.delete(shell);
    document.removeEventListener('pointerdown', pressed, true);
    document.removeEventListener('click', outside);
    view?.removeEventListener('resize', resized);
    modal.remove();
    delete shell.dataset.adminModal;
    if (main instanceof HTMLElement) main.inert = false;
    trigger?.setAttribute('aria-expanded', 'false');
    onClose?.();
    if (restoreFocus) trigger?.focus();
  }

  /** @param {AdminModalAction | AdminModalMenuAction} action @param {HTMLButtonElement} from */
  async function run(action, from) {
    busy = true; from.focus(); refresh();
    try {
      await actions.run(action);
    } finally {
      busy = false; refresh();
      if (frame.isConnected && !frame.contains(document.activeElement)) (actionToggle.disabled ? fallback : actionToggle).focus();
    }
  }

  for (const { action, item } of items) {
    item.addEventListener('click', () => {
      if (item.disabled || item.hidden || busy) return;
      commands.close();
      void run(action, actionToggle);
    });
  }
  for (const { action, item } of menuItems) {
    item.addEventListener('click', () => {
      if (item.disabled || busy) return;
      options.close();
      void run(action, optionsToggle);
    });
  }
  undo.addEventListener('click', () => { commands.close(); actions.undo(); refresh(); });
  cancel.addEventListener('click', () => close());
  dismiss.addEventListener('click', () => close());
  surface.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault(); event.stopPropagation();
    const menu = [options, commands].find(({ list }) => !list.hidden);
    if (menu) { menu.close(); menu.toggle.focus(); } else if (withDismiss) close();
  });
  mountModeHandle(handle, {
    surface,
    isOpen: () => surface.isConnected,
    mode: currentMode,
    setMode,
    modeAfter: (mode, direction) => {
      const width = modeWidths().find((entry) => entry.mode === mode)?.width ?? 0;
      const candidates = availableModes()
        .filter((entry) => (direction === 'decrease' ? entry.width > width : entry.width < width))
        .sort((a, b) => (direction === 'decrease' ? a.width - b.width : b.width - a.width));
      return candidates[0]?.mode ?? mode;
    },
    widthOf: (mode) => modeWidths().find((entry) => entry.mode === mode)?.width ?? 0,
    // Without Close, narrowing past the narrowest mode does not close it either.
    close: () => { if (withDismiss) close(); },
    // Centred: it grows evenly on both sides while the handle stays under the pointer.
    edges: 2,
  });

  openModals.set(shell, { owner, close });
  shell.append(modal);
  shell.dataset.adminModal = 'open';
  if (main instanceof HTMLElement) main.inert = true;
  trigger?.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', pressed, true);
  document.addEventListener('click', outside);
  view?.addEventListener('resize', resized);
  // The requester may open it in another mode; it falls back to Default where that mode does not exist.
  setMode(mode);
  refresh();
  return { close, refresh };
}
