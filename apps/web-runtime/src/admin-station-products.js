import { mountOverviewModule } from './admin-station-overview.js';
import { adminDrawerCompartment, requestAdminDrawer } from './admin-station-drawer.js';
import { listenAddNewSections, mountAddNewSection, setDrawerProduct } from './admin-station-add-new-sections.js';
import { mountAllServicesBody } from './admin-station-services.js';

import { createEmptyProduct, productForService } from './admin-station-product-record.js';
import { productPreviewSnapshot } from './admin-station-product-preview.js';
import { enterAdminDrawerEditor } from './admin-station-drawer-footer.js';
import { setAdminDrawerNotifications } from './admin-station-drawer-notifications.js';
import { setAdminDrawerMode } from './admin-station-drawer.js';

const ADD_NEW_OWNER = 'add-new';
/** @type {import('./admin-station-drawer-sidebar.js').AdminDrawerSidebarTab} */
const ADD_NEW_FIRST_TAB = { id: 'presentation', label: 'Presentation', icon: 'presentation-chart-bar', active: true };
/** @type {import('./admin-station-drawer-sidebar.js').AdminDrawerSidebarTab[]} */
const ADD_NEW_TABS = [
  ADD_NEW_FIRST_TAB,
  { id: 'options', label: 'Options', icon: 'adjustments-horizontal' },
  { id: 'connections', label: 'Connections', icon: 'link' },
  { id: 'tools', label: 'Tools', icon: 'tool' },
];

/** @param {HTMLElement} shell @param {import('./admin-station-product-record.js').ProductRecord} record @param {HTMLElement} trigger
 * @param {boolean} editing @param {string} scopeId @param {boolean} preview
 * @param {'pending'|'disabled'|'active'} status
 * @param {ReadonlyArray<import('./admin-station-notifications.js').Notification>} [notifications] */
function openProduct(shell, record, trigger, editing, scopeId, preview, status, notifications) {
  trigger.setAttribute('data-admin-drawer-trigger', ADD_NEW_OWNER);
  adminDrawerCompartment(shell, 'body')?.replaceChildren();
  setDrawerProduct(shell, { record, scopeId, preview });
  requestAdminDrawer(shell, { owner: ADD_NEW_OWNER, columns: 2, viewEdit: true,
    header: { icon: 'plus', label: record.summary.name || 'Service', status }, sidebar: ADD_NEW_TABS }, trigger);
  setAdminDrawerNotifications(shell, preview ? undefined : notifications ?? []);
  listenAddNewSections(shell, ADD_NEW_TABS, ADD_NEW_OWNER);
  mountAddNewSection(shell, ADD_NEW_FIRST_TAB.id, ADD_NEW_FIRST_TAB.label);
  if (editing) enterAdminDrawerEditor(shell);
  else setAdminDrawerMode(shell, 'full');
}

/** A fresh blank product. @param {HTMLElement} shell @param {HTMLElement} trigger */
function openNewProduct(shell, trigger) {
  openProduct(shell, createEmptyProduct(), trigger, true, `new-product:${crypto.randomUUID()}`, false, 'pending');
}

/** The Sidebar Add New uses the same fresh-product route as the Overview plus menu, from whichever page is open.
 * @param {HTMLElement} shell */
export function bindSidebarAddNew(shell) {
  const sidebarNew = shell.querySelector('[data-sidebar-tab="new-product"]');
  if (sidebarNew instanceof HTMLButtonElement) sidebarNew.onclick = () => openNewProduct(shell, sidebarNew);
}

/**
 * Composes independent Overview and Manager modules for the current local
 * Services station. Each module retains ownership of its own structure.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-services.js').ServiceStationSnapshot} [snapshot]
 */
export function mountProductsBody(shell, snapshot = productPreviewSnapshot) {
  const main = shell.querySelector('[data-admin-station-region="main"]'); if (!(main instanceof HTMLElement)) return;
  const document = shell.ownerDocument;
  const page = document.createElement('div'); page.className = 'wex-admin-products';
  const overviewMount = document.createElement('div'); overviewMount.className = 'wex-admin-products__overview';
  const managerMount = document.createElement('div'); managerMount.className = 'wex-admin-products__manager'; managerMount.dataset.adminStationRegion = 'main';
  page.append(overviewMount, managerMount); main.replaceChildren(page);
  const addNew = (/** @type {HTMLElement} */ trigger) => openNewProduct(shell, trigger);
  mountOverviewModule(overviewMount, snapshot, { onAddNew: addNew });
  /** @param {import('./admin-station-services.js').ServiceListItem} service @param {HTMLElement} trigger @param {boolean} editing */
  const openService = (service, trigger, editing) => openProduct(shell, productForService(service), trigger, editing,
    snapshot === productPreviewSnapshot ? service.id : `${snapshot.stationId}:${service.id}`,
    snapshot === productPreviewSnapshot && Boolean(service.product), service.status, service.notifications);
  mountAllServicesBody(page, snapshot, {
    onView: (service, trigger) => openService(service, trigger, false),
    onEdit: (service, trigger) => openService(service, trigger, true),
  });
}
