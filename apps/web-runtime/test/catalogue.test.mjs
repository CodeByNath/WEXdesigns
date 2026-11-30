import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const pagePaths = ['index.html', 'colour/index.html', 'typography/index.html', 'actions/index.html', 'layout/index.html', 'global-tokens/index.html', 'global-components/index.html', 'component-manager/index.html'];
const pages = await Promise.all(pagePaths.map(async (path) => [path, await readFile(new URL(`../${path}`, import.meta.url), 'utf8')]));
const pageByPath = Object.fromEntries(pages);
const pageSource = pages.map(([, source]) => source).join('\n');
const css = await readFile(new URL('../src/catalogue.css', import.meta.url), 'utf8');
const runtime = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const componentManagerPreview = await readFile(new URL('../component-manager/preview.html', import.meta.url), 'utf8');
const componentManagerPreviewRuntime = await readFile(new URL('../src/component-manager-preview.js', import.meta.url), 'utf8');
const adminStation = await readFile(new URL('../admin-station/index.html', import.meta.url), 'utf8');
const adminStationCss = await readFile(new URL('../src/admin-station.css', import.meta.url), 'utf8');
const adminStationRuntime = await readFile(new URL('../src/admin-station.js', import.meta.url), 'utf8');
const adminStationShell = await readFile(new URL('../src/admin-station-shell.js', import.meta.url), 'utf8');
const adminStationRuntimeBehaviour = await readFile(new URL('../src/admin-station-runtime.js', import.meta.url), 'utf8');
const adminStationHeaderResults = await readFile(new URL('../src/admin-station-header-results.js', import.meta.url), 'utf8');
const adminStationLocation = await readFile(new URL('../src/admin-station-location.js', import.meta.url), 'utf8');
const adminStationNavActions = await readFile(new URL('../src/admin-station-nav-actions.js', import.meta.url), 'utf8');
const adminStationNotifications = await readFile(new URL('../src/admin-station-notifications.js', import.meta.url), 'utf8');
const adminStationNotificationsCss = await readFile(new URL('../src/admin-station-notifications.css', import.meta.url), 'utf8');
const adminStationProfile = await readFile(new URL('../src/admin-station-profile.js', import.meta.url), 'utf8');
const adminStationProfileCss = await readFile(new URL('../src/admin-station-profile.css', import.meta.url), 'utf8');
const adminStationSearch = await readFile(new URL('../src/admin-station-search.js', import.meta.url), 'utf8');
const adminStationSearchCss = await readFile(new URL('../src/admin-station-search.css', import.meta.url), 'utf8');
const adminStationSidebar = await readFile(new URL('../src/admin-station-sidebar.js', import.meta.url), 'utf8');
const adminStationNavigation = await readFile(new URL('../src/admin-station-navigation.js', import.meta.url), 'utf8');
const renderDescriptionMaterializer = await readFile(new URL('../src/render-description.js', import.meta.url), 'utf8');
const viteConfig = await readFile(new URL('../vite.config.ts', import.meta.url), 'utf8');
const buttonPresentation = await readFile(new URL('../../../packages/ui/src/components/button.ts', import.meta.url), 'utf8');
const logoPresentation = await readFile(new URL('../../../packages/ui/src/components/logo.ts', import.meta.url), 'utf8');
const headerFoundation = await readFile(new URL('../../../packages/wex/src/foundations/header.css', import.meta.url), 'utf8');
const wexLayout = await readFile(new URL('../../../packages/wex/src/foundations/layout.css', import.meta.url), 'utf8');
const wexTabNavigation = await readFile(new URL('../../../packages/wex/src/foundations/tab-navigation.css', import.meta.url), 'utf8');
const elementDirectories = await readdir(new URL('../../../packages/catalogue/content/elements', import.meta.url));

test('builds a neutral root catalogue entry surface and seven catalogue routes plus Admin Station access in order', () => {
  assert.deepEqual(Object.keys(pageByPath), pagePaths);
  assert.match(pageByPath['index.html'], /href="\.\/colour\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/typography\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/actions\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/layout\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/global-tokens\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/global-components\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/component-manager\/"/);
  assert.match(pageByPath['index.html'], /href="\.\/admin-station\/"/);
  const routes = ['./colour/', './typography/', './actions/', './layout/', './global-tokens/', './global-components/', './component-manager/', './admin-station/'];
  const root = pageByPath['index.html'];
  routes.reduce((lastIndex, route) => {
    const index = root.indexOf(`href="${route}"`);
    assert.ok(index > lastIndex, `${route} must follow the previous foundation route`);
    return index;
  }, -1);
  assert.doesNotMatch(pageByPath['index.html'], /data-wex-colour|type-system|wex-button/);
  assert.match(pageByPath['index.html'], /<h1 id="foundations-title"[^>]*>Catalogue pages<\/h1>/);
  assert.match(pageByPath['index.html'], /aria-label="Catalogue pages"/);
  assert.doesNotMatch(pageByPath['index.html'], /Foundation pages/);
});

