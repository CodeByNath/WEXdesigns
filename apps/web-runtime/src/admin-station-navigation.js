import { announceLocationChange } from './admin-station-location.js';
import { mountDashboardBody } from './admin-station-dashboard.js';
import { FOUNDATION_OWNER, mountFoundationBody } from './admin-station-foundation.js';
import { bindSidebarAddNew, mountProductsBody } from './admin-station-products.js';
import { ALL_SERVICES_OWNER } from './admin-station-services.js';
import { CONNECTIONS_OWNER, mountConnectionsBody } from './admin-station-studio-connections.js';
import { MEDIA_OWNER, mountMediaBody } from './admin-station-media.js';
import { mediaAdapterFor } from './admin-station-media-state.js';
import { connectionStoreFor } from './admin-station-studio-connections-state.js';
import { TEMPLATES_OWNER, openTemplatesWorkspace } from './admin-station-templates.js';

const ICON_STROKE_WIDTH = '1.75';
const DASHBOARD_BODY_OWNER = 'dashboard';

/** @typedef {'dashboard' | 'site' | 'products' | 'tools' | 'chevron'} SidebarIconName */
/** @typedef {{ id: string, label: string, active?: boolean }} SidebarLeafInput */
/** @typedef {{ id: string, label: string, icon: SidebarIconName, children?: readonly SidebarLeafInput[] }} SidebarTabInput */

/**
 * Local presentation inputs for the first Sidebar navigation component.
 * Commands for these items are deliberately supplied by a future host layer.
 * @type {readonly SidebarTabInput[]}
 */
export const sidebarTabInputs = Object.freeze([
  Object.freeze({ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }),
  Object.freeze({
    id: 'site',
    label: 'Site',
    icon: 'site',
    children: Object.freeze([
      Object.freeze({ id: FOUNDATION_OWNER, label: 'Foundation', active: true }),
      Object.freeze({ id: TEMPLATES_OWNER, label: 'Templates' }),
      Object.freeze({ id: 'pages', label: 'Pages' }),
      Object.freeze({ id: MEDIA_OWNER, label: 'Media' }),
    ]),
  }),
  Object.freeze({
    id: 'product-manager',
    label: 'Services',
    icon: 'products',
    children: Object.freeze([
      Object.freeze({ id: ALL_SERVICES_OWNER, label: 'All Services' }),
      Object.freeze({ id: 'new-product', label: 'Add New' }),
      Object.freeze({ id: 'product-keywords', label: 'Keywords' }),
    ]),
  }),
  Object.freeze({ id: 'tools', label: 'Tools', icon: 'tools', children: Object.freeze([Object.freeze({ id: CONNECTIONS_OWNER, label: 'Connections' })]) }),
]);

/** Connections and Media are only there with a host that has them (ADR 0064, ADR 0067). @param {Element} shell @param {{ id: string }} item */
export const isOffered = (shell, { id }) => (id !== CONNECTIONS_OWNER || connectionStoreFor(shell) !== null) && (id !== MEDIA_OWNER || mediaAdapterFor(shell) !== null);

/** @type {Record<SidebarIconName, ReadonlyArray<readonly [string, Readonly<Record<string, string>>]>>} */
const iconShapes = {
  dashboard: [
    ['rect', { x: '3.75', y: '3.75', width: '6.5', height: '6.5', rx: '1.25' }],
    ['rect', { x: '13.75', y: '3.75', width: '6.5', height: '6.5', rx: '1.25' }],
    ['rect', { x: '3.75', y: '13.75', width: '6.5', height: '6.5', rx: '1.25' }],
    ['rect', { x: '13.75', y: '13.75', width: '6.5', height: '6.5', rx: '1.25' }],
  ],
  site: [
    ['rect', { x: '3.25', y: '4.25', width: '17.5', height: '15.5', rx: '1.75' }],
    ['path', { d: 'M3.25 8.75h17.5' }],
    ['circle', { cx: '6', cy: '6.5', r: '0.75' }],
  ],
  products: [
    ['path', { d: 'm12 3.75 8.25 4.5L12 12.75 3.75 8.25 12 3.75Z' }],
    ['path', { d: 'M3.75 8.25v7.5L12 20.25l8.25-4.5v-7.5M12 12.75v7.5' }],
  ],
  tools: [
    ['path', { d: 'M4 6.5h16M4 12h16M4 17.5h16' }],
    ['circle', { cx: '8', cy: '6.5', r: '1.5' }],
    ['circle', { cx: '15.5', cy: '12', r: '1.5' }],
    ['circle', { cx: '10.5', cy: '17.5', r: '1.5' }],
  ],
  chevron: [
    ['path', { d: 'm6.75 9.25 5.25 5.25 5.25-5.25' }],
  ],
};

/** @param {Document} document @param {SidebarIconName} name */
function createIcon(document, name) {
  const icon = document.createElement('span');
  icon.classList.add('wex-admin-shell__sidebar-tab-icon');
  if (name === 'chevron') icon.classList.add('wex-admin-shell__sidebar-tab-icon--disclosure');

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('wex-admin-shell__sidebar-tab-icon-svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', ICON_STROKE_WIDTH);
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  iconShapes[name].forEach(([shape, attributes]) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', shape);
    Object.entries(attributes).forEach(([attribute, value]) => node.setAttribute(attribute, value));
    svg.append(node);
  });
  icon.append(svg);
  return icon;
}

