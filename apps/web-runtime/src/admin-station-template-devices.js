import { breakPoints } from './admin-station-foundation.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/** The devices a template is edited for, widest first; Desktop is where every editor opens. */
const TEMPLATE_DEVICES = /** @type {const} */ ([['desktop', 'computer-desktop', 'Desktop'], ['tablet', 'device-tablet', 'Tablet'], ['mobile', 'device-phone-mobile', 'Mobile']]);

/**
 * The template Editor's device switcher (Owner-directed, 23 December 2026), after Elementor's: separate round icon
 * buttons at the right corner of the heading row. On Desktop it is one circle; pressing it opens Tablet and Mobile
 * beside it, and pressing it while they are open, whichever is chosen, returns to Desktop alone. It holds the
 * chosen device in `data-template-device`; it is a view choice, never a step in the change history. `show` gets
 * the chosen device's width from the Foundation's Break Points, or null on Desktop, the Content Width.
 * @param {Document} document @param {(width: string | null) => void} show
 * @returns {{ element: HTMLElement, reset: () => void }}
 */
export function createTemplateDevices(document, show) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-devices';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Device');
  /** @param {string} device @param {boolean} open */
  const draw = (device, open) => {
    element.dataset.templateDevice = device;
    for (const button of element.querySelectorAll('button')) {
      const own = button.dataset.templateDeviceFor;
      button.setAttribute('aria-pressed', String(own === device));
      if (own === 'desktop') button.setAttribute('aria-expanded', String(open));
      else button.hidden = !open;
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
    button.addEventListener('click', () => {
      draw(device, device !== 'desktop' || button.getAttribute('aria-expanded') !== 'true');
    });
    element.append(button);
  }
  const reset = () => draw('desktop', false);
  reset();
  return { element, reset };
}