test('keeps shared navigation, theme mechanics, and keyboard skip access on every page', () => {
  pages.forEach(([path, source]) => {
    assert.match(source, /<header class="catalogue-header">/);
    assert.match(source, /<footer class="catalogue-footer">/);
    assert.match(source, /id="theme-toggle"/);
    assert.match(source, /href="#main-content"/);
    assert.match(source, /id="main-content"/);
    if (path !== 'index.html') assert.match(source, /aria-label="Catalogue pages"/);
    assert.match(source, /src="(?:\.\/|\.\.\/)+src\/main\.js"/);
    assert.match(source, new RegExp(path === 'index.html' ? 'href="\\.\\/src\\/catalogue\\.css"' : 'href="\\.\\.\\/src\\/catalogue\\.css"'));
    if (path !== 'index.html' && path !== 'global-tokens/index.html') {
      assert.match(source, /href="\.\.\/global-tokens\/">Global Tokens<\/a>/);
    }
    if (path !== 'index.html' && path !== 'global-components/index.html') {
      assert.match(source, /href="\.\.\/global-components\/">Global Components<\/a>/);
    }
    if (path !== 'index.html' && path !== 'component-manager/index.html') {
      assert.match(source, /href="\.\.\/component-manager\/">Component Manager<\/a>/);
    }
    if (path !== 'index.html') {
      assert.match(source, /href="\.\.\/admin-station\/">Admin Station<\/a>/);
    }
  });
  assert.match(runtime, /localStorage\.setItem\('wex-theme'/);
  assert.match(runtime, /root\.dataset\.wexTheme/);
});

test('moves the existing colour presentation to its own route', () => {
  const colour = pageByPath['colour/index.html'];
  assert.match(colour, /<h1 id="colour-title"[^>]*>Colour<\/h1>/);
  assert.match(colour, /data-wex-colour="--wex-color-accent"/);
  assert.match(colour, /data-wex-colour="--wex-color-yellow"/);
  assert.match(colour, /data-wex-colour="--wex-color-green"/);
  assert.match(colour, /data-wex-colour="--wex-color-red"/);
});

test('keeps all registered typography specimens and computed facts on Typography', () => {
  const typography = pageByPath['typography/index.html'];
  assert.match(typography, /id="type-system"/);
  assert.match(typography, /data-wex-value="--wex-type-family-sans"/);
  assert.match(runtime, /weights: \['light', 'regular', 'semibold'\]/);
  assert.match(runtime, /weights: \['semibold'\]/);
  assert.match(runtime, /weights: \['light', 'regular'\]/);
  assert.match(runtime, /typographyTiers = \['small', 'default', 'large'\]/);
  assert.match(runtime, /\['normal', 'italic'\]/);
  assert.match(runtime, /family: computedStyle\.fontFamily/);
  assert.match(runtime, /size: computedStyle\.fontSize/);
  assert.match(runtime, /'line-height': computedStyle\.lineHeight/);
  assert.match(runtime, /weight: computedStyle\.fontWeight/);
  assert.match(runtime, /style: computedStyle\.fontStyle/);
  assert.doesNotMatch(css, /\.typography-[^{]*\{[^}]*\b(?:font-(?:family|size|weight|style)|line-height|letter-spacing)/);
});

test('limits Actions to existing Button presentation', () => {
  const actions = pageByPath['actions/index.html'];
  ['primary', 'neutral', 'subtle', 'borderless', 'warning', 'danger'].forEach((variant) => assert.match(actions, new RegExp(`wex-button--${variant}`)));
  assert.doesNotMatch(actions, /aria-pressed|onclick=|addEventListener\(['"]click/);
});

test('keeps the Global Components catalogue entrypoint empty', () => {
  const components = pageByPath['global-components/index.html'];
  assert.match(components, /<a aria-current="page" href="\.\/">Global Components<\/a>/);
  assert.match(components, /<h1 id="global-components-title"[^>]*>Global Components<\/h1>/);
  assert.match(components, /Registered components/);
  assert.doesNotMatch(components, /Button|wex-button|<button|aria-pressed|onclick=|addEventListener\(['"]click/);
});

test('shows the registered WEX Tab Navigation tokens in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-tab-navigation"/);
  ['WEX Tab Navigation Default', 'WEX Tab Navigation Small', 'Small / Horizontal', 'Small / Dropdown', 'WEX Tab Navigation Large'].forEach((name) => assert.match(tokens, new RegExp(name)));
  ['State \/ Hover', 'State \/ Selected', 'State \/ Focus', 'State \/ Pressed', 'Child and chevron'].forEach((name) => assert.match(tokens, new RegExp(name)));
  assert.match(css, /\.global-tokens__tab-navigation-sample/);
  assert.match(css, /--wex-tab-navigation-default-focus-color/);
});

test('shows the registered WEX Component Title tokens in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-component-title"/);
  assert.match(tokens, /WEX Component Title Default[\s\S]*wex-component-title/);
});

test('shows the registered WEX Action Button Icon Only tokens in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-action-button-icon-only"/);
  assert.match(tokens, /WEX Action Button Icon Only Small[\s\S]*wex-action-button-icon-only--small/);
});

test('shows the registered WEX Dropdown Menu tokens in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-dropdown-menu"/);
  assert.match(tokens, /WEX Dropdown Menu Default[\s\S]*wex-dropdown-menu--default[\s\S]*wex-dropdown-menu__item--default[\s\S]*WEX Dropdown Menu Small[\s\S]*wex-dropdown-menu--small[\s\S]*wex-dropdown-menu__item--small/);
});

test('shows the registered WEX Dropdown Component Modes in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-dropdown"/);
  assert.match(tokens, /WEX Dropdown Default[\s\S]*Component Mode: Notification Module[\s\S]*Component Mode: Notification Module \+ Small/);
  assert.match(tokens, /data-wex-component-mode="notification-module small"/);
});

test('shows the registered WEX Option Button tokens in Global Tokens', () => {
  const tokens = pageByPath['global-tokens/index.html'];
  assert.match(tokens, /data-global-token-role="wex-option-button"/);
  assert.match(tokens, /WEX Option Button Default[\s\S]*wex-option-button--default[\s\S]*WEX Option Button Small[\s\S]*wex-option-button--small/);
});

test('provides an isolated Component Manager sandbox with the approved Logo candidate only', () => {
  const manager = pageByPath['component-manager/index.html'];
  assert.match(manager, /<a aria-current="page" href="\.\/">Component Manager<\/a>/);
  assert.match(manager, /<h1 id="component-manager-title"[^>]*>Component Manager<\/h1>/);
  assert.match(manager, /data-component-manager-sandbox/);
  assert.match(manager, /mounts the approved Logo candidate in the Header-owned Brand allocation/);
  assert.match(componentManagerPreview, /Component preview/);
  assert.match(componentManagerPreview, /data-component-manager-logo-preview/);
  assert.match(componentManagerPreview, /id="component-manager-logo-mount"/);
  assert.match(componentManagerPreviewRuntime, /createLogoRenderDescription/);
  assert.match(componentManagerPreviewRuntime, /materializeRenderDescription/);
  assert.match(componentManagerPreview, /data-header-compartment="brand"/);
  assert.match(componentManagerPreview, /class="component-manager__logo-allocation"/);
  assert.doesNotMatch(componentManagerPreview, /Admin Shell|data-admin-shell-region/);
  assert.doesNotMatch(componentManagerPreviewRuntime, /createAdminShellMarkup|route:|callback|data-admin-shell-region/);
  assert.doesNotMatch(manager, /<button|<form|aria-pressed|onclick=|addEventListener\(['"]click/);
});

test('keeps Component Manager viewport tooling bound to current WEX layout thresholds', () => {
  const manager = pageByPath['component-manager/index.html'];
  assert.match(manager, /<fieldset id="component-manager-viewport-controls"[^>]*aria-describedby="component-manager-viewport-description"/);
  const modes = [
    { value: 'large', width: '1440', label: 'Large · 1440px' },
    { value: 'medium', width: '1024', label: 'Medium · 1024px' },
    { value: 'compact', width: '767', label: 'Compact · 767px' },
    { value: 'fluid', width: 'fluid', label: 'Fluid' },
  ];
  let previous = -1;
  modes.forEach(({ value, width, label }) => {
    const control = `value="${value}" data-component-manager-viewport-width="${width}" aria-controls="component-manager-preview-frame"`;
    const offset = manager.indexOf(control);
    assert.ok(offset > previous, `${value} follows the previous authorised viewport mode`);
    assert.match(manager, new RegExp(`${control}[\\s\\S]*${label}`));
    previous = offset;
  });
  assert.match(manager, /value="fluid"[^>]*checked/);
  assert.match(manager, /id="component-manager-viewport-status"[^>]*aria-live="polite"/);
  assert.match(manager, /<iframe id="component-manager-preview-frame"[^>]*title="Component Manager responsive preview"[^>]*src="\.\/preview\.html"[^>]*data-component-manager-viewport="fluid"/);
  assert.match(runtime, /componentManagerPreview\.style\.inlineSize = width === 'fluid' \? '100%' : `\$\{width\}px`/);
  assert.match(runtime, /dataset\.componentManagerViewport = control\.value/);
  assert.match(runtime, /postMessage\(\{ type: 'wex-theme', dark \}, window\.location\.origin\)/);
  assert.match(componentManagerPreview, /class="wex-layout"/);
  assert.match(componentManagerPreviewRuntime, /window\.getComputedStyle\(layout\)/);
  assert.match(componentManagerPreviewRuntime, /window\.innerWidth/);
  assert.match(manager, /href="\.\.\/admin-station\/">Admin Station<\/a>/);
  assert.doesNotMatch(manager, /Admin Shell|data-admin-station|wex-admin-shell/);
  assert.doesNotMatch(componentManagerPreviewRuntime, /1440|1024|767/);
  assert.match(css, /\.component-manager__preview-frame/);
  assert.match(css, /\.component-manager__preview-frame[\s\S]*min-block-size: calc\(var\(--wex-space-64\) \* 16\)/);
  assert.match(css, /\.component-manager__logo-allocation[\s\S]*inline-size: var\(--wex-space-64\);/);
  assert.doesNotMatch(manager, /<button|<form|data-component-(?:definition|fixture|registration)|Drawer|Data Card|Collection/);
  assert.match(componentManagerPreviewRuntime, /label: 'Logo'/);
  assert.match(headerFoundation, /@media \(max-width: 767px\)/);
});

test('keeps the Admin Shell as a standalone Admin Station runtime layout', () => {
  assert.match(viteConfig, /adminStation: fileURLToPath\(new URL\('\.\/admin-station\/index\.html'/);
  assert.match(adminStation, /data-admin-station-layout/);
  ['<header', '<aside', '<main', '<footer'].forEach((landmark) => assert.match(adminStation, new RegExp(landmark)));
  ['header', 'sidebar', 'main', 'footer'].forEach((region) => assert.match(adminStation, new RegExp(`data-admin-station-region="${region}"`)));
  assert.match(adminStation, /class="wex-admin-shell"/);
  assert.match(adminStation, /aria-label="Admin Station sidebar"/);
  assert.match(adminStation, /href="\.\.\/src\/admin-station\.css"/);
  assert.match(adminStation, /src="\.\.\/src\/admin-station\.js"/);
  assert.doesNotMatch(adminStation, /catalogue\.css|src\/main\.js/);
  assert.match(adminStation, /<nav class="wex-admin-shell__sidebar-navigation" aria-label="Admin navigation" data-sidebar-navigation><\/nav>/);
  assert.doesNotMatch(adminStation, /Data Card|Collection|<form|record|permission|persist|adapter|schema|style=/i);
  assert.match(pageSource, /href="\.\.\/admin-station\/">Admin Station<\/a>/);
  assert.match(adminStationCss, /packages\/wex\/src\/index\.css/);
  assert.doesNotMatch(adminStationCss, /catalogue|component-manager|#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationRuntime, /initialiseAdminStation\(shell\)/);
  assert.match(adminStationRuntimeBehaviour, /localStorage\.getItem\('wex-theme'\)/);
  assert.match(adminStationRuntimeBehaviour, /searchParams\.get\('theme'\)/);
  assert.match(adminStationRuntimeBehaviour, /matchMedia\('\(prefers-color-scheme: dark\)'\)/);
  assert.match(adminStationRuntimeBehaviour, /documentRoot\.dataset\.wexTheme/);
  assert.match(adminStationRuntimeBehaviour, /function applyTheme\(theme\)/);
  assert.match(adminStationRuntimeBehaviour, /data-theme-toggle/);
  assert.match(adminStationRuntimeBehaviour, /Switch to \$\{dark \? 'light' : 'dark'\} theme/);
  assert.match(adminStationRuntimeBehaviour, /mountHeaderNavActions\(shell, \{ primaryActionProperties: options\.primaryActionProperties \}\)/);
  assert.match(adminStationRuntimeBehaviour, /mountHeaderResultsShell\(shell\)/);
  assert.match(adminStation, /<section class="wex-admin-shell__header-results wex-dropdown" data-header-compartment="results" data-header-results-shell aria-label="Header results" hidden><\/section>/);
  assert.match(adminStationShell, /<section class="wex-admin-shell__header-results wex-dropdown" data-header-compartment="results" data-header-results-shell aria-label="Header results" hidden><\/section>/);
  assert.match(adminStationHeaderResults, /owner: string,/);
  assert.match(adminStationHeaderResults, /inlineSize\?: string,/);
  assert.match(adminStationHeaderResults, /blockSize\?: string,/);
  assert.match(adminStationHeaderResults, /results\.dataset\.headerResultsOwner = request\.owner;/);
  assert.match(adminStationHeaderResults, /results\.style\.setProperty\(HEADER_RESULTS_INLINE_SIZE_PROPERTY, request\.inlineSize\);/);
  assert.match(adminStationHeaderResults, /results\.style\.setProperty\(HEADER_RESULTS_BLOCK_SIZE_PROPERTY, request\.blockSize\);/);
  assert.match(adminStationHeaderResults, /results\.style\.removeProperty\(HEADER_RESULTS_INLINE_SIZE_PROPERTY\);/);
  assert.match(adminStationHeaderResults, /results\.style\.removeProperty\(HEADER_RESULTS_BLOCK_SIZE_PROPERTY\);/);
  assert.match(adminStationHeaderResults, /results\.hidden = false;/);
  assert.match(adminStationHeaderResults, /results\.hidden = true;/);
  assert.match(adminStationHeaderResults, /wex:header-results-request/);
  assert.match(adminStationHeaderResults, /event\.composedPath\(\)\.includes\(results\)/);
  assert.match(adminStationHeaderResults, /shell\.ownerDocument\.addEventListener\('click', \(event\) => \{/);
  assert.match(adminStationHeaderResults, /event\.target\.closest\('\[data-header-results-trigger\]'\)/);
  assert.match(adminStationHeaderResults, /if \(!results\.hidden && results\.dataset\.headerResultsOwner === request\.owner\) \{[\s\S]*return closeHeaderResultsShell\(shell\);/);
  assert.match(adminStationHeaderResults, /if \(trigger && shell\.contains\(trigger\)\) trigger\.dataset\.headerResultsTrigger = '';/);
  assert.match(adminStationHeaderResults, /An action without a results surface simply does\s*\n \* not call this function\./);
  assert.doesNotMatch(adminStationHeaderResults, /createElement|append\(|replaceChildren|innerHTML/);
  assert.match(adminStationNavActions, /Mounts the Header's right-side navigation actions as one three-region component/);
  assert.match(adminStationNavActions, /theme\.dataset\.themeToggle/);
  assert.match(adminStationNavActions, /theme\.className = 'wex-admin-shell__sidebar-tab wex-admin-shell__nav-sub-action';/);
  assert.match(adminStationNavActions, /createSubAction\('notification', 'Notifications', 'notificationsAction'\)/);
  assert.doesNotMatch(adminStationNavActions, /emailAction|createSubAction\('email'/);
  assert.match(adminStationNavActions, /import \{ mountHeaderNotifications \} from '\.\/admin-station-notifications\.js';/);
  assert.match(adminStationNavActions, /if \(notificationsAction instanceof HTMLButtonElement\) mountHeaderNotifications\(shell, notificationsAction\);/);
  assert.match(adminStationNavActions, /import \{ mountHeaderProfile \} from '\.\/admin-station-profile\.js';/);
  assert.match(adminStationNavActions, /mountHeaderProfile\(shell, primary\);/);
  assert.match(adminStationNavActions, /navigation\.append\(\s*theme,\s*createSubAction\('notification', 'Notifications', 'notificationsAction'\),\s*\);/);
  assert.match(adminStationNavActions, /createIcon\(document, 'moon'/);
  assert.match(adminStationNavActions, /createIcon\(document, 'sun'/);
  assert.match(adminStationNavActions, /searchBounds\.right > navigationBounds\.right[\s\S]*location\.scrollWidth > location\.clientWidth/);
  assert.match(adminStationNavActions, /actions\.replaceChildren\(search, subActions, primary\)/);
  assert.doesNotMatch(adminStationNavActions, /requestHeaderResultsShell/);
  assert.match(adminStationCss, /@import "\.\/admin-station-notifications\.css";/);
  assert.match(adminStationCss, /@import "\.\/admin-station-profile\.css";/);
  assert.match(adminStationCss, /@import "\.\/admin-station-search\.css";/);
  assert.match(adminStationProfile, /const PROFILE_OWNER = 'profile';/);
  assert.match(adminStationProfile, /trigger\.setAttribute\('aria-label', 'Toggle profile menu'\);/);
  assert.match(adminStationProfile, /event\.key !== 'Escape' \|\| !isOpen\(\)/);
  assert.match(adminStationProfile, /requestHeaderResultsShell\(shell,/);
  assert.match(adminStationProfile, /This host has not supplied profile information or account actions\./);
  assert.match(adminStationProfile, /createUnavailableAction\(document, 'account', 'Edit profile'\)/);
  assert.match(adminStationProfile, /createUnavailableAction\(document, 'settings', 'Account settings'\)/);
  assert.match(adminStationProfile, /createUnavailableAction\(document, 'support', 'Support'\)/);
  assert.match(adminStationProfile, /function createExitToWordPressLink\(document\)/);
  assert.match(adminStationProfile, /link\.href = '\/wp-admin\/'/);
  assert.match(adminStationProfile, /wex-admin-profile__exit-link/);
  assert.match(adminStationProfile, /label\.textContent = 'Exit to WordPress';/);
  assert.match(adminStationProfile, /createExitToWordPressLink\(document\)/);
  assert.match(adminStationProfile, /header\.className = 'wex-admin-profile__header';/);
  assert.match(adminStationProfile, /footer\.className = 'wex-admin-profile__footer';/);
  assert.match(adminStationProfile, /close\.textContent = 'Close';/);
  assert.match(adminStationProfile, /close\.className = 'wex-button wex-button--small wex-button--neutral';/);
  assert.match(adminStationProfile, /signOut\.disabled = true;/);
  assert.match(adminStationProfile, /signOut\.className = 'wex-button wex-button--small wex-button--primary';/);
  assert.match(adminStationProfile, /close\.addEventListener\('click', \(\) => \{ closeProfile\(\); \}\);/);
  assert.doesNotMatch(adminStationProfile, /fetch\(|localStorage|style=|#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationProfileCss, /border-radius: var\(--wex-radius-large\);/);
  assert.match(adminStationProfileCss, /background: var\(--wex-color-background-primary\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__identity-icon\s*\{[\s\S]*background: var\(--wex-color-surface-selected\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__header\s*\{[\s\S]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(adminStationNavActions, /import \{ mountHeaderSearch \} from '\.\/admin-station-search\.js';/);
  assert.match(adminStationNavActions, /if \(searchInput instanceof HTMLInputElement\) mountHeaderSearch\(shell, searchInput\);/);
  assert.match(adminStationNavActions, /export function createHeaderActionIcon\(document, name\)/);
  assert.match(adminStationSearch, /const SEARCH_OWNER = 'search';/);
  assert.match(adminStationSearch, /requestHeaderResultsShell\(shell,/);
  assert.match(adminStationSearch, /const openSearch = \(\) => \{\s*if \(isOpen\(\)\) return;/);
  assert.match(adminStationSearch, /input\.addEventListener\('input'/);
  assert.match(adminStationSearch, /Top results/);
  assert.match(adminStationSearch, /Best matches/);
  assert.match(adminStationSearch, /Other results/);
  assert.match(adminStationSearch, /Recent searches/);
  assert.match(adminStationSearch, /const availableFilters = filterInputs\.filter\(\(\[value\]\) => value === 'all'/);
  assert.match(adminStationSearch, /filters\.hidden = queryMatches\.length === 0;/);
  assert.match(adminStationSearch, /filters\.replaceChildren\(\.\.\.filterButtons\.filter/);
  assert.match(adminStationSearch, /count\.classList\.toggle\('wex-admin-search__count--empty', matched\.length === 0\);/);
  assert.match(adminStationSearch, /clear\.textContent = 'Clear search';/);
  assert.doesNotMatch(adminStationSearch, /fetch\(|localStorage|style=|#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationSearchCss, /border-radius: var\(--wex-radius-large\);/);
  assert.match(adminStationSearchCss, /background: var\(--wex-color-background-primary\);/);
  assert.match(adminStationSearchCss, /\.wex-admin-search__result-icon\s*\{[\s\S]*background: var\(--wex-color-surface-selected\);/);
  assert.match(adminStationSearchCss, /\.wex-button\.wex-admin-search__filter:not\(\[aria-pressed="true"\]\):hover:not\(:focus\)\s*\{\s*background-color: var\(--wex-color-surface-selected\);/);
  assert.match(adminStationSearchCss, /\.wex-admin-search__footer\s*\{[\s\S]*border-block-start: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.doesNotMatch(adminStationSearchCss, /#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__footer\s*\{[\s\S]*border-block-start: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*box-sizing: border-box;[\s\S]*block-size: var\(--wex-tab-navigation-small-target-size\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*min-block-size: var\(--wex-tab-navigation-small-target-size\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*gap: var\(--wex-tab-navigation-small-gap\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*padding-inline-start: var\(--wex-tab-navigation-small-root-padding-inline-start\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*font-family: var\(--wex-tab-navigation-small-font-family\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action\s*\{[\s\S]*border-radius: var\(--wex-radius-large\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action-icon\s*\{[\s\S]*inline-size: var\(--wex-tab-navigation-small-icon-allocation-size\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action-icon\s*\{[\s\S]*block-size: var\(--wex-tab-navigation-small-icon-allocation-size\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action-icon\s*\{[\s\S]*aspect-ratio: 1;/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action-icon svg\s*\{[\s\S]*inline-size: var\(--wex-tab-navigation-small-icon-size\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action:disabled\s*\{[\s\S]*opacity: var\(--wex-opacity-disabled\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action:not\(:disabled\):hover\s*\{[\s\S]*background-color: var\(--wex-tab-navigation-small-hover-background\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action:not\(:disabled\):active\s*\{[\s\S]*background-color: var\(--wex-button-neutral-background-pressed\);[\s\S]*color: var\(--wex-button-neutral-foreground-pressed\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action:not\(:disabled\):active,\s*\.wex-admin-profile__action:focus\s*\{[\s\S]*border-color: var\(--wex-outer-ring-color\);/);
  assert.match(adminStationProfileCss, /\.wex-admin-profile__action:not\(:disabled\):active::after,\s*\.wex-admin-profile__action:focus::after\s*\{[\s\S]*border: var\(--wex-tab-navigation-small-focus-inner-width\) solid var\(--wex-tab-navigation-small-focus-color\);/);
  assert.doesNotMatch(adminStationProfileCss, /\.wex-admin-profile__action\.wex-admin-profile__exit-link\s*\{/);
  assert.doesNotMatch(adminStationProfileCss, /#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationNotifications, /owner: NOTIFICATIONS_OWNER,/);
  assert.match(adminStationNotifications, /requestHeaderResultsShell\(shell, \{ owner: NOTIFICATIONS_OWNER, mode: 'notification-module' \}, trigger\);/);
  assert.doesNotMatch(adminStationNotifications, /inlineSize:|blockSize:/);
  assert.match(adminStationNotifications, /Mark all as read/);
  assert.match(adminStationNotifications, /Newest first/);
  assert.match(adminStationNotifications, /Oldest first/);
  assert.match(adminStationNotifications, /Priority first/);
  assert.doesNotMatch(adminStationNotifications, /Restore sample data/);
  assert.doesNotMatch(adminStationNotifications, /createNotificationOptionIcon/);
  assert.match(adminStationNotifications, /notifications\.filter\(matchesFilter\)\.sort\(compareNotifications\)/);
  assert.match(adminStationNotifications, /sort = button\.dataset\.notificationSort \?\? 'newest';/);
  assert.match(adminStationNotifications, /const closeOptions = \(\) => \{[\s\S]*options\.hidden = true;[\s\S]*more\.setAttribute\('aria-expanded', 'false'\);/);
  assert.match(adminStationNotifications, /document\.addEventListener\('click', \(event\) => \{[\s\S]*headerActions\.contains\(event\.target\)[\s\S]*closeOptions\(\);/);
  assert.match(adminStationNotifications, /createNotificationIcon\(document, notification\.icon\)/);
  assert.match(adminStationNotifications, /visual\.className = 'wex-admin-notifications__icon';/);
  assert.match(adminStationNotifications, /svg\.classList\.add\('wex-admin-notifications__icon-svg'\);/);
  assert.match(adminStationNotifications, /createMoreActionIcon\(document\)/);
  assert.match(adminStationNotifications, /title\.className = config\.titleStyle === 'component-title' \? 'wex-component-title' : 'wex-type-navigation-large-semibold';/);
  assert.match(adminStationNotifications, /wex-admin-notifications__count wex-type-navigation-small-semibold/);
  assert.match(adminStationNotifications, /wex-button wex-button--default wex-button--subtle wex-option-button--default wex-admin-notifications__more/);
  assert.match(adminStationNotifications, /more\.append\(createMoreActionIcon\(document\)\)/);
  assert.doesNotMatch(adminStationNotificationsCss, /__more\b|__item-menu-toggle/);
  assert.match(adminStationNotifications, /wex-button wex-button--small wex-button--subtle wex-option-button--small wex-admin-notifications__item-menu-toggle/);
  assert.match(adminStationNotifications, /close\.textContent = 'Close';/);
  assert.match(adminStationNotifications, /markAllRead\.textContent = 'Mark all as read';/);
  assert.match(adminStationNotifications, /close\.className = 'wex-button wex-button--small wex-button--neutral';/);
  assert.match(adminStationNotifications, /markAllRead\.className = 'wex-button wex-button--small wex-button--primary';/);
  assert.match(adminStationNotifications, /close\.addEventListener\('click', \(\) => \{ config\.onClose\(\); \}\);/);
  assert.match(adminStationNotifications, /onClose: \(\) => \{ closeHeaderResultsShell\(shell\); \}/);
  assert.match(adminStationNotifications, /itemMenuToggle\.dataset\.notificationItemMenuToggle = notification\.id;/);
  assert.match(adminStationNotifications, /const view = createNotificationOption\(document, 'View'\);/);
  assert.match(adminStationNotifications, /const readState = createNotificationOption\(document, viewEdit \? 'Edit' : notification\.unread \? 'Read' : 'Unread'\);/);
  assert.match(adminStationNotifications, /readState\.dataset\.notificationItemAction = viewEdit \? 'edit' : notification\.unread \? 'read' : 'unread';/);
  assert.match(adminStationNotifications, /notificationTitle\.prepend\(unreadIndicator\);/);
  assert.match(adminStationNotifications, /openItemMenuDirection = 'down';\s*render\(\);\s*fitItemMenu\(menuId\);/);
  assert.match(adminStationNotifications, /menu\.scrollIntoView\(\{ block: 'nearest' \}\);/);
  assert.match(adminStationNotifications, /content\.append\(timeRow\);/);
  assert.match(adminStationNotifications, /meta\.append\(itemMenu\);/);
  assert.match(adminStationNotifications, /notification\.unread = action === 'unread';/);
  assert.match(adminStationNotifications, /if \(left\.unread !== right\.unread\) return Number\(right\.unread\) - Number\(left\.unread\);/);
  assert.match(adminStationNotifications, /list\.addEventListener\('click', \(event\) => \{\s*itemMenuClickHandled = true;/);
  assert.doesNotMatch(adminStationNotifications, /stopPropagation/);
  assert.match(adminStationNotifications, /openItemMenuId !== null && !target\?\.closest\('\[data-notification-item-menu\]'\)/);
  assert.match(adminStationNotifications, /list\.addEventListener\('scroll', \(\) => \{\s*header\.classList\.toggle\('wex-admin-notifications__header--scrolled', list\.scrollTop > 0\);/);
  assert.match(adminStationNotifications, /count\.classList\.toggle\('wex-admin-notifications__count--empty', unreadCount === 0\);/);
  assert.doesNotMatch(adminStationNotifications, /viewAll/);
  assert.match(adminStationNotifications, /header\.append\(heading, headerActions, filters\);/);
  assert.match(adminStationNotifications, /wrapper\.className = 'wex-admin-notifications__wrapper';/);
  assert.match(adminStationNotifications, /Action required/);
  assert.doesNotMatch(adminStationNotifications, /View all notifications/);
  assert.match(adminStationNotifications, /requestHeaderResultsShell\(shell,/);
  assert.match(adminStationNotifications, /if \(results\.dataset\.headerResultsOwner !== NOTIFICATIONS_OWNER\) results\.replaceChildren\(wrapper\);/);
  assert.doesNotMatch(adminStationNotifications, /fetch\(|localStorage|style=|#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationNotificationsCss, /var\(--wex-color-background-primary\)/);
  assert.match(adminStationNotificationsCss, /var\(--wex-color-surface-selected\)/);
  assert.match(adminStationNotificationsCss, /var\(--wex-space-16\)/);
  assert.match(adminStationNotificationsCss, /grid-template-columns: var\(--wex-space-48\) minmax\(0, 1fr\) auto;/);
  assert.match(adminStationNotifications, /wex-admin-notifications__tab wex-admin-notifications__tab--small-horizontal/);
  assert.match(adminStationNotifications, /wex-admin-notifications__tab--small-dropdown/);
  assert.match(adminStationNotifications, /function createNotificationOption\(document, label\) \{[\s\S]*className = 'wex-admin-notifications__tab wex-admin-notifications__tab--small-dropdown wex-admin-notifications__option';/);
  assert.match(adminStationNotifications, /sortButtons\.forEach\(\(button\) => \{[\s\S]*notificationSort === sort/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__wrapper\s*\{[\s\S]*padding: var\(--wex-space-8\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__count\s*\{[\s\S]*padding-block: var\(--wex-pill-notification-message-padding-block\);[\s\S]*padding-inline: var\(--wex-pill-notification-message-padding-inline\);[\s\S]*border-radius: var\(--wex-pill-notification-message-radius\);[\s\S]*background: var\(--wex-pill-notification-message-background\);[\s\S]*color: var\(--wex-pill-notification-message-foreground\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__count--empty\s*\{\s*opacity: 0\.5;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-horizontal\s*\{[\s\S]*border-radius: var\(--wex-tab-navigation-small-horizontal-radius\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__icon\s*\{[\s\S]*background: var\(--wex-color-surface-selected\);[\s\S]*color: var\(--wex-color-icon-primary\);/);
  assert.doesNotMatch(adminStationNotificationsCss, /\.wex-admin-notifications__item\[data-unread="true"\] \.wex-admin-notifications__icon/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__icon-svg\s*\{[\s\S]*inline-size: var\(--wex-icon-size-20\);[\s\S]*block-size: var\(--wex-icon-size-20\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__meta\s*\{[\s\S]*display: flex;[\s\S]*align-items: center;[\s\S]*justify-content: end;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__item-menu\s*\{[\s\S]*position: relative;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__item-menu-options\s*\{[\s\S]*inset-block-start: auto;[\s\S]*inset-block-end: calc\(100% \+ var\(--wex-space-4\)\);[\s\S]*inset-inline-end: 0;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__list\s*\{[\s\S]*min-block-size: 0;[\s\S]*overflow: auto;[\s\S]*\}/);
  assert.doesNotMatch(adminStationNotificationsCss.match(/\.wex-admin-notifications__list\s*\{[\s\S]*?\n\}/)?.[0] ?? '', /padding:/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__group\s*\{[\s\S]*padding: var\(--wex-space-12\) var\(--wex-space-16\);[\s\S]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__item\s*\{[\s\S]*padding-inline: var\(--wex-space-16\);[\s\S]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__item\s*\{[\s\S]*position: relative;[\s\S]*align-items: start;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__content\s*\{[\s\S]*display: flex;[\s\S]*flex-wrap: wrap;[\s\S]*align-items: baseline;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__content h3\s*\{\s*flex-basis: 100%;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__time-row\s*\{\s*flex-basis: 100%;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__filters\s*\{[\s\S]*overflow-x: auto;[\s\S]*scrollbar-width: none;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__filters::\-webkit-scrollbar\s*\{\s*display: none;/);
  assert.doesNotMatch(adminStationNotificationsCss, /\.wex-admin-notifications__time-row::before/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__item-menu\[data-notification-item-menu-direction="down"\] \.wex-admin-notifications__item-menu-options\s*\{[\s\S]*inset-block-start: calc\(100% \+ var\(--wex-space-4\)\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__unread-indicator\s*\{\s*float: inline-start;[\s\S]*margin-block-start: calc\(var\(--wex-space-4\) \+ var\(--wex-space-2\)\);[\s\S]*margin-inline-end: var\(--wex-space-8\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__header\s*\{[\s\S]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);[\s\S]*background: var\(--wex-color-background-primary\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__header--scrolled\s*\{[\s\S]*box-shadow:/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-horizontal:not\(:disabled\):active::after,[\s\S]*--wex-tab-navigation-small-horizontal-focus-inner-width/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-dropdown:not\(:disabled\):active::after,[\s\S]*--wex-tab-navigation-small-dropdown-focus-inner-width/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-horizontal:not\(\[aria-pressed="true"\]\):hover\s*\{[\s\S]*--wex-tab-navigation-small-horizontal-hover-background/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-dropdown\[aria-pressed="true"\]\s*\{[\s\S]*--wex-tab-navigation-small-dropdown-selected-background/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-horizontal:not\(:disabled\):active\s*\{[\s\S]*background: var\(--wex-button-neutral-background-pressed\);[\s\S]*color: var\(--wex-button-neutral-foreground-pressed\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__tab--small-dropdown:not\(:disabled\):active\s*\{[\s\S]*background: var\(--wex-button-neutral-background-pressed\);[\s\S]*color: var\(--wex-button-neutral-foreground-pressed\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__options\s*\{[\s\S]*inset-inline-end: calc\(100% \+ var\(--wex-space-4\)\);[\s\S]*white-space: nowrap;/);
  assert.doesNotMatch(adminStationNotificationsCss, /__(?:item-menu-)?options\s*\{[^}]*inline-size/);
  assert.match(adminStationNotifications, /className = 'wex-dropdown-menu--small wex-admin-notifications__options'/);
  assert.match(adminStationNotifications, /className = 'wex-dropdown-menu--small wex-admin-notifications__item-menu-options'/);
  assert.doesNotMatch(adminStationNotificationsCss, /__(?:item-menu-)?options\s*\{[^}]*(?:padding|border-radius|background):/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__options\[hidden\]\s*\{\s*display: none;/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__option\s*\{[\s\S]*border-color: transparent;[\s\S]*color: var\(--wex-color-text-primary\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__option:hover\s*\{[\s\S]*background-color: var\(--wex-color-surface-selected\);/);
  assert.match(adminStationNotificationsCss, /\.wex-admin-notifications__footer\s*\{[\s\S]*justify-content: space-between;/);
  assert.doesNotMatch(adminStationNotificationsCss, /#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(adminStationNavActions, /HeaderPrimaryActionPresentationPropertiesSchema\.safeParse\(properties\)/);
  assert.match(adminStationNavActions, /wex-admin-shell__nav-primary-action-image/);
  assert.match(adminStationNavActions, /primary:\s*\[\s*\['circle', \{ cx: '12', cy: '8\.25', r: '3\.25' \}\],\s*\['path', \{ d: 'M5\.25 20\.25a6\.75 6\.75 0 0 1 13\.5 0' \}\]/);
  assert.match(adminStationRuntimeBehaviour, /createLogoRenderDescription/);
  assert.match(adminStationRuntimeBehaviour, /materializeRenderDescription/);
  assert.match(adminStationRuntimeBehaviour, /brand\.dataset\.headerCompartment = 'brand'/);
  assert.match(adminStationRuntimeBehaviour, /title\.textContent = 'VRAX Admin'/);
  assert.match(adminStationRuntimeBehaviour, /label: 'Logo'/);
  assert.doesNotMatch(adminStationRuntimeBehaviour, /typeSystem|componentManager|postMessage|viewport|catalogue/i);
  assert.doesNotMatch(adminStationRuntimeBehaviour, /route:|callback|identitySpace|WEXAMH|fetch\(/);
  assert.match(adminStationShell, /data-admin-station-layout/);
  assert.match(renderDescriptionMaterializer, /document\.createElement\(description\.tagName\)/);
  assert.match(renderDescriptionMaterializer, /document\.createTextNode\(description\.value\)/);
  assert.doesNotMatch(renderDescriptionMaterializer, /Logo|Header|CompuZign|fixture/i);
  assert.match(wexLayout, /\.wex-admin-shell \{/);
  assert.match(headerFoundation, /\.wex-admin-shell__header\s*\{/);
  assert.match(headerFoundation, /\.wex-admin-shell__brand\s*\{/);
  assert.match(headerFoundation, /\.wex-admin-shell__brand \.wex-logo\s*\{[\s\S]*inline-size: calc\(var\(--wex-admin-shell-sidebar-collapsed\) - var\(--wex-space-16\) - var\(--wex-space-16\)\);/);
  assert.match(headerFoundation, /\.wex-admin-shell__nav-primary-action\s*\{\s*flex: 0 0 auto;\s*\}/);
  assert.match(headerFoundation, /\.wex-admin-shell__nav-primary-action-image\s*\{\s*object-fit: contain;/);
  assert.doesNotMatch(headerFoundation, /wex-admin-header/);
  assert.match(wexLayout, /block-size: 100dvh;/);
  assert.match(wexLayout, /grid-template-rows: auto minmax\(0, 1fr\) auto;/);
  const adminShellRule = wexLayout.match(/\.wex-admin-shell\s*\{([\s\S]*?)\n\}/);
  assert.ok(adminShellRule, 'missing Admin Shell base rule');
  assert.doesNotMatch(adminShellRule[1], /\bgap\s*:/);
  assert.match(wexLayout, /var\(--wex-space-16\)/);
  assert.match(wexLayout, /var\(--wex-color-layer-0[12]\)/);
  assert.match(wexLayout, /var\(--wex-radius-default\)/);
  assert.doesNotMatch(wexLayout.match(/@media \(max-width: 1024px\)\s*\{[\s\S]*?\n\}/)?.[0] ?? '', /wex-admin-shell/);
  assert.doesNotMatch(wexLayout.slice(wexLayout.indexOf('.wex-admin-shell')), /(?:#[0-9a-f]{3,8}|rgb\(|hsl\()/i);
});

test('moves verified layout presentation values to Layout and presents Typography-aligned Global Tokens', () => {
  const layout = pageByPath['layout/index.html'];
  const tokens = pageByPath['global-tokens/index.html'];
  ['--wex-space-8', '--wex-layout-columns', '--wex-radius-default', '--wex-border-width-default', '--wex-focus-width'].forEach((token) => assert.match(layout, new RegExp(`data-wex-value="${token}"`)));
  assert.match(layout, /Spacing and gaps|Layout and grid|Geometry and radius|Borders|Interaction presentation/);
  assert.doesNotMatch(layout, /#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
  assert.match(pageByPath['index.html'], /href="\.\/global-tokens\/"><span[^>]*>Global Tokens<\/span>/);
  assert.match(tokens, /<a aria-current="page" href="\.\/">Global Tokens<\/a>/);
  assert.match(tokens, /<h1 id="global-tokens-title"[^>]*>Global Tokens<\/h1>/);
  const roleSpecs = [
    { role: 'heading', attributes: ['Heading Default', 'Colour / Light', 'Colour / Accent', 'Weight / Bold', 'Weight / Thin', 'Style / Italic', 'Size / Large', 'Size / Small'], classes: ['wex-type-heading-default-regular', 'wex-type-heading-default-semibold', 'wex-type-heading-default-light', 'wex-type-heading-default-regular-italic', 'wex-type-heading-large-regular', 'wex-type-heading-small-regular'] },
    { role: 'title', attributes: ['Title Default', 'Colour / Light', 'Colour / Accent', 'Weight / Bold', 'Weight / Thin', 'Style / Italic', 'Size / Large', 'Size / Small'], classes: ['wex-type-title-default-regular', 'wex-type-title-default-semibold', 'wex-type-title-default-light', 'wex-type-title-default-regular-italic', 'wex-type-title-large-regular', 'wex-type-title-small-regular'] },
    { role: 'navigation', attributes: ['Navigation Default', 'Colour / Light', 'Colour / Accent', 'Style / Italic', 'Size / Large', 'Size / Small'], classes: ['wex-type-navigation-default-semibold', 'wex-type-navigation-default-semibold-italic', 'wex-type-navigation-large-semibold', 'wex-type-navigation-small-semibold'] },
    { role: 'body', attributes: ['Body Default', 'Colour / Light', 'Colour / Accent', 'Weight / Thin', 'Style / Italic', 'Size / Large', 'Size / Small'], classes: ['wex-type-body-default-regular', 'wex-type-body-default-light', 'wex-type-body-default-regular-italic', 'wex-type-body-large-regular', 'wex-type-body-small-regular'] },
  ];
  const roleOffsets = roleSpecs.map(({ role }) => tokens.indexOf(`data-global-token-role="${role}"`));
  roleOffsets.forEach((offset, index) => assert.ok(offset > (roleOffsets[index - 1] ?? -1), `${roleSpecs[index].role} follows the previous role`));
  roleSpecs.forEach((spec, index) => {
    const roleSource = tokens.slice(roleOffsets[index], roleOffsets[index + 1]);
    let previousAttribute = -1;
    spec.attributes.forEach((attribute) => {
      const attributeIndex = roleSource.indexOf(`>${attribute}</h3>`);
      assert.ok(attributeIndex > previousAttribute, `${spec.role} keeps ${attribute} in role-valid order`);
      previousAttribute = attributeIndex;
    });
    assert.match(roleSource, new RegExp(`${spec.attributes[0]}[\\s\\S]*Base Design Token`));
    spec.classes.forEach((className) => assert.match(roleSource, new RegExp(className)));
    assert.match(roleSource, /global-tokens__card--light-demo[\s\S]*global-tokens__specimen--light/);
    assert.match(roleSource, /global-tokens__specimen--accent/);
  });
  assert.doesNotMatch(tokens.slice(roleOffsets[2], roleOffsets[3]), /Weight \/ (?:Bold|Thin)|wex-type-navigation-default-(?:light|regular)/);
  assert.doesNotMatch(tokens.slice(roleOffsets[3]), /Weight \/ Bold|wex-type-body-default-semibold/);
  assert.match(tokens, /Use registered WEX foundations as the base for typography and component token families/);
  assert.match(tokens, /global-tokens__card--light-demo[\s\S]*global-tokens__specimen--light/);
  assert.match(css, /global-tokens__card--light-demo[^\n]*var\(--wex-color-white\)/);
  assert.match(css, /global-tokens__card--light-demo[^\n]*border-color: var\(--wex-color-border-subtle\)/);
  assert.match(css, /global-tokens__specimen--light \{ color: var\(--wex-color-white\); \}/);
  assert.doesNotMatch(tokens, /Typography \+ Global Tokens|Canonical vocabulary|Registered attributes|Each attribute changes one concern/);
  assert.doesNotMatch(tokens, /Page Heading|Heading DNA|#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
});

test('uses the canonical WEX bundle and has no retained temporary state presentation', () => {
  assert.match(css, /packages\/wex\/src\/index\.css/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
});

test('keeps the catalogue package and shared Button and Logo presentations platform-neutral', () => {
  assert.deepEqual(elementDirectories.sort(), ['color', 'grid-theory', 'icons', 'motion', 'pictograms', 'spacing', 'themes', 'typography']);
  assert.match(buttonPresentation, /createButtonPresentation/);
  assert.doesNotMatch(buttonPresentation, /document\.|aria-pressed|#[0-9a-f]{3,8}/i);
  assert.match(logoPresentation, /createLogoRenderDescription/);
  assert.match(logoPresentation, /wex-logo__label/);
  assert.doesNotMatch(logoPresentation, /document\.|callback|route|#[0-9a-f]{3,8}/i);
});
