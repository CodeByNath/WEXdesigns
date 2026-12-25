import { breakPoints, colourPresets } from './admin-station-foundation.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { trackPropertyChange } from './admin-station-template-history.js';

/**
 * The Main wrapper's Content tab (Owner-directed, 25 December 2026): its properties in sections, a row for each with its name
 * at the start and a small control at the end. Few short choices are buttons on the Editor track, as the Editor's own
 * controllers; more are a small dropdown, the Search Input Small's field with the Dropdown Menu Small. The choices are the
 * Foundation's own values, never typed and never invented; Default is the wrapper as it is with nothing chosen. A choice is
 * kept on the element as `data-template-<property>`, and `admin-station-template-properties.css` draws it from its WEX token.
 * @typedef {ReadonlyArray<readonly [code: string, name: string]>} Choices
 * @typedef {{ property: string, name: string, label?: string, buttons?: boolean, choices: Choices }} Property
 *   `label` is the full name where the row's own name needs its section to be understood.
 */
const DEFAULT = 'default';
/** The WEX spacing tokens (`spacing.css`). @type {Choices} */
const spaces = ['2', '4', '8', '12', '16', '24', '32', '40', '48', '64'].map((size) => /** @type {const} */ ([size, size]));
/** The two layout widths (`layout.css`), named as in the Foundation's Break Points. @type {Choices} */
const widths = breakPoints.slice(0, 2).map(([, device, width]) => /** @type {const} */ ([String(parseInt(width, 10)), `${device} ${parseInt(width, 10)}`]));

/** @type {ReadonlyArray<readonly [title: string, properties: ReadonlyArray<Property>]>} */
export const TEMPLATE_SECTIONS = Object.freeze([
  ['Layout', [
    { property: 'width', name: 'Width', choices: [['full', 'Full width'], ...widths] },
    { property: 'padding', name: 'Padding', choices: spaces },
    { property: 'gap', name: 'Gap', choices: spaces },
  ]],
  ['Appearance', [
    { property: 'background', name: 'Background', choices: colourPresets },
    { property: 'radius', name: 'Radius', buttons: true, choices: [['small', '4'], ['default-8', '8'], ['large', '12']] },
    // The Foundation's middle shadow is called Default too, so it is told apart from ours.
    { property: 'shadow', name: 'Shadow', choices: [['light', 'Light'], ['medium', 'Medium'], ['dark', 'Dark']] },
  ]],
  ['Border', [
    { property: 'border', name: 'Width', label: 'Border width', buttons: true, choices: [['1', '1px']] },
    { property: 'border-color', name: 'Colour', label: 'Border colour', choices: [['subtle', 'Subtle'], ['primary', 'Primary'], ['strong', 'Strong'], ['interactive', 'Interactive']] },
  ]],
]);

/** The choices as buttons, all in view. @param {Document} document @param {string} label @param {Choices} choices
 * @param {string} chosen @param {(code: string) => void} onChoose */
function buttonTrack(document, label, choices, chosen, onChoose) {
  const track = document.createElement('div');
  track.className = 'wex-admin-editor-control';
  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', label);
  for (const [code, name] of choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-admin-editor-control__item';
    button.dataset.choice = code;
    button.setAttribute('aria-pressed', String(code === chosen));
    button.textContent = name;
    button.addEventListener('click', () => {
      onChoose(code);
      for (const other of track.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
    });
    track.append(button);
  }
  return track;
}

/** The choices in a small dropdown. @param {Document} document @param {string} label @param {Choices} choices
 * @param {string} chosen @param {(code: string) => void} onChoose */
function smallSelect(document, label, choices, chosen, onChoose) {
  const box = document.createElement('div');
  box.className = 'wex-search-input wex-search-input--small wex-admin-template-select';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wex-admin-template-select__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  const value = document.createElement('span');
  trigger.append(value, createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--small wex-admin-template-select__menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', label);
  /** @param {boolean} open */
  const setOpen = (open) => {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (!open) return;
    menu.scrollIntoView({ block: 'nearest' });
    /** @type {HTMLElement | null} */ (menu.querySelector('[aria-pressed="true"]'))?.focus();
  };
  /** @param {string} code */
  const show = (code) => {
    value.textContent = choices.find(([other]) => other === code)?.[1] ?? '';
    trigger.setAttribute('aria-label', `${label}: ${value.textContent}`);
    for (const item of menu.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item.dataset.choice === code));
      item.setAttribute('aria-checked', String(item.dataset.choice === code));
    }
  };
  for (const [code, name] of choices) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--small';
    item.setAttribute('role', 'menuitemradio');
    item.dataset.choice = code;
    item.textContent = name;
    item.addEventListener('click', () => { onChoose(code); show(code); setOpen(false); trigger.focus(); });
    menu.append(item);
  }
  box.append(trigger, menu);
  show(chosen);
  setOpen(false);
  trigger.addEventListener('click', () => setOpen(Boolean(menu.hidden)));
  box.addEventListener('keydown', (event) => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      // Only the dropdown closes, not the Editor or the Modal.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = [...menu.querySelectorAll('button')];
      const at = items.findIndex((item) => item === document.activeElement);
      items[at + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
    }
  });
  box.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !box.contains(event.relatedTarget)) setOpen(false);
  });
  return box;
}

/** @param {Document} document @param {Element} field @param {Property} property */
function propertyRow(document, field, { property, name, label = name, buttons, choices }) {
  const attribute = `data-template-${property}`;
  const row = document.createElement('div');
  row.className = 'wex-admin-template-property';
  row.dataset.templateProperty = property;
  const text = document.createElement('span');
  text.className = 'wex-type-body-small-regular';
  text.textContent = name;
  const control = (buttons ? buttonTrack : smallSelect)(document, label, [[DEFAULT, 'Default'], ...choices], field.getAttribute(attribute) ?? DEFAULT,
    (code) => trackPropertyChange(field, attribute, code === DEFAULT ? null : code));
  row.append(text, control);
  return row;
}

/** The sections left closed; they stay so when the Editor is drawn again. All start open. @type {Set<string>} */
const closed = new Set();

/** The sections, each opened and closed by its header, the Editor's accordion (Owner-directed).
 * @param {Document} document @param {Element} field */
export function createTemplateProperties(document, field) {
  return TEMPLATE_SECTIONS.map(([title, properties]) => {
    const section = document.createElement('div');
    section.className = 'wex-admin-accordion wex-admin-template-section';
    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'wex-admin-accordion__header wex-type-navigation-small-semibold';
    const name = document.createElement('span');
    name.textContent = title;
    const panel = document.createElement('div');
    panel.className = 'wex-admin-accordion__panel wex-admin-template-properties';
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', title);
    panel.append(...properties.map((property) => propertyRow(document, field, property)));
    const draw = () => {
      const open = !closed.has(title);
      panel.hidden = !open;
      header.setAttribute('aria-expanded', String(open));
      header.replaceChildren(createSystemIcon(document, open ? 'chevron-down' : 'chevron-right'), name);
    };
    header.addEventListener('click', () => {
      if (!closed.delete(title)) closed.add(title);
      draw();
    });
    // The room around the header opens and closes it too, as in the accordion's other use.
    section.addEventListener('click', (event) => { if (event.target === section) header.click(); });
    draw();
    section.append(header, panel);
    return section;
  });
}
