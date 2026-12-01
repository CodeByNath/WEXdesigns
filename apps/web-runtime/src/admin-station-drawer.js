import { mountModeHandle } from './admin-station-mode-handle.js';
import { closeAdminDrawerDropdown, mountAdminDrawerNotifications } from './admin-station-drawer-notifications.js';
import { closeAdminDrawerActionMenu, exitAdminDrawerEditor, mountAdminDrawerFooter, setAdminDrawerActionState, setAdminDrawerViewEdit } from './admin-station-drawer-footer.js';
import { isAdminDrawerSidebar, resetAdminDrawerSidebar, setAdminDrawerSidebar } from './admin-station-drawer-sidebar.js';
import { isAdminDrawerHeaderContent, mountAdminDrawerHeader, resetAdminDrawerHeader, setAdminDrawerHeader } from './admin-station-drawer-header.js';

/** @typedef {'default' | 'half' | 'wide' | 'full'} AdminDrawerMode */
/** @typedef {import('./admin-station-drawer-header.js').AdminDrawerHeaderContent} AdminDrawerHeaderContent */
/** @typedef {{ owner: string, columns?: 1 | 2, viewEdit?: boolean, mode?: AdminDrawerMode, header?: AdminDrawerHeaderContent, sidebar?: import('./admin-station-drawer-sidebar.js').AdminDrawerSidebarTab[] }} AdminDrawerRequest */

export { setAdminDrawerHeader };

const ADMIN_DRAWER_REQUEST_EVENT = 'wex:admin-drawer-request';
const drawerModes = new Set(['default', 'half', 'wide', 'full']);
/** Half does not exist when it would be narrower than this (px): the Drawer jumps from Default to Full (Owner-directed, 2026-11-15). */
const HALF_MIN_WIDTH = 720;

/** @param {unknown} request @returns {request is AdminDrawerRequest} */
function isAdminDrawerRequest(request) {
  if (typeof request !== 'object' || request === null) return false;
  const candidate = /** @type {Record<string, unknown>} */ (request);
  return typeof candidate.owner === 'string'
    && candidate.owner.length > 0
    && (candidate.columns === undefined || candidate.columns === 1 || candidate.columns === 2)
    && (candidate.viewEdit === undefined || typeof candidate.viewEdit === 'boolean')
    && (candidate.mode === undefined || (typeof candidate.mode === 'string' && drawerModes.has(candidate.mode)))
    && (candidate.header === undefined || isAdminDrawerHeaderContent(candidate.header))
    && (candidate.sidebar === undefined || isAdminDrawerSidebar(candidate.sidebar));
}

/** @param {HTMLElement} shell */
function drawerShell(shell) {
  const drawer = shell.querySelector('[data-admin-drawer-shell]');
  return drawer instanceof HTMLElement ? drawer : null;
}

/**
 * Rendered Drawer width per mode, measured from the existing mode rules. Modes
 * are ordered by real width, so dragging the handle left (`decrease`) always
 * stretches the Drawer to the left (wider) and dragging right (`increase`)
 * always collapses it to the right (narrower), whatever the viewport size.
 * @param {HTMLElement} shell
 * @returns {Array<{ mode: AdminDrawerMode, width: number }>}
 */
function drawerModeWidths(shell) {
  const drawer = drawerShell(shell);
  if (!drawer) return [];
  const current = shell.dataset.adminDrawerMode;
  const widths = [...drawerModes].map((mode) => {
    shell.dataset.adminDrawerMode = mode;
    return { mode: /** @type {AdminDrawerMode} */ (mode), width: drawer.getBoundingClientRect().width };
  });
  if (current === undefined) delete shell.dataset.adminDrawerMode;
  else shell.dataset.adminDrawerMode = current;
  return widths;
}

/**
 * The modes that exist at this width. Half exists only when it is wider than
 * default and at least HALF_MIN_WIDTH. Wide (stops at 1000px, the whole width
 * within it) exists when it is wider than the mode below it. Full exists only
 * when the request declares two content columns.
 * @param {HTMLElement} shell
 */
function availableModeWidths(shell) {
  const widths = drawerModeWidths(shell);
  const width = (/** @type {AdminDrawerMode} */ mode) => widths.find((entry) => entry.mode === mode)?.width ?? 0;
  const halfExists = width('half') > width('default') + 1 && width('half') >= HALF_MIN_WIDTH;
  const below = halfExists ? width('half') : width('default');
  return widths.filter((entry) => {
    if (entry.mode === 'half') return halfExists;
    if (entry.mode === 'wide') return entry.width > below + 1;
    if (entry.mode === 'full') return drawerShell(shell)?.dataset.adminDrawerColumns === '2';
    return true;
  });
}