/** @param {Document} document @param {string} label */
function createLabel(document, label) {
  const text = document.createElement('span');
  text.className = 'wex-admin-shell__sidebar-tab-label wex-type-navigation-small-semibold';
  text.textContent = label;
  return text;
}

/** @param {Document} document @param {{ id: string, label: string, active?: boolean }} item */
function createLeafTab(document, item) {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.className = 'wex-admin-shell__sidebar-tab wex-admin-shell__sidebar-tab--leaf';
  tab.dataset.sidebarTab = item.id;
  tab.dataset.sidebarTabActive = item.active ? 'true' : 'false';
  tab.setAttribute('aria-pressed', String(Boolean(item.active)));
  tab.append(createLabel(document, item.label));
  return tab;
}

/** @param {HTMLElement} control @param {HTMLElement} items @param {boolean} expanded */
function setGroupExpanded(control, items, expanded) {
  control.setAttribute('aria-expanded', String(expanded));
  control.dataset.sidebarTabExpanded = String(expanded);
  items.hidden = !expanded;
}

/** @param {HTMLElement} control @param {HTMLElement} items */
function syncGroupActive(control, items) {
  control.dataset.sidebarTabActive = String(Boolean(
    items.querySelector('.wex-admin-shell__sidebar-tab--leaf[data-sidebar-tab-active="true"]'),
  ));
}

/**
 * Mounts repeated, local Sidebar-tab presentation and its disclosure controls.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-services.js').ServiceStationSnapshot} [servicesSnapshot]
 */
export function mountSidebarNavigation(shell, servicesSnapshot) {
  const navigation = shell.querySelector('[data-sidebar-navigation]');
  if (!(navigation instanceof HTMLElement)) return;

  const document = shell.ownerDocument;
  const list = document.createElement('ul');
  list.className = 'wex-admin-shell__sidebar-tab-list';

  sidebarTabInputs.forEach((item) => {
    const listItem = document.createElement('li');
    listItem.className = 'wex-admin-shell__sidebar-tab-item';
    if (!('children' in item)) {
      const tab = createLeafTab(document, item);
      tab.prepend(createIcon(document, item.icon));
      listItem.append(tab);
      list.append(listItem);
      return;
    }

    const group = document.createElement('button');
    const groupId = `admin-station-sidebar-group-${item.id}`;
    group.type = 'button';
    group.className = 'wex-admin-shell__sidebar-tab wex-admin-shell__sidebar-tab--group';
    group.dataset.sidebarTab = item.id;
    group.setAttribute('aria-controls', groupId);
    group.append(createIcon(document, item.icon), createLabel(document, item.label), createIcon(document, 'chevron'));

    const children = document.createElement('ul');
    children.id = groupId;
    children.className = 'wex-admin-shell__sidebar-tab-children';
    (item.children ?? []).filter((child) => isOffered(shell, child)).forEach((child) => {
      const childItem = document.createElement('li');
      childItem.append(createLeafTab(document, child));
      children.append(childItem);
    });
    // Groups are disclosure controls, but reflect the selected child context.
    syncGroupActive(group, children);
    setGroupExpanded(group, children, Boolean((item.children ?? []).some((child) => child.active)));
    group.addEventListener('click', () => setGroupExpanded(group, children, group.getAttribute('aria-expanded') !== 'true'));
    listItem.append(group, children);
    list.append(listItem);
  });

  list.addEventListener('click', (event) => {
    const selected = event.target instanceof Element ? event.target.closest('.wex-admin-shell__sidebar-tab--leaf') : null;
    if (!(selected instanceof HTMLButtonElement)) return;
    list.querySelectorAll('.wex-admin-shell__sidebar-tab--leaf').forEach((tab) => {
      if (!(tab instanceof HTMLButtonElement)) return;
      const active = tab === selected;
      tab.dataset.sidebarTabActive = String(active);
      tab.setAttribute('aria-pressed', String(active));
    });
    list.querySelectorAll('.wex-admin-shell__sidebar-tab--group').forEach((group) => {
      if (!(group instanceof HTMLElement)) return;
      const groupId = group.getAttribute('aria-controls');
      const children = groupId ? document.getElementById(groupId) : null;
      if (!(children instanceof HTMLElement)) return;
      syncGroupActive(group, children);
      setGroupExpanded(group, children, children.contains(selected));
    });
    if (selected.dataset.sidebarTab === DASHBOARD_BODY_OWNER) {
      mountDashboardBody(shell);
    }
    if (selected.dataset.sidebarTab === ALL_SERVICES_OWNER) {
      mountProductsBody(shell, servicesSnapshot);
    }
    if (selected.dataset.sidebarTab === FOUNDATION_OWNER) {
      mountFoundationBody(shell);
    }
    if (selected.dataset.sidebarTab === TEMPLATES_OWNER) {
      openTemplatesWorkspace(shell, selected);
    }
    if (selected.dataset.sidebarTab === CONNECTIONS_OWNER) {
      mountConnectionsBody(shell);
    }
    if (selected.dataset.sidebarTab === MEDIA_OWNER) {
      mountMediaBody(shell);
    }
    announceLocationChange(shell);
  });

  navigation.replaceChildren(list);
  bindSidebarAddNew(shell);
  // The landing page is Foundation for now (Owner-directed).
  mountFoundationBody(shell);
}
