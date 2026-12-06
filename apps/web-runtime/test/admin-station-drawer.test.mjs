import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const modeHandle = await readFile(new URL('../src/admin-station-mode-handle.js', import.meta.url), 'utf8');
const drawerNotifications = await readFile(new URL('../src/admin-station-drawer-notifications.js', import.meta.url), 'utf8');

const [shell, drawer, layout, handleCss, index, icons, headerCss, headerJs, pillCss] = await Promise.all([
  readFile(new URL('../src/admin-station-shell.js', import.meta.url), 'utf8'),
  readFile(new URL('../src/admin-station-drawer.js', import.meta.url), 'utf8'),
  readFile(new URL('../../../packages/wex/src/foundations/layout.css', import.meta.url), 'utf8'),
  readFile(new URL('../../../packages/wex/src/foundations/drawer-handle.css', import.meta.url), 'utf8'),
  readFile(new URL('../../../packages/wex/src/index.css', import.meta.url), 'utf8'),
  readFile(new URL('../src/admin-station-system-icons.js', import.meta.url), 'utf8'),
  readFile(new URL('../../../packages/wex/src/foundations/drawer-header.css', import.meta.url), 'utf8'),
  readFile(new URL('../src/admin-station-drawer-header.js', import.meta.url), 'utf8'),
  readFile(new URL('../../../packages/wex/src/foundations/notification-pill.css', import.meta.url), 'utf8'),
]);

test('provides the Admin Drawer shell with four compartments, two content-empty, the Footer holding its Button row and the Header its two shells', () => {
  assert.match(shell, /<aside id="admin-station-drawer" class="wex-admin-shell__drawer" data-admin-drawer-shell aria-label="Admin drawer" hidden>/);
  assert.match(shell, /<header class="wex-admin-shell__drawer-header" data-admin-drawer-compartment="header">/);
  for (const [tag, name] of [['div', 'sidebar'], ['div', 'body']]) {
    assert.match(shell, new RegExp(`<${tag} class="wex-admin-shell__drawer-${name}" data-admin-drawer-compartment="${name}"></${tag}>`));
  }
  assert.match(shell, /<footer class="wex-admin-shell__drawer-footer" data-admin-drawer-compartment="footer">/);
  assert.match(drawer, /@typedef \{'header' \| 'sidebar' \| 'body' \| 'footer'\} AdminDrawerCompartmentName/);
  assert.match(drawer, /export function adminDrawerCompartment\(shell, name\)/);
});