/** The requested mode, or the nearest wider one that exists at this width. @param {HTMLElement} shell @param {AdminDrawerMode} mode @returns {AdminDrawerMode} */
function fitMode(shell, mode) {
  const available = availableModeWidths(shell).map((entry) => entry.mode);
  /** @type {AdminDrawerMode[]} */
  const preference = [mode, 'default'];
  return preference.find((candidate) => available.includes(candidate)) ?? 'default';
}

/** Selects an already approved mode without reopening or resetting the requester.
 * Full remains available at narrow widths even when it measures the same as Default.
 * @param {HTMLElement} shell @param {AdminDrawerMode} mode */
export function setAdminDrawerMode(shell, mode) {
  const drawer = drawerShell(shell);
  if (!drawer || drawer.hidden || !availableModeWidths(shell).some((entry) => entry.mode === mode)) return false;
  shell.dataset.adminDrawerMode = mode;
  syncHandleSeam(shell);
  return true;
}

/** @param {HTMLElement} shell @param {AdminDrawerMode} mode @param {'decrease' | 'increase'} direction @returns {AdminDrawerMode} */
function drawerModeAfter(shell, mode, direction) {
  const width = drawerModeWidths(shell).find((entry) => entry.mode === mode)?.width ?? 0;
  const candidates = availableModeWidths(shell)
    .filter((entry) => (direction === 'decrease' ? entry.width > width : entry.width < width))
    .sort((a, b) => (direction === 'decrease' ? a.width - b.width : b.width - a.width));
  return candidates[0]?.mode ?? mode;
}

/**
 * The Drawer shares its edge with the Sidebar when its mode fills the whole
 * width beside it. The handle then sits on that seam, centred between the two.
 * @param {HTMLElement} shell
 */
function syncHandleSeam(shell) {
  const handle = drawerShell(shell)?.querySelector('[data-admin-drawer-mode-control]');
  if (!(handle instanceof HTMLElement)) return;
  const main = shell.querySelector('[data-admin-station-region="main"]');
  const widths = drawerModeWidths(shell);
  const width = (/** @type {string} */ mode) => widths.find((entry) => entry.mode === mode)?.width ?? 0;
  handle.toggleAttribute('data-admin-drawer-mode-control-seam', main instanceof HTMLElement && width(shell.dataset.adminDrawerMode ?? 'default') >= main.getBoundingClientRect().width - 1);
}

/** @typedef {'header' | 'sidebar' | 'body' | 'footer'} AdminDrawerCompartmentName */

/**
 * Returns one of the four Admin Drawer compartments so a requester can mount
 * its own content there. The compartments themselves stay content-empty.
 * @param {HTMLElement} shell
 * @param {AdminDrawerCompartmentName} name
 */
export function adminDrawerCompartment(shell, name) {
  const compartment = drawerShell(shell)?.querySelector(`[data-admin-drawer-compartment="${name}"]`);
  return compartment instanceof HTMLElement ? compartment : null;
}

/**
 * Opens the Admin-owned drawer frame for one requesting component.
 * Mounted content remains responsible for its own structure and state.
 * @param {HTMLElement} shell
 * @param {unknown} request
 */
export function openAdminDrawer(shell, request) {
  const drawer = drawerShell(shell);
  if (!drawer || !isAdminDrawerRequest(request)) return false;

  drawer.dataset.adminDrawerOwner = request.owner;
  drawer.dataset.adminDrawerColumns = String(request.columns ?? 1);
  shell.dataset.adminDrawerMode = request.mode ?? 'default';
  drawer.hidden = false;
  shell.dataset.adminDrawer = 'open';
  resetAdminDrawerHeader(shell);
  closeAdminDrawerDropdown(shell);
  if (request.header) setAdminDrawerHeader(shell, request.header);
  resetAdminDrawerSidebar(shell);
  if (request.sidebar) setAdminDrawerSidebar(shell, request.sidebar);
  setAdminDrawerActionState(shell, { dirty: false, publishable: false });
  setAdminDrawerViewEdit(shell, request.viewEdit === true);
  for (const control of drawer.querySelectorAll('[data-admin-drawer-previous], [data-admin-drawer-next]')) {
    if (control instanceof HTMLButtonElement) { control.hidden = true; control.disabled = true; control.onclick = null; }
  }
  shell.dataset.adminDrawerMode = fitMode(shell, request.mode ?? 'default');
  syncHandleSeam(shell);
  return true;
}

/** @param {HTMLElement} shell */
export function closeAdminDrawer(shell) {
  const drawer = drawerShell(shell);
  if (!drawer) return false;

  closeAdminDrawerActionMenu(shell);
  delete drawer.dataset.adminDrawerOwner;
  delete drawer.dataset.adminDrawerColumns;
  setAdminDrawerViewEdit(shell, false);
  closeAdminDrawerDropdown(shell);
  drawer.hidden = true;
  shell.dataset.adminDrawer = 'closed';
  return true;
}

/**
 * Mounts the Admin Drawer shell boundary. A requesting component supplies its
 * identity and allocation mode; this shell never supplies drawer content,
 * content state, or element-level behaviour.
 * @param {HTMLElement} shell
 */
