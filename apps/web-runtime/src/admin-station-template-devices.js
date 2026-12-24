import { breakPoints } from './admin-station-foundation.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/** The devices a template is edited for, widest first; Desktop is where every editor opens. */
const TEMPLATE_DEVICES = /** @type {const} */ ([['desktop', 'computer-desktop', 'Desktop'], ['tablet', 'device-tablet', 'Tablet'], ['mobile', 'device-phone-mobile', 'Mobile']]);

/**
 * The template editor's device switcher (Owner-directed, 23 December 2026), after Elementor's: flat icon
 * buttons, all three shown in the middle of the top bar (24 December 2026). It holds the chosen device in
 * `data-template-device`; it is a view choice, never a step in the change history. `show` gets the chosen device's
 * width from the Foundation's Break Points, or null on Desktop, the Content Width.
 * @param {Document} document @param {(width: string | null) => void} show
 * @returns {{ element: HTMLElement, reset: () => void }}
 */
export function createTemplateDevices(document, show) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-devices';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Device');
  /** @param {string} device */
  const draw = (device) => {
    element.dataset.templateDevice = device;
    for (const button of element.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.templateDeviceFor === device));
    }
    show(device === 'desktop' ? null : breakPoints.find(([, name]) => name.toLowerCase() === device)?.[2] ?? null);
  };
  for (const [device, icon, label] of TEMPLATE_DEVICES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-admin-editor-control__item wex-admin-template-devices__item';
    button.dataset.templateDeviceFor = device;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.append(createSystemIcon(document, icon));
    button.addEventListener('click', () => draw(device));
    element.append(button);
  }
  const reset = () => draw('desktop');
  reset();
  return { element, reset };
}
