import { createLogoRenderDescription } from '@weerax/ui';

import { setBusinessLogo } from './business-logo.js';
import { mountAdminBodyShell } from './admin-station-body.js';
import { mountAdminDrawerShell } from './admin-station-drawer.js';
import { setFormConfigurationAdapter } from './admin-station-form-configuration.js';
import { setFoundationProfileAdapter } from './admin-station-foundation-profile.js';
import { askAboutConnections } from './admin-station-studio-connections.js';
import { answerMediaPicks } from './admin-station-media-picker.js';
import { setMediaAdapter } from './admin-station-media-state.js';
import { setConnectionAdapter } from './admin-station-studio-connections-state.js';
import { setWebsiteSettingsAdapter, websiteSettingsFor } from './admin-station-website-settings-state.js';
import { setTemplateAdapter } from './admin-station-template-configuration.js';
import { mountHeaderResultsShell } from './admin-station-header-results.js';
import { mountHeaderLocation } from './admin-station-location.js';
import { mountHeaderNavActions } from './admin-station-nav-actions.js';
import { mountSidebarNavigation } from './admin-station-navigation.js';
import { initSidebar } from './admin-station-sidebar.js';
import { materializeRenderDescription } from './render-description.js';

/** @type {import('@weerax/schemas').LogoDefinitionInput} */
const logoFixture = { label: 'Logo' };

/**
 * Applies the existing WEX Admin Station behaviour to one already-mounted
 * shell. It owns presentation mechanics only; it has no host, identity, or
 * persistence behaviour. A host may supply Form configuration, Foundation profile and template
 * storage adapters; WEX only calls them.
 * @param {HTMLElement} shell
 * @param {{
 *   logoProperties?: import('@weerax/schemas').LogoPresentationPropertiesInput,
 *   businessLogoProperties?: import('@weerax/schemas').LogoPresentationProperties,
 *   primaryActionProperties?: import('@weerax/schemas').HeaderPrimaryActionPresentationPropertiesInput,
 *   formConfigurationAdapter?: unknown,
 *   foundationProfileAdapter?: unknown,
 *   templateAdapter?: unknown,
 *   connectionAdapter?: unknown,
 *   websiteSettingsAdapter?: unknown,
 *   mediaAdapter?: unknown,
 *   servicesSnapshot?: import('./admin-station-services.js').ServiceStationSnapshot,
 * }} [options]
 */
export function initialiseAdminStation(shell, options = {}) {
  setFormConfigurationAdapter(shell, options.formConfigurationAdapter);
  setFoundationProfileAdapter(shell, options.foundationProfileAdapter);
  setTemplateAdapter(shell, options.templateAdapter);
  setConnectionAdapter(shell, options.connectionAdapter);
  setWebsiteSettingsAdapter(shell, options.websiteSettingsAdapter);
  setMediaAdapter(shell, options.mediaAdapter);
  answerMediaPicks(shell);
  setBusinessLogo(options.businessLogoProperties);
  const documentRoot = shell.ownerDocument.documentElement;
  const view = shell.ownerDocument.defaultView;
  mountAdminBodyShell(shell);
  mountAdminDrawerShell(shell);
  mountHeaderResultsShell(shell);
  mountHeaderNavActions(shell, { primaryActionProperties: options.primaryActionProperties });
  const themeToggle = shell.querySelector('[data-theme-toggle]');

  /** @param {'dark' | 'light'} theme */
  function applyTheme(theme) {
    const dark = theme === 'dark';
    documentRoot.dataset.wexTheme = theme;
    if (themeToggle instanceof HTMLButtonElement) {
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
    }
    view?.localStorage.setItem('wex-theme', theme);
  }

  if (view) {
    const requestedTheme = new URL(view.location.href).searchParams.get('theme');
    const savedTheme = view.localStorage.getItem('wex-theme');
    const prefersDark = view.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(requestedTheme === 'dark' || requestedTheme === 'light'
      ? requestedTheme
      : savedTheme
        ? (savedTheme === 'dark' ? 'dark' : 'light')
        : (prefersDark ? 'dark' : 'light'));
  }

  if (themeToggle instanceof HTMLButtonElement) {
    themeToggle.addEventListener('click', () => {
      applyTheme(documentRoot.dataset.wexTheme === 'dark' ? 'light' : 'dark');
    });
  }

  const header = shell.querySelector('[data-admin-station-region="header"]');
  if (header instanceof HTMLElement) {
    const brand = shell.ownerDocument.createElement('div');
    brand.className = 'wex-admin-shell__brand';
    brand.dataset.headerCompartment = 'brand';
    brand.append(materializeRenderDescription(createLogoRenderDescription(logoFixture, options.logoProperties)));
    const title = shell.ownerDocument.createElement('span');
    title.className = 'wex-admin-shell__brand-title wex-type-navigation-default-semibold';
    title.textContent = 'VRAX Admin';
    brand.append(title);
    header.prepend(brand);
  }

  mountSidebarNavigation(shell, options.servicesSnapshot);
  mountHeaderLocation(shell);
  initSidebar(shell);
  void askAboutConnections(shell);
  // The account menu follows them.
  void websiteSettingsFor(shell)?.load();
}
