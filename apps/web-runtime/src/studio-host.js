import './admin-station.css';
import websiteStyles from './website/wex-website.generated.css?inline';

import { mountAdminStation } from './admin-station-shell.js';
import { isConnectionAdapter } from './admin-station-studio-connections-state.js';
import { setTemplatePageStyles } from './admin-station-template-page.js';
import { resolveHeaderPrimaryActionProperties } from './header-primary-action-property-binding.js';
import { resolveLogoImagePropertyBinding } from './logo-property-binding.js';
import { servicesFromHost } from './studio-host-services.js';

// Preview shows a Header that moves on scroll as the website does (ADR 0057).
setTemplatePageStyles(websiteStyles);

const MOUNT_SELECTOR = '#qsd-studio-host';
const HOST_OPTIONS_KEY = 'wexStudioHostOptions';

function readStudioHostOptions() {
  const options = Reflect.get(globalThis, HOST_OPTIONS_KEY);
  return typeof options === 'object' && options !== null && !Array.isArray(options)
    ? options
    : {};
}

/**
 * Mounts the WEX-owned Dashboard only when the host has supplied its approved
 * mount point. Its caller owns external record resolution and may supply the
 * approved Logo and Header primary-action presentation values, a Form
 * configuration storage adapter (load, save, publish), a business Foundation
 * profile adapter and a template adapter (the same three) that WEX only calls; this module has no QSD API,
 * storage, or identity integration.
 * @param {{
 *   logoImageBinding?: unknown,
 *   businessLogoBinding?: unknown,
 *   primaryActionIcon?: unknown,
 *   primaryActionImageBinding?: unknown,
 *   sourceValues?: unknown,
 *   formConfigurationAdapter?: unknown,
 *   foundationProfileAdapter?: unknown,
 *   templateAdapter?: unknown,
 *   connectionAdapter?: unknown,
 *   websiteSettingsAdapter?: unknown,
 *   mediaAdapter?: unknown,
 *   servicesSnapshot?: import('./admin-station-services.js').ServiceStationSnapshot,
 * }} [options]
 */
export function mountStudioHost(options = {}) {
  const mount = document.querySelector(MOUNT_SELECTOR);
  if (!(mount instanceof HTMLElement)) {
    document.documentElement.dataset.wexStudioHost = 'mount-unavailable';
    return { state: 'mount-unavailable' };
  }

  try {
    const logoProperties = resolveLogoImagePropertyBinding(
      options.logoImageBinding,
      options.sourceValues,
    );
    // The templates' logo is the same one until a host names another: the Studio's own may become WEX's (ADR 0060).
    const businessLogoProperties = resolveLogoImagePropertyBinding(
      options.businessLogoBinding ?? options.logoImageBinding,
      options.sourceValues,
    );
    const primaryActionProperties = resolveHeaderPrimaryActionProperties(
      options.primaryActionIcon,
      options.primaryActionImageBinding,
      options.sourceValues,
    );
    mountAdminStation(mount, { logoProperties, businessLogoProperties, primaryActionProperties, formConfigurationAdapter: options.formConfigurationAdapter, foundationProfileAdapter: options.foundationProfileAdapter, templateAdapter: options.templateAdapter, connectionAdapter: options.connectionAdapter, websiteSettingsAdapter: options.websiteSettingsAdapter, mediaAdapter: options.mediaAdapter, servicesSnapshot: servicesFromHost(() => options.servicesSnapshot) });
    // Tells a host with a screen of its own for them that the Studio now has one (ADR 0064).
    if (isConnectionAdapter(options.connectionAdapter)) mount.dataset.wexStudioConnections = 'ready';
    mount.dataset.wexStudioHost = 'mounted';
    return { state: 'mounted' };
  } catch {
    mount.replaceChildren();
    mount.dataset.wexStudioHost = 'mount-error';
    return { state: 'mount-error' };
  }
}

mountStudioHost(readStudioHostOptions());