test('provides one standalone pill handle that drags the Drawer one approved mode at a time', () => {
  assert.match(shell, /<button type="button" class="wex-button wex-button--small wex-button--subtle wex-admin-shell__drawer-mode-control" data-admin-drawer-mode-control aria-label="Drag to resize drawer" aria-controls="admin-station-drawer"><\/button>/);
  assert.doesNotMatch(shell, /drawer-mode-control-step|drawer-mode-control-handle|icon-only--small wex-admin-shell__drawer-mode-control/);
  assert.doesNotMatch(drawer, /chevron|createSystemIcon|handlebar|grip-vertical|replaceChildren/);
  assert.doesNotMatch(icons, /handlebar|grip-vertical|data-handlebar-half/);
  assert.match(drawer, /function drawerModeWidths\(shell\)[\s\S]*getBoundingClientRect\(\)\.width/);
  assert.match(drawer, /function drawerModeAfter\(shell, mode, direction\)[\s\S]*entry\.width > width : entry\.width < width/);
  assert.match(modeHandle, /handle\.addEventListener\('pointerdown'[\s\S]*setPointerCapture\(event\.pointerId\)/);
  assert.match(modeHandle, /const MODE_TRAVEL = 96;/);
  assert.match(drawer, /function syncHandleSeam\(shell\)[\s\S]*toggleAttribute\('data-admin-drawer-mode-control-seam', main instanceof HTMLElement && width\(shell\.dataset\.adminDrawerMode \?\? 'default'\) >= main\.getBoundingClientRect\(\)\.width - 1\)/);
  assert.equal((drawer.match(/syncHandleSeam\(shell\);/g) ?? []).length, 4);
  assert.match(handleCss, /\[data-admin-drawer-mode-control-seam\] \{\s*inset-inline-start: calc\(var\(--wex-space-4\) \/ 2\);\s*transform: translateX\(-50%\);/);
  assert.match(modeHandle, /const closing = event\.type === 'pointerup' && drag\.closing;\s*if \(closing\) close\(\);\s*stopDrag\(!closing\);/);
  assert.match(drawer, /mountModeHandle\(handle, \{\s*surface: drawer,[\s\S]*close: \(\) => closeAdminDrawer\(shell\),\s*\}\);/);
  assert.match(modeHandle, /const STRETCH_MAX = 40;[\s\S]*const SPRING_BACK = 200;/);
  assert.match(modeHandle, /surface\.animate\(\{ inlineSize: `\$\{restWidth \+ pullDelta\}px` \}, \{ duration: 0, fill: 'forwards' \}\)/);
  assert.match(modeHandle, /setPull\(\(direction === 'decrease' \? 1 : -1\) \* stretchFor\(travel, limit\)\);\s*return;\s*\}\s*releasePull\(false\);/);
  assert.match(modeHandle, /prefers-reduced-motion: reduce/);
  assert.match(modeHandle, /event\.buttons === 0\) \{\s*stopDrag\(\);\s*return;/);
  assert.match(modeHandle, /const limit = Math\.min\(MODE_TRAVEL, widthGap\(mode, next\)\);\s*if \(Math\.abs\(travel\) < limit\) \{/);
  assert.match(drawer, /function availableModeWidths\(shell\)[\s\S]*const halfExists = width\('half'\) > width\('default'\) \+ 1 && width\('half'\) >= HALF_MIN_WIDTH;[\s\S]*entry\.mode === 'wide'\) return entry\.width > below \+ 1;[\s\S]*entry\.mode === 'full'\) return drawerShell\(shell\)\?\.dataset\.adminDrawerColumns === '2';/);
  assert.match(drawer, /candidate\.columns === undefined \|\| candidate\.columns === 1 \|\| candidate\.columns === 2/);
  assert.match(drawer, /drawer\.dataset\.adminDrawerColumns = String\(request\.columns \?\? 1\);/);
  assert.match(drawer, /delete drawer\.dataset\.adminDrawerColumns;/);
  assert.match(drawer, /shell\.dataset\.adminDrawerMode = fitMode\(shell, request\.mode \?\? 'default'\);/);
  assert.match(drawer, /resize', \(\) => \{\s*if \(drawer\.hidden\) return;\s*shell\.dataset\.adminDrawerMode = fitMode\(/);
  assert.match(modeHandle, /const changeMode = \(direction\) => \{[\s\S]*next === mode && direction === 'increase'\) close\(\)/);
  assert.match(modeHandle, /pullAnimation\?\.cancel\(\);[\s\S]*drag\.closing = false;\s*if \(next === mode\) \{\s*drag\.closing = direction === 'increase' && travel >= MODE_TRAVEL;/);

  assert.doesNotMatch(drawer, /HALF_FULL|isHalfFullPair|handleCentre|grabOffset|jumpFraction|originX|RUBBER|rubberBand|jumpDistance|modeAfter\(|releaseMode|style\./);
  assert.doesNotMatch(modeHandle, /FLICK|samples|snapped|pointerSpeed|recordSample/);
  assert.match(modeHandle, /setMode\(next\);\s*restWidth = surface\.getBoundingClientRect\(\)\.width;\s*drag\.anchorX = event\.clientX;/);
  assert.match(drawer, /setMode: \(mode\) => \{ shell\.dataset\.adminDrawerMode = mode; syncHandleSeam\(shell\); \},/);
  assert.match(modeHandle, /handle\.addEventListener\('pointerup', endDrag\);[\s\S]*handle\.addEventListener\('pointercancel', endDrag\);/);
  assert.match(modeHandle, /event\.key === 'ArrowLeft' \? 'decrease' : 'increase'/);
  assert.doesNotMatch(drawer, /ownerDocument\.addEventListener\('click', \(event\) => \{[\s\S]*changeMode\(/);
  assert.match(drawer, /let pressedHandle = false;\s*shell\.ownerDocument\.addEventListener\('pointerdown', \(event\) => \{\s*pressedHandle = \(handle instanceof HTMLElement && event\.target instanceof Node && handle\.contains\(event\.target\)\)\s*\|\| event\.composedPath\(\)\.includes\(drawer\);\s*\}, true\);/);
  assert.match(drawer, /ownerDocument\.addEventListener\('click', \(event\) => \{\s*if \(pressedHandle\) \{\s*pressedHandle = false;\s*return;\s*\}/);
  assert.match(layout, /\.wex-admin-shell__drawer \{[\s\S]*position: relative;[\s\S]*overflow: visible;/);
  assert.match(layout, /\.wex-admin-shell__drawer-frame \{[\s\S]*overflow: hidden;/);
  assert.doesNotMatch(layout, /drawer-mode-control/);
  const control = handleCss.match(/\.wex-admin-shell__drawer-mode-control \{[\s\S]*?\n\}/);
  assert.ok(control, 'missing Drawer handle rule');
  assert.match(control[0], /--wex-button-radius: var\(--wex-space-4\);/);
  assert.match(control[0], /--wex-button-background-default: var\(--wex-color-layer-01\);/);
  assert.match(control[0], /--wex-button-background-hover: var\(--wex-button-subtle-background-pressed\);/);
  assert.match(layout, /\.wex-admin-shell__drawer-sidebar \{[\s\S]*background: var\(--wex-color-layer-01\);/);
  assert.match(control[0], /inline-size: var\(--wex-space-8\);\s*block-size: var\(--wex-action-button-icon-only-small-target-size\);\s*padding: 0;/);
  assert.match(control[0], /inset-inline-start: var\(--wex-space-4\);[\s\S]*transform: translateX\(-30%\);/);
  assert.match(control[0], /box-shadow: 0 0 0 calc\(var\(--wex-space-4\) \+ var\(--wex-border-width-default\)\) var\(--wex-color-layer-02\);/);
  assert.match(control[0], /cursor: grab;[\s\S]*touch-action: none;/);
  assert.doesNotMatch(control[0], /(?<![-\w])background(?:-[\w-]+)?:|(?<![-\w])color:|outline|(?<![-\w])border(?:-[\w-]+)?:|#[0-9a-f]{3,8}\b|\d+px/);
  assert.match(handleCss, /\.wex-admin-shell__drawer-mode-control\[data-admin-drawer-mode-control-dragging\] \{\s*cursor: grabbing;/);
  assert.doesNotMatch(handleCss, /mask-image|radial-gradient|data-handlebar-half|inset\]/);
  assert.match(index, /foundations\/layout\.css";\s*@import "\.\/foundations\/drawer-handle\.css";/);
});

test('lays the open Drawer out as a full-height Sidebar beside Header, Body, and Footer using existing tokens', () => {
  const open = layout.match(/\.wex-admin-shell\[data-admin-drawer="open"\] \.wex-admin-shell__drawer \{[\s\S]*?\n\}/);
  assert.ok(open, 'missing open Drawer rule');
  assert.doesNotMatch(open[0], /display:|grid-template|border|radius/);
  assert.doesNotMatch(layout, /^\.wex-admin-shell__drawer \{[^}]*(?:display|border)/m);
  const frame = layout.match(/\.wex-admin-shell__drawer-frame \{[\s\S]*?\n\}/);
  assert.ok(frame, 'missing Drawer frame rule');
  assert.match(frame[0], /display: grid;/);
  assert.match(frame[0], /"header header"\s*"sidebar body"\s*"sidebar footer"/);
  assert.match(frame[0], /grid-template-columns: var\(--wex-admin-shell-sidebar-collapsed\) minmax\(0, 1fr\);/);
  assert.match(frame[0], /grid-template-rows: auto minmax\(0, 1fr\) auto;/);
  assert.match(frame[0], /border: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(frame[0], /border-radius: var\(--wex-radius-large\);/);
  assert.match(frame[0], /overflow: hidden;/);
  assert.match(shell, /<div class="wex-admin-shell__drawer-frame">/);
  for (const name of ['header', 'sidebar', 'body', 'footer']) {
    assert.match(layout, new RegExp(`\\.wex-admin-shell__drawer-${name} \\{[^}]*grid-area: ${name};`));
  }
  assert.match(layout, /\.wex-admin-shell__drawer-header \{[^}]*min-block-size: var\(--wex-admin-shell-header-size\);[^}]*padding-block: var\(--wex-space-8\);[^}]*padding-inline: var\(--wex-space-16\);[^}]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(layout, /\.wex-admin-shell__drawer-body \{[^}]*overflow: auto;/);
  assert.match(layout, /\.wex-admin-shell__drawer-footer \{[^}]*border-block-start: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.doesNotMatch(shell.match(/<aside id="admin-station-drawer" class="wex-admin-shell__drawer"[\s\S]*?<\/aside>/)[0], /style=/);
});

test('gives the Drawer Header two compartment shells: content-empty start and the action navigation', () => {
  const header = shell.match(/<header class="wex-admin-shell__drawer-header"[\s\S]*?<\/header>/)[0];
  const start = header.match(/<div class="wex-admin-shell__drawer-header-start" data-admin-drawer-header-shell="start">([\s\S]*?)\n          <\/div>/)[1];
  assert.match(start, /<span class="wex-action-button-icon-only--default wex-action-button-icon-only--circular wex-admin-shell__drawer-header-icon" data-admin-drawer-header-icon aria-hidden="true"><\/span>/);
  assert.match(start, /<span class="wex-admin-shell__drawer-header-label wex-component-title" data-admin-drawer-header-label><\/span>/);
  assert.doesNotMatch(start, /wex-pill-notification-status/);
  assert.doesNotMatch(start, /style=/);
  const actions = header.match(/<div class="wex-admin-shell__drawer-header-actions" data-admin-drawer-header-shell="actions">([\s\S]*?)\n          <\/div>/)[1];
  assert.match(actions, /^\s*<span class="wex-admin-shell__drawer-header-status">\s*<button type="button" class="wex-pill-notification-status" data-admin-drawer-header-status aria-haspopup="dialog" aria-expanded="false" aria-controls="admin-station-drawer-notifications"><\/button>\s*<span class="wex-admin-shell__drawer-header-count wex-type-body-small-regular" data-admin-drawer-header-count hidden><\/span>\s*<\/span>\s*<div class="wex-admin-shell__drawer-header-menu" data-admin-drawer-header-menu>\s*<button type="button" class="wex-button wex-button--default wex-button--subtle wex-option-button--default" aria-label="Edit options" aria-expanded="false" aria-haspopup="menu" data-admin-drawer-header-menu-toggle><\/button>/);
  assert.equal((actions.match(/<svg/g) ?? []).length, 1);
  assert.match(actions, /class="wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular" data-admin-drawer-close aria-label="Close drawer"/);
  assert.ok(actions.indexOf('Edit options') < actions.indexOf('Close drawer'), 'close sits at the right corner');
  assert.doesNotMatch(header, /style=/);
  assert.match(drawer, /querySelectorAll\('\[data-admin-drawer-close\]'\)\.forEach\(\(close\) => close\.addEventListener\('click', \(\) => \{[\s\S]*?else closeAdminDrawer\(shell\);\s*\}\)\)/);
  assert.match(headerCss, /\.wex-admin-shell__drawer-header \{\s*position: relative;\s*display: flex;\s*align-items: center;\s*justify-content: space-between;/);
  assert.match(index, /@import "\.\/foundations\/drawer-header\.css";/);
});

test('drives the Drawer Header icon, label and status pill dynamically', () => {
  assert.match(headerJs, /export function setAdminDrawerHeader\(shell, content\)/);
  assert.match(headerJs, /parts\.icon\.replaceChildren\(createSystemIcon\(shell\.ownerDocument, content\.icon\)\)/);
  assert.match(headerJs, /const statusLabels = \{ active: 'Active', pending: 'Pending', disabled: 'Disabled' \};/);
  assert.match(headerJs, /const DEFAULT_ICON = 'user';\s*const DEFAULT_STATUS = 'active';/);
  assert.match(headerJs, /new MutationObserver\(\(\) => \{\s*if \(parts\.label\.dataset\.adminDrawerHeaderLabelOwned === undefined\) parts\.label\.textContent = locationLabel\(shell\);/);
  assert.match(headerJs, /\[data-admin-station-location\]/);
  assert.doesNotMatch(headerJs, /style\.|innerHTML|fetch\(|localStorage/);
  assert.match(shell, /<div class="wex-dropdown-menu--default wex-admin-shell__drawer-header-menu-list" role="menu" hidden data-admin-drawer-header-menu-list>/);
  ['edit', 'disabled', 'archive', 'delete', 'view'].forEach((action) => {
    assert.match(shell, new RegExp(`<button type="button" class="wex-dropdown-menu__item--default" role="menuitem" data-admin-drawer-header-action="${action}">`));
  });
  assert.match(drawer, /event\.composedPath\(\)\.includes\(drawer\)/);
  assert.match(drawerNotifications, /initialFilter: 'action-required',/);
  assert.match(drawerNotifications, /filters: \[\['action-required', 'Action required'\], \['all', 'All'\]\],\s*selectedTabFirst: true,\s*toggleStretched: true,/);
  assert.match(drawerNotifications, /headerAction: 'close',\s*markAllRead: false,\s*itemOptions: 'view-edit',\s*countStyle: 'action-required',\s*titleStyle: 'component-title',\s*notifications,/);
  ['Title missing', 'Category not selected', 'Description missing'].forEach((title) => assert.match(drawerNotifications, new RegExp(`title: '${title}', description: 'Overview · Pending', time: ''`)));
  assert.match(headerJs, /function mountHeaderMenu\(shell\)/);
  assert.match(headerJs, /toggle\.replaceChildren\(createMoreActionIcon\(shell\.ownerDocument\)\);/);
  assert.match(headerJs, /event\.key === 'Escape'/);
  assert.match(headerCss, /\.wex-admin-shell__drawer-header-menu-list \{[^}]*inset-block-start: calc\(100% \+ var\(--wex-space-4\)\);/);
  assert.match(drawer, /resetAdminDrawerHeader\(shell\);\s*closeAdminDrawerDropdown\(shell\);\s*if \(request\.header\) setAdminDrawerHeader\(shell, request\.header\);/);
  assert.match(drawer, /candidate\.header === undefined \|\| isAdminDrawerHeaderContent\(candidate\.header\)/);
  assert.match(drawer, /export \{ setAdminDrawerHeader \};/);
  assert.match(drawer, /mountAdminDrawerHeader\(shell\);/);
  assert.match(icons, /user: \[\s*\['circle', \{ cx: '12', cy: '8\.25', r: '3\.25' \}\],\s*\['path', \{ d: 'M5\.25 20\.25a6\.75 6\.75 0 0 1 13\.5 0' \}\],/);
  for (const state of ['pending', 'active', 'disabled']) {
    assert.match(pillCss, new RegExp(`\\.wex-pill-notification-status--${state} \\{\\s*background: var\\(--wex-pill-notification-status-${state}-background\\);\\s*color: var\\(--wex-pill-notification-status-${state}-foreground\\);`));
  }
  assert.match(headerCss, /\.wex-admin-shell__drawer-header-icon \{[^}]*background: var\(--wex-button-primary-background-default\);[^}]*color: var\(--wex-button-primary-foreground-default\);/);
});

test('keeps the Admin Drawer allocation modes approved and request-owned', () => {
  assert.match(drawer, /@typedef \{'default' \| 'half' \| 'wide' \| 'full'\} AdminDrawerMode/);
  assert.match(drawer, /@typedef \{\{ owner: string, columns\?: 1 \| 2, viewEdit\?: boolean, mode\?: AdminDrawerMode, header\?: AdminDrawerHeaderContent, sidebar\?: [^}]+\[\] \}\} AdminDrawerRequest/);
  assert.match(drawer, /const ADMIN_DRAWER_REQUEST_EVENT = 'wex:admin-drawer-request';/);
  assert.match(drawer, /const drawerModes = new Set\(\['default', 'half', 'wide', 'full'\]\);/);
  assert.match(drawer, /drawer\.dataset\.adminDrawerOwner = request\.owner;/);
  assert.match(drawer, /shell\.dataset\.adminDrawerMode = request\.mode \?\? 'default';/);
  assert.match(drawer, /drawer\.hidden = false;/);
  assert.match(drawer, /drawer\.hidden = true;/);
  assert.match(drawer, /shell\.dispatchEvent\(new CustomEvent\(ADMIN_DRAWER_REQUEST_EVENT, \{ detail: request \}\)\);/);
  assert.match(drawer, /target\?\.closest\('\[data-admin-drawer-trigger\]'\)/);
  assert.match(drawer, /target\?\.closest\('\[data-sidebar-control\]'\)/);
  assert.match(drawer, /target\?\.closest\('\.wex-admin-shell__sidebar-tab--group'\)/);
  assert.match(drawer, /sidebarControl instanceof HTMLElement && shell\.contains\(sidebarControl\)/);
  assert.match(drawer, /sidebarDisclosure instanceof HTMLElement && shell\.contains\(sidebarDisclosure\)/);
  assert.doesNotMatch(drawer, /fetch\(|localStorage|innerHTML|style\./);
});

test('allocates the Admin Drawer in the Sidebar-priority workspace above the Admin Body', () => {
  assert.match(layout, /\.wex-admin-shell\[data-sidebar="expanded"\]\s*\{[\s\S]*--wex-admin-shell-sidebar-current: var\(--wex-admin-shell-sidebar-expanded\);/);
  const hoverRule = layout.match(/\.wex-admin-shell\[data-sidebar-hovered="true"\] \.wex-admin-shell__sidebar \{[\s\S]*?\n  \}/);
  assert.ok(hoverRule, 'missing desktop hover-sidebar overlay rule');
  assert.match(hoverRule[0], /position: absolute;/);
  assert.match(hoverRule[0], /z-index: 2;/);
  assert.doesNotMatch(hoverRule[0], /--wex-admin-shell-sidebar-current/);
  assert.match(layout, /\.wex-admin-shell__drawer\s*\{[\s\S]*position: relative;[\s\S]*z-index: 1;[\s\S]*grid-area: drawer;[\s\S]*padding: var\(--wex-space-4\);[\s\S]*overflow: visible;[\s\S]*background: transparent;/);
  assert.match(layout, /\.wex-admin-shell__drawer-sidebar \{[^}]*background: var\(--wex-color-layer-01\);/);
  for (const name of ['header', 'body', 'footer']) {
    assert.match(layout, new RegExp(`\\.wex-admin-shell__drawer-${name} \\{[^}]*background: var\\(--wex-color-layer-02\\);`));
  }
  assert.match(layout, /\.wex-admin-shell\[data-admin-drawer="open"\] \.wex-admin-shell__drawer\s*\{[\s\S]*grid-area: main;[\s\S]*justify-self: end;/);
  assert.match(layout, /data-admin-drawer-mode="default"\] \.wex-admin-shell__drawer\s*\{[\s\S]*inline-size: min\(var\(--wex-admin-shell-drawer-default-inline-size\), 100%\);/);
  assert.match(layout, /data-admin-drawer-mode="half"\] \.wex-admin-shell__drawer\s*\{[\s\S]*inline-size: min\(50%, var\(--wex-admin-shell-drawer-half-max-inline-size\)\);/);
  assert.match(layout, /data-admin-drawer-mode="full"\] \.wex-admin-shell__drawer\s*\{[\s\S]*inline-size: 100%;/);
});

test('keeps compact Sidebar priority over an open Admin Drawer', () => {
  const compact = layout.match(/@media \(max-width: 767px\) \{([\s\S]*)$/);
  assert.ok(compact, 'missing compact Admin Shell rules');
  assert.match(compact[1], /\.wex-admin-shell\[data-admin-drawer="open"\]\s*\{[\s\S]*grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(compact[1], /data-admin-drawer="open"\]\[data-sidebar-drawer="open"\] \.wex-admin-shell__drawer\s*\{\s*display: none;/);
});

test('the Drawer footer keeps Close, starts the section arrows hidden and uses the primary Label Only action menu', async () => {
  const footerCss = await readFile(new URL('../../../packages/wex/src/foundations/drawer-footer.css', import.meta.url), 'utf8');
  const footer = shell.match(/<footer class="wex-admin-shell__drawer-footer"[\s\S]*?<\/footer>/)[0];
  assert.match(footer, /data-admin-drawer-close>Close/);
  assert.match(footer, /wex-action-button-icon-only--small" data-admin-drawer-next aria-label="Next section" title="Next section" hidden disabled/);
  assert.match(footer, /wex-action-button-icon-only--small" data-admin-drawer-previous aria-label="Previous section" title="Previous section" hidden disabled/);
  assert.match(footer, /wex-button--primary wex-action-button-label-only--small-menu/);
  assert.match(footer, /aria-haspopup="menu" aria-expanded="false"/);
  for (const action of ['view', 'edit', 'publish', 'save', 'discard']) assert.match(footer, new RegExp(`data-admin-drawer-${action} hidden`));
  assert.match(footer, /data-admin-drawer-action-menu hidden/);
  assert.doesNotMatch(footer, /disabled>(Publish|Save|Discard)|drawer-(view-menu|edit-direct)/);
  assert.match(footerCss, /inset-block-end: calc\(100% \+ var\(--wex-space-4\)\);/);
  assert.doesNotMatch(footer, /style=/);
  assert.match(index, /@import "\.\/foundations\/drawer-footer\.css";/);
});

test('every Drawer compartment pads its left and right sides by 16px', async () => {
  const footerCss = await readFile(new URL('../../../packages/wex/src/foundations/drawer-footer.css', import.meta.url), 'utf8');
  assert.match(layout, /\.wex-admin-shell__drawer-header \{[^}]*padding-inline: var\(--wex-space-16\);/);
  assert.match(layout, /\.wex-admin-shell__drawer-sidebar \{[^}]*padding: var\(--wex-space-8\) var\(--wex-space-16\);/);
  assert.match(layout, /\.wex-admin-shell__drawer-body \{[^}]*padding: var\(--wex-space-16\);/);
  assert.match(footerCss, /\.wex-admin-shell__drawer-footer \{[^}]*padding-inline: var\(--wex-space-16\);/);
});

test('the Drawer Sidebar prints icon-only requester tabs (one row below the Header on mobile) and previews the hovered section in the Body shell', async () => {
  const sidebarJs = await readFile(new URL('../src/admin-station-drawer-sidebar.js', import.meta.url), 'utf8');
  const sidebarCss = await readFile(new URL('../../../packages/wex/src/foundations/drawer-sidebar.css', import.meta.url), 'utf8');
  assert.match(sidebarJs, /export function setAdminDrawerSidebar\(shell, tabs\)/);
  assert.match(sidebarJs, /const enter = \(\) => show\(id, id !== selected\);/);
  assert.match(sidebarJs, /list\.addEventListener\('pointerleave', \(\) => show\(selected, false\)\);/);
  assert.doesNotMatch(sidebarJs, /button\.addEventListener\('(pointerleave|blur)'/);
  assert.match(sidebarJs, /selected = id;[\s\S]*show\(id, false\);/);
  assert.match(sidebarJs, /detail: \{ id, preview \}/);
  assert.match(sidebarJs, /data-admin-drawer-body-preview/);
  assert.doesNotMatch(sidebarJs, /style\.|innerHTML|label\.textContent|sidebar-toggle|drawer-peek/);
  assert.match(drawer, /resetAdminDrawerSidebar\(shell\);\s*if \(request\.sidebar\) setAdminDrawerSidebar\(shell, request\.sidebar\);/);
  assert.doesNotMatch(sidebarCss, /tab-label|data-admin-drawer-sidebar|sidebar-toggle|drawer-peek/);
  assert.match(sidebarCss, /@media \(max-width: 767px\)[\s\S]*grid-auto-flow: column;/);
  assert.doesNotMatch(sidebarCss.replace(/@media \(max-width: 767px\)/, ''), /#[0-9a-f]{3,6}\b|\d+px/i);
  assert.match(index, /@import "\.\/foundations\/drawer-sidebar\.css";/);
});

test('Add New Sidebar tabs: Presentation, Options, Connections and Tools, each with its system icon', async () => {
  const products = await readFile(new URL('../src/admin-station-products.js', import.meta.url), 'utf8');
  const { systemIconNames } = await import('../src/admin-station-system-icons.js');
  const tabs = [...products.matchAll(/\{ id: '[a-z]+', label: '([A-Za-z]+)', icon: '([a-z-]+)'/g)].map((match) => [match[1], match[2]]);
  assert.deepEqual(tabs, [['Presentation', 'presentation-chart-bar'], ['Options', 'adjustments-horizontal'], ['Connections', 'link'], ['Tools', 'tool']]);
  assert.ok(tabs.every(([, icon]) => systemIconNames.has(icon)));
});

test('Add New Sidebar tabs print each section label straight into the Drawer Body shell', async () => {
  const sections = await readFile(new URL('../src/admin-station-add-new-sections.js', import.meta.url), 'utf8');
  assert.match(sections, /ADMIN_DRAWER_TAB_EVENT/);
  assert.match(sections, /adminDrawerCompartment\(shell, 'body'\)/);
  assert.match(sections, /createActivityHeading\(document, activityCount\), createActivityCards\(document\)/);
  assert.match(sections, /createPromotionsHeading\(document, activePromotionCount\)/);
  assert.match(sections, /function sectionUnit\(document, name, label, pieces\) \{\s*const unit = document\.createElement\('section'\);\s*unit\.className = 'wex-admin-drawer-section';/);
  assert.match(sections, /sectionUnit\(document, 'promotions', 'Promotions', \[/);
  assert.match(sections, /sectionUnit\(document, 'activity', 'Activity', \[/);
  assert.match(sections, /setAdminDrawerHeaderLocation\(shell, label\)/);
  assert.match(sections, /createProductSummary\(shell, product\)/);
  assert.match(sections, /body\.replaceChildren\(\.\.\.\(id === 'presentation'/);
  assert.doesNotMatch(sections, /createNotificationModule|createPromotionsModule|wex-admin-add-new-section/);
});

test('the section lines stretch across the room the capped Body content leaves', async () => {
  const summary = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  const sections = await readFile(new URL('../src/admin-station-add-new-sections.css', import.meta.url), 'utf8');
  const insets = /margin-inline: calc\(-1 \* var\(--wex-admin-shell-drawer-body-start-inset\)\) calc\(-1 \* var\(--wex-admin-shell-drawer-body-end-inset\)\);[^}]*padding-inline: var\(--wex-admin-shell-drawer-body-start-inset\) var\(--wex-admin-shell-drawer-body-end-inset\);/;
  assert.match(sections, new RegExp(`\\.wex-admin-drawer-main \\{[^}]*${insets.source}[^}]*border-block-end: var\\(--wex-border-width-default\\) solid var\\(--wex-color-border-subtle\\);`));
  assert.match(sections, new RegExp(`\\.wex-admin-drawer-section\\[data-admin-drawer-unit="promotions"\\]:has\\(> \\.wex-admin-promotions__list\\) \\{[^}]*${insets.source}`));
  assert.doesNotMatch(summary, /border-block-end|margin-inline: calc/);
});

test('each section is one unit: its row and cards sit in one element, the Body gap spaces the units', async () => {
  const css = await readFile(new URL('../src/admin-station-add-new-sections.css', import.meta.url), 'utf8');
  const activity = await readFile(new URL('../src/admin-station-activity.css', import.meta.url), 'utf8');
  assert.match(css, /\.wex-admin-drawer-section \{\s*display: grid;\s*gap: var\(--wex-space-12\);/);
  assert.match(css, /\.wex-admin-drawer-section\[data-admin-drawer-unit="promotions"\]:has\(> \.wex-admin-promotions__list\) \{[^}]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.doesNotMatch(css + activity, /drawer-body\[data-admin-drawer-section="presentation"\] > \.wex-admin-(promotions|activity)__list/);
});

test('a zero count is never shown: the header pill count and the Promotions count hide at zero', async () => {
  const [header, promotions] = await Promise.all([
    readFile(new URL('../src/admin-station-drawer-header.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8'),
  ]);
  assert.match(header, /badge\.textContent = count > 0 \? String\(count\) : '';/);
  assert.match(header, /badge\.hidden = count <= 0;/);
  assert.match(promotions, /if \(activeCount > 0\) \{[\s\S]*wex-admin-promotions-heading__count[\s\S]*\} else \{[\s\S]*No active promotions/);
});

test('the header pill is Pending with a count while anything is pending, otherwise the supplied status, and See all is disabled with no active promotions', async () => {
  const [header, notifications, drawerNotifications, promotions] = await Promise.all([
    readFile(new URL('../src/admin-station-drawer-header.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-notifications.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-drawer-notifications.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8'),
  ]);
  assert.match(header, /const status = count > 0 \? 'pending' : requested;/);
  assert.match(header, /renderStatus\(shell\);/);
  assert.match(notifications, /config\.onActionRequiredChange\?\.\(unreadAction\);/);
  assert.match(drawerNotifications, /onActionRequiredChange: \(count\) => setAdminDrawerHeaderCount\(shell, count\)/);
  assert.match(promotions, /if \(activeCount <= 0\) seeAll\.setAttribute\('disabled', ''\);/);
});

test('each promotion card options button opens a small dropdown menu with View and Edit', async () => {
  const [promotions, css] = await Promise.all([
    readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.css', import.meta.url), 'utf8'),
  ]);
  assert.match(promotions, /wex-dropdown-menu--small wex-admin-promotion__menu-list/);
  assert.match(promotions, /\[\['view', 'View'\], \['edit', 'Edit'\]\]/);
  assert.match(promotions, /wex-dropdown-menu__item--small/);
  assert.match(promotions, /PROMOTION_ACTION_EVENT = 'wex:admin-promotion-action'/);
  assert.match(promotions, /event\.key === 'Escape'/);
  assert.doesNotMatch(css, /\d+px/);
});

test('Presentation prints the Activity row and the two most recent activity cards, with tokens only', async () => {
  const [activity, css] = await Promise.all([
    readFile(new URL('../src/admin-station-activity.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-activity.css', import.meta.url), 'utf8'),
  ]);
  ['Product price updated', 'New order created', 'New review'].forEach((title) => assert.match(activity, new RegExp(`title: '${title}'`)));
  assert.match(activity, /ACTIVITY_RECENT_COUNT = 2/);
  assert.match(activity, /activities\.slice\(0, ACTIVITY_RECENT_COUNT\)/);
  assert.match(activity, /'Activity'/);
  assert.match(activity, /'See all'/);
  assert.match(activity, /if \(count <= 0\) seeAll\.setAttribute\('disabled', ''\)/);
  assert.doesNotMatch(activity, /style\.|innerHTML|Notifications/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b|\d+px|rgb/i);
});

test('the preview promotions are Black Friday and Adults at kids Price, with the start and end dates in separate rows', async () => {
  const promotions = await readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8');
  assert.match(promotions, /title: 'Black Friday', tone: 'success', owner: 'By Jake Harper', start: 'Jan 10, 2024', end: 'Jan 31, 2024', audience: 'New Customers'/);
  assert.match(promotions, /title: 'Adults at kids Price', tone: 'success', owner: 'By Amanda Collins', start: 'Jan 10, 2024', end: 'Jan 31, 2024', audience: 'New Customers'/);
  assert.match(promotions, /\['calendar', promotion\.start\], \['calendar', promotion\.end\]/);
});

test('the Product Summary lists Platform ID then Booking ID, has no ID chip under the image, and gives the image column 0.6fr', async () => {
  const js = await readFile(new URL('../src/admin-station-product-summary.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.match(js, /\['Platform ID', node\(document, 'span', 'wex-type-body-small-regular', product\.id\)\],\s*\['Booking ID', node\(document, 'span', 'wex-type-navigation-small-semibold', product\.productCode\)\]/);
  assert.match(js, /media\.append\(picture\);/);
  assert.doesNotMatch(js + css, /product-summary__id\b/);
  assert.match(css, /grid-template-columns: minmax\(0, 2fr\) minmax\(0, 0\.6fr\);/);
});

test('the Activity cards share three columns so every time starts at the same left edge; the time never splits', async () => {
  const js = await readFile(new URL('../src/admin-station-activity.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-activity.css', import.meta.url), 'utf8');
  assert.match(js, /createSystemIcon\(document, 'clock'\)/);
  assert.doesNotMatch(js, /'calendar'|__content/);
  assert.match(js, /header\.append\(heading, time, menu\);/);
  assert.match(css, /__list \{[^}]*grid-template-columns: minmax\(max-content, 1fr\) max-content auto;/);
  assert.match(css, /\.wex-admin-activity \{[^}]*grid-column: 1 \/ -1;[^}]*grid-template-columns: subgrid;/);
  assert.match(css, /__header \{[^}]*grid-template-columns: subgrid;/);
  assert.match(css, /__time \{\s*white-space: nowrap;/);
  assert.match(css, /__menu \{[^}]*align-self: stretch;[^}]*align-items: center;/);
  assert.doesNotMatch(css, /__end\b|__content/);
});

test('the title icons carry a status tone: green success, yellow warning, red error, blue info', async () => {
  const [activityJs, promoJs] = await Promise.all([
    readFile(new URL('../src/admin-station-activity.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8'),
  ]);
  assert.match(activityJs, /mark\.dataset\.tone = activity\.tone;/);
  assert.match(activityJs, /id: 'order-created', icon: 'cart', tone: 'success'/);
  assert.match(activityJs, /id: 'price-updated', icon: 'tool', tone: 'info'/);
  assert.match(promoJs, /tag\.dataset\.tone = promotion\.tone;/);
  assert.match(promoJs, /id: 'black-friday', title: 'Black Friday', tone: 'success'/);
});

test('when a title and a time do not fit in any Activity card, every card stacks its time', async () => {
  const js = await readFile(new URL('../src/admin-station-activity.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-activity.css', import.meta.url), 'utf8');
  assert.match(js, /toggleAttribute\('data-time-stacked', list\.scrollWidth > list\.clientWidth\)/);
  assert.match(js, /removeAttribute\('data-time-stacked'\)/);
  assert.match(css, /__list\[data-time-stacked\] \.wex-admin-activity__time \{\s*grid-column: 1 \/ 3;\s*grid-row: 2;/);
  assert.doesNotMatch(css, /order: -1/);
});

test('the Promotion cards flow one to a row when a card would be narrower than 160px', async () => {
  const css = await readFile(new URL('../src/admin-station-promotions.css', import.meta.url), 'utf8');
  assert.match(css, /__list \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(calc\(var\(--wex-space-64\) \* 2\.5\), 1fr\)\);/);
});

test('the Promotion cards share every row, so matching details sit on the same line', async () => {
  const css = await readFile(new URL('../src/admin-station-promotions.css', import.meta.url), 'utf8');
  assert.match(css, /\.wex-admin-promotion \{[^}]*grid-row: span 5;[^}]*grid-template-rows: subgrid;/);
  assert.match(css, /\.wex-admin-promotion__details \{[^}]*grid-row: span 4;[^}]*grid-template-rows: subgrid;/);
});

test('icons beside text use the global Icon Label rule, so they stay level with the first line', async () => {
  const [activityJs, activityCss, promoJs, promoCss] = await Promise.all([
    readFile(new URL('../src/admin-station-activity.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-activity.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/admin-station-promotions.css', import.meta.url), 'utf8'),
  ]);
  assert.match(activityJs, /wex-admin-activity__heading wex-icon-label/);
  assert.match(activityJs, /wex-admin-activity__time wex-icon-label wex-type-body-small-regular/);
  assert.match(activityJs, /wex-icon-label__icon wex-type-navigation-small-semibold/);
  assert.match(activityJs, /wex-icon-label__icon wex-type-body-small-regular/);
  assert.match(promoJs, /wex-admin-promotion__header wex-icon-label/);
  assert.match(promoJs, /wex-admin-promotion__detail wex-icon-label/);
  assert.match(promoJs, /wex-icon-label__icon wex-type-navigation-small-semibold/);
  assert.match(promoJs, /wex-icon-label__icon wex-type-body-small-regular/);
  assert.doesNotMatch(activityCss + promoCss, /1lh|activity__heading \{[^}]*(display|align-items)|promotion__detail \{|promotion__header \{/);
});

test('Half does not exist when it would be under 720px, so the Drawer jumps from Default to Wide, and Full is off', async () => {
  const js = await readFile(new URL('../src/admin-station-drawer.js', import.meta.url), 'utf8');
  assert.match(js, /const HALF_MIN_WIDTH = 720;/);
  assert.match(js, /const halfExists = width\('half'\) > width\('default'\) \+ 1 && width\('half'\) >= HALF_MIN_WIDTH;/);
});

test('the Product Summary image has a 16px shell and floats on small devices so content breaks around it', async () => {
  const js = await readFile(new URL('../src/admin-station-product-summary.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.match(css, /__image \{[^}]*border-radius: var\(--wex-space-16\);/);
  assert.match(css, /\.wex-admin-product-section-head\.wex-admin-product-summary__heading \{\s*display: none;/);
  assert.match(js, /section\.append\(createProductSectionHead\(document, 'overview', 'wex-admin-product-summary__heading'\), media, details\);/);
  const small = css.slice(css.indexOf('@media (max-width: 767px)'));
  assert.match(small, /__media \{\s*float: inline-end;/);
  assert.match(small, /__row \{\s*grid-template-columns: 9ch minmax\(0, 1fr\);/);
  assert.doesNotMatch(small, /nth-child|nth-of-type/);
});

test('Overview and Pricing sit the same 16px below their heading on every width', async () => {
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  const pricing = await readFile(new URL('../src/admin-station-product-pricing.css', import.meta.url), 'utf8');
  assert.match(css.slice(css.indexOf('@media (max-width: 767px)')), /__heading \{\s*margin-block-end: var\(--wex-admin-shell-drawer-heading-gap\);/);
  assert.match(pricing, /\.wex-admin-product-pricing \.wex-admin-product-summary__rows \{\s*margin-block-start: 0;/);
});

test('the heading gap is one variable: 16px, 8px in stacked Full, with the navigation line 8px above the heading', async () => {
  const sections = await readFile(new URL('../src/admin-station-add-new-sections.css', import.meta.url), 'utf8');
  const full = await readFile(new URL('../src/admin-station-drawer-full.css', import.meta.url), 'utf8');
  const pricing = await readFile(new URL('../src/admin-station-product-pricing.css', import.meta.url), 'utf8');
  const summary = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.match(sections, /--wex-admin-shell-drawer-heading-gap: var\(--wex-space-16\);/);
  const stacked = full.slice(full.indexOf('@container wex-admin-drawer (width < 840px)'));
  assert.match(stacked, /\.wex-admin-drawer-main \{\s*--wex-admin-shell-drawer-heading-gap: var\(--wex-space-8\);/);
  assert.match(stacked, /\.wex-admin-product-sections \{\s*margin-block-end: calc\(-1 \* var\(--wex-space-16\)\);/);
  assert.match(pricing, /gap: var\(--wex-admin-shell-drawer-heading-gap\);/);
  assert.match(summary, /row-gap: var\(--wex-admin-shell-drawer-heading-gap\);/);
});

test('Product Summary has no See all button; the footer View/Edit opens Full instead', async () => {
  const js = await readFile(new URL('../src/admin-station-product-summary.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /See all|onSeeAll|__actions/);
  assert.doesNotMatch(css, /__actions/);
  assert.match(css.slice(css.indexOf('@media (max-width: 767px)')), /__media \{\s*float: inline-end;[^}]*margin-block-end: var\(--wex-space-8\);/);
});

test('the section step count uses the Promotions count badge look, not the label chip', async () => {
  const js = await readFile(new URL('../src/admin-station-product-sections.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.match(js, /'wex-admin-product-section-head__count wex-type-body-small-regular'/);
  assert.match(css, /\.wex-admin-product-section-head__count \{[^}]*min-inline-size: var\(--wex-space-24\);\s*block-size: var\(--wex-space-24\);[^}]*background: var\(--wex-color-background-secondary\);/);
});

test('the horizontal Full navigation sits 8px below the icon strip and 8px above its line', async () => {
  const css = await readFile(new URL('../src/admin-station-drawer-full.css', import.meta.url), 'utf8');
  const stacked = css.slice(css.indexOf('@container wex-admin-drawer (width < 840px)'));
  assert.match(stacked, /drawer-body\[data-admin-drawer-section="presentation"\],\n  \.wex-admin-modal\[data-admin-drawer-mode="full"\] \.wex-admin-modal__body\[data-admin-drawer-section="presentation"\] \{[^}]*padding-block-start: var\(--wex-space-8\);/);
  assert.match(stacked, /\.wex-admin-product-sections \{[^}]*padding-block-end: var\(--wex-space-8\);/);
});

test('the Product Summary label moves to the top when its chips wrap onto a second row', async () => {
  const js = await readFile(new URL('../src/admin-station-product-summary.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/admin-station-product-summary.css', import.meta.url), 'utf8');
  assert.match(js, /toggleAttribute\('data-wrapped'/);
  assert.match(css, /__chips\[data-wrapped\]\) > \.wex-admin-product-summary__label \{\s*align-items: flex-start;/);
  assert.doesNotMatch(css, /border-block-start/);
});

test('the footer button closes the editor, not the Drawer, while editing (Cancel)', async () => {
  const js = await readFile(new URL('../src/admin-station-drawer.js', import.meta.url), 'utf8');
  assert.match(js, /data-admin-drawer-footer-close'\) && drawer\.hasAttribute\('data-admin-drawer-editing'\)\) exitAdminDrawerEditor\(shell\);\s*else closeAdminDrawer\(shell\);/);
});