export function mountAdminDrawerShell(shell) {
  const drawer = drawerShell(shell);
  if (!drawer) return;

  const handle = drawer.querySelector('[data-admin-drawer-mode-control]');
  if (handle instanceof HTMLButtonElement) {
    const currentMode = () => /** @type {AdminDrawerMode} */ (shell.dataset.adminDrawerMode ?? 'default');
    mountModeHandle(handle, {
      surface: drawer,
      isOpen: () => !drawer.hidden,
      mode: currentMode,
      setMode: (mode) => { shell.dataset.adminDrawerMode = mode; syncHandleSeam(shell); },
      modeAfter: (mode, direction) => drawerModeAfter(shell, mode, direction),
      widthOf: (mode) => drawerModeWidths(shell).find((entry) => entry.mode === mode)?.width ?? 0,
      close: () => closeAdminDrawer(shell),
    });
    // A resized window keeps only the modes that exist at the new width.
    shell.ownerDocument.defaultView?.addEventListener('resize', () => {
      if (drawer.hidden) return;
      shell.dataset.adminDrawerMode = fitMode(shell, currentMode());
      syncHandleSeam(shell);
    });
  }

  mountAdminDrawerHeader(shell);
  /** Both View actions (Header menu and Footer menu) open Full and land on the selected product section. */
  const openFullView = () => {
    if (!setAdminDrawerMode(shell, 'full')) return;
    const selected = shell.querySelector('.wex-admin-product-sections__tab[aria-pressed="true"]');
    if (selected instanceof HTMLElement) {
      selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      selected.focus();
    } else {
      const toggle = shell.querySelector('[data-admin-drawer-header-menu-toggle]');
      if (toggle instanceof HTMLElement) toggle.focus();
    }
  };
  shell.querySelector('[data-admin-drawer-header-action="view"]')?.addEventListener('click', openFullView);
  mountAdminDrawerFooter(shell);
  shell.querySelector('[data-admin-drawer-view]')?.addEventListener('click', openFullView);
  mountAdminDrawerNotifications(shell);
  drawer.querySelectorAll('[data-admin-drawer-close]').forEach((close) => close.addEventListener('click', () => {
    // The footer button reads Cancel while editing: it closes the editor, not the Drawer.
    if (close.hasAttribute('data-admin-drawer-footer-close') && drawer.hasAttribute('data-admin-drawer-editing')) exitAdminDrawerEditor(shell);
    else closeAdminDrawer(shell);
  }));

  shell.addEventListener(ADMIN_DRAWER_REQUEST_EVENT, (event) => {
    if (event instanceof CustomEvent) openAdminDrawer(shell, event.detail);
  });

  // A drag or flick that began on the handle, or a press that began inside the Drawer (a control such
  // as the Width bar, dragged and released outside), ends in a click that can land outside the Drawer.
  // That click is part of the gesture, never an outside click.
  let pressedHandle = false;
  shell.ownerDocument.addEventListener('pointerdown', (event) => {
    pressedHandle = (handle instanceof HTMLElement && event.target instanceof Node && handle.contains(event.target))
      || event.composedPath().includes(drawer);
  }, true);

  shell.ownerDocument.addEventListener('click', (event) => {
    if (pressedHandle) {
      pressedHandle = false;
      return;
    }
    // Drawer content may re-render on a click, which detaches its target; the path still names the Drawer.
    if (drawer.hidden || !(event.target instanceof Node) || event.composedPath().includes(drawer)) return;
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest('[data-admin-drawer-trigger]');
    const sidebarControl = target?.closest('[data-sidebar-control]');
    const sidebarDisclosure = target?.closest('.wex-admin-shell__sidebar-tab--group');
    if (
      (trigger instanceof HTMLElement && shell.contains(trigger))
      || (sidebarControl instanceof HTMLElement && shell.contains(sidebarControl))
      || (sidebarDisclosure instanceof HTMLElement && shell.contains(sidebarDisclosure))
    ) return;
    closeAdminDrawer(shell);
  });
}

/**
 * Requests the Admin Drawer allocation without coupling a component to its
 * DOM. An action without a Drawer surface simply does not call this function.
 * @param {HTMLElement} shell
 * @param {AdminDrawerRequest} request
 * @param {HTMLElement} [trigger]
 */
export function requestAdminDrawer(shell, request, trigger) {
  const drawer = drawerShell(shell);
  if (!drawer || !isAdminDrawerRequest(request)) return false;
  if (trigger && shell.contains(trigger)) trigger.dataset.adminDrawerTrigger = '';
  if (!drawer.hidden && drawer.dataset.adminDrawerOwner === request.owner) {
    return closeAdminDrawer(shell);
  }
  shell.dispatchEvent(new CustomEvent(ADMIN_DRAWER_REQUEST_EVENT, { detail: request }));
  return true;
}
