import { createChoiceButtons } from './admin-station-property-controls.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { TEMPLATE_DEVICES } from './admin-station-template-devices.js';

/**
 * The rows and sections the shared property controls stand in (ADR 0046), the same in the template Editor and in the Foundation's
 * settings; `admin-station-template-properties.css` is their look.
 * @typedef {import('./admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 * @typedef {{ current: () => TemplateDevice, choose: (device: TemplateDevice) => void }} Devices
 */

/** @param {Document} document @param {import('./admin-station-element-registration.js').Property} property @param {string} name */
export function namedRow(document, property, name) {
  const row = document.createElement('div');
  row.className = 'wex-admin-template-property';
  row.dataset.templateProperty = property.id;
  const text = document.createElement('span');
  text.className = 'wex-type-body-small-regular';
  text.textContent = name;
  row.append(text);
  return { row, text };
}

/** The devices in a section's title, one switch with the top bar's (Owner-directed): the Editor track's icon buttons.
 * @param {Document} document @param {string} title @param {Devices} devices */
export function sectionDevices(document, title, devices) {
  const choices = TEMPLATE_DEVICES.map(([code, icon, name]) => ({ code, icon, name }));
  const track = createChoiceButtons(document, `${title} on device`, choices, devices.current(),
    (device) => devices.choose(/** @type {TemplateDevice} */ (device)));
  track.dataset.templateSectionDevices = title;
  return track;
}

/** The sections left closed; they stay so when the Editor is drawn again. All start open. @type {Set<string>} */
const closed = new Set();

/** A section opened and closed by its header, the Editor's accordion (Owner-directed). `end` stands at the end of its title;
 * `key` is what it is remembered closed by.
 * @param {Document} document @param {string} title @param {HTMLElement[]} rows @param {HTMLElement} [end] @param {string} [key] */
export function createSection(document, title, rows, end, key = title) {
  const section = document.createElement('div');
  section.className = 'wex-admin-accordion wex-admin-template-section';
  const header = document.createElement('button');
  header.type = 'button';
  header.className = 'wex-admin-accordion__header wex-type-navigation-small-semibold';
  const head = document.createElement('div');
  head.className = 'wex-admin-template-section__head';
  head.append(header, ...(end ? [end] : []));
  const name = document.createElement('span');
  name.textContent = title;
  const panel = document.createElement('div');
  panel.className = 'wex-admin-accordion__panel wex-admin-template-properties';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', title);
  panel.append(...rows);
  const draw = () => {
    const open = !closed.has(key);
    panel.hidden = !open;
    header.setAttribute('aria-expanded', String(open));
    header.replaceChildren(createSystemIcon(document, open ? 'chevron-down' : 'chevron-right'), name);
  };
  header.addEventListener('click', () => {
    if (!closed.delete(key)) closed.add(key);
    draw();
  });
  // The room around the header opens and closes it too, as in the accordion's other use.
  section.addEventListener('click', (event) => { if (event.target === section || event.target === head) header.click(); });
  draw();
  section.append(head, panel);
  return section;
}
