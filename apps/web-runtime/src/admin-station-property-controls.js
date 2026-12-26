import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * The shared property controls (ADR 0046): one control for each kind the WEX Element registration names, whatever is
 * edited. They show a value and tell which choice was made; what is kept, and where, is for the surface that uses them. Few
 * short choices are buttons on the Editor track, as the Editor's own controllers; more are a small dropdown, the Search Input
 * Small's field with the Dropdown Menu Small; a switch is the Editor's own On / Off switch, whose look is
 * `admin-station-field-status.css`, with its choices as the words.
 * @typedef {import('@weerax/schemas').WexPropertyChoice} Choice
 * @typedef {import('@weerax/schemas').WexPropertyRegistration} Property
 * @typedef {import('./admin-station-system-icons.js').SystemIconName} SystemIconName
 */
/** Nothing chosen. */
const DEFAULT = Object.freeze({ code: 'default', name: 'Default' });

/**
 * The control of `property`. `value` is the chosen code, null for none; `onChoose` gets the new one, null for none.
 * `label` names it for screen readers. `follows` is what a value that is not its own is said to be, as `, as on Desktop`.
 * @param {Document} document @param {Property} property
 * @param {{ label: string, value: string | null, follows?: string, onChoose: (code: string | null) => void }} state
 * @returns {HTMLElement}
 */
export function createPropertyControl(document, { control, choices }, { label, value, follows = '', onChoose }) {
  if (control === 'switch') return createSwitch(document, label, choices, value, onChoose);
  const all = [DEFAULT, ...choices];
  const chosen = value ?? DEFAULT.code;
  /** @param {string} code */
  const choose = (code) => onChoose(code === DEFAULT.code ? null : code);
  return control === 'buttons'
    ? createChoiceButtons(document, label + follows, all, chosen, choose)
    : smallSelect(document, label, all, chosen, choose, follows);
}

/** Two choices: the first is on, and is what it has with nothing chosen. @param {Document} document @param {string} label
 * @param {ReadonlyArray<Choice>} choices @param {string | null} value @param {(code: string | null) => void} onChoose */
function createSwitch(document, label, [on, off], value, onChoose) {
  const isOn = value === null || value === on?.code;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wex-admin-field-status';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-checked', String(isOn));
  const word = document.createElement('span');
  word.className = 'wex-admin-field-status__word';
  word.setAttribute('aria-hidden', 'true');
  word.textContent = (isOn ? on : off)?.name ?? '';
  const knob = document.createElement('span');
  knob.className = 'wex-admin-field-status__knob';
  knob.setAttribute('aria-hidden', 'true');
  button.append(word, knob);
  button.addEventListener('click', () => onChoose(isOn ? off?.code ?? null : null));
  return button;
}

/** The choices as buttons, all in view. @param {Document} document @param {string} label @param {ReadonlyArray<Choice>} choices
 * @param {string} chosen @param {(code: string) => void} onChoose */
export function createChoiceButtons(document, label, choices, chosen, onChoose) {
  const track = document.createElement('div');
  track.className = 'wex-admin-editor-control';
  track.setAttribute('role', 'group');
  track.setAttribute('aria-label', label);
  for (const { code, name, icon } of choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-admin-editor-control__item';
    button.dataset.choice = code;
    button.setAttribute('aria-pressed', String(code === chosen));
    if (icon) {
      button.classList.add('wex-admin-editor-control__item--icon');
      button.setAttribute('aria-label', name);
      button.title = name;
      button.append(createSystemIcon(document, /** @type {SystemIconName} */ (icon)));
    } else button.textContent = name;
    button.addEventListener('click', () => onChoose(code));
    track.append(button);
  }
  return track;
}

/** The choices in a small dropdown. `follows` is what a value that follows a wider device is said to be: its menu then has
 * Default checked. @param {Document} document @param {string} label @param {ReadonlyArray<Choice>} choices
 * @param {string} chosen @param {(code: string) => void} onChoose @param {string} follows */
function smallSelect(document, label, choices, chosen, onChoose, follows) {
  const box = document.createElement('div');
  box.className = 'wex-search-input wex-search-input--small wex-admin-property-select';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wex-admin-property-select__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  const value = document.createElement('span');
  const current = choices.find(({ code }) => code === chosen);
  value.textContent = current?.name ?? '';
  trigger.setAttribute('aria-label', `${label}: ${value.textContent}${follows}`);
  trigger.append(...(current?.icon ? [createSystemIcon(document, /** @type {SystemIconName} */ (current.icon))] : []), value, createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--small wex-admin-property-select__menu';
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
  for (const { code, name, icon } of choices) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--small';
    item.setAttribute('role', 'menuitemradio');
    item.dataset.choice = code;
    item.append(...(icon ? [createSystemIcon(document, /** @type {SystemIconName} */ (icon))] : []), name);
    const checked = String(code === (follows ? DEFAULT.code : chosen));
    item.setAttribute('aria-pressed', checked);
    item.setAttribute('aria-checked', checked);
    item.addEventListener('click', () => onChoose(code));
    menu.append(item);
  }
  box.append(trigger, menu);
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
