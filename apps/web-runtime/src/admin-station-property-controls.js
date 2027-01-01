import { parsePropertySize, WEX_PROPERTY_SIZE_MAX } from '@weerax/schemas';
import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * The shared property controls (ADR 0046): one control for each kind the WEX Element registration names, whatever is
 * edited. They show a value and tell which choice was made; what is kept, and where, is for the surface that uses them. Few
 * short choices are buttons on the Editor track, as the Editor's own controllers; more are a small dropdown, the Search Input
 * Small's field with the Dropdown Menu Small; a switch is the Editor's own On / Off switch, whose look is
 * `admin-station-field-status.css`, with its choices as the words; a size is a slider with the
 * Search Input Small's field to type in; a preview is the chosen icon, large, with the dropdown's menu.
 * @typedef {import('@weerax/schemas').WexPropertyChoice} Choice
 * @typedef {import('@weerax/schemas').WexPropertyRegistration} Property
 * @typedef {import('@weerax/schemas').WexPropertyUnit} Unit
 * @typedef {import('./admin-station-system-icons.js').SystemIconName} SystemIconName
 */
/** Nothing chosen. */
const DEFAULT = Object.freeze({ code: 'default', name: 'Default' });

/**
 * The control of `property`. `value` is the chosen code, null for none; `onChoose` gets the new one, null for none.
 * `label` names it for screen readers. `follows` is what a value that is not its own is said to be, as `, as on Desktop`.
 * @param {Document} document @param {Pick<Property, 'control' | 'choices' | 'base'>} property
 * @param {{ label: string, value: string | null, follows?: string, onChoose: (code: string | null) => void }} state
 * @returns {HTMLElement}
 */
export function createPropertyControl(document, { control, choices, base }, { label, value, follows = '', onChoose }) {
  if (control === 'switch') return createSwitch(document, label, choices, value, onChoose, base);
  const all = [DEFAULT, ...choices];
  const chosen = value ?? DEFAULT.code;
  /** @param {string} code */
  const choose = (code) => onChoose(code === DEFAULT.code ? null : code);
  if (control === 'preview') return createSmallSelect(document, label, all, chosen, choose, follows, choices.find(({ code }) => code === (value ?? base)));
  return control === 'buttons'
    ? createChoiceButtons(document, label + follows, all, chosen, choose)
    : createSmallSelect(document, label, all, chosen, choose, follows);
}

/** Two choices: the first is on, and is what it has with nothing chosen, unless `base` is the other. @param {Document} document @param {string} label
 * @param {ReadonlyArray<Choice>} choices @param {string | null} value @param {(code: string | null) => void} onChoose
 * @param {string} [base] */
function createSwitch(document, label, [on, off], value, onChoose, base = on?.code) {
  const isOn = (value ?? base) === on?.code;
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
  button.addEventListener('click', () => {
    const next = (isOn ? off : on)?.code ?? null;
    onChoose(next === base ? null : next);
  });
  return button;
}

/** The units, as they are written on screen. @type {Readonly<Record<Unit, string>>} */
const UNIT_NAMES = Object.freeze({ px: 'px', pct: '%', deg: 'deg' });

/** Each unit's name for screen readers. @type {Readonly<Record<Unit, string>>} */
const UNIT_WORDS = Object.freeze({ px: 'pixels', pct: 'percent', deg: 'degrees' });

/** Where the slider ends: WEX's widest page width, the whole room or a full turn. A larger number of pixels can be typed. */
const SLIDER_END = Object.freeze({ px: 1440, pct: 100, deg: 360 });

/**
 * A size, a whole number the user slides or types (Owner-directed, 26 December 2026): `units` stands beside its name, a small
 * dropdown where there is more than one, and `line` below them is the slider with the number's field. Empty, or the slider at its start, is
 * nothing chosen: it then shows in grey `otherwise`, the size it follows, or Auto, and for a turn 0. `slideTo` ends the
 * slider's pixels sooner. It is never drawn again while it is in use.
 * @param {Document} document @param {ReadonlyArray<Unit>} units
 * @param {{ label: string, value: string | null, otherwise: string | null, slideTo?: number | undefined, onType: (code: string | null) => void, onTyped: () => void }} state
 * @returns {{ units: HTMLElement, line: HTMLElement }}
 */
export function createSizeField(document, units, { label, value, otherwise, slideTo, onType, onTyped }) {
  const own = parsePropertySize(value);
  const followed = parsePropertySize(otherwise);
  let unit = own?.unit ?? followed?.unit ?? units[0] ?? 'px';
  const line = document.createElement('div');
  line.className = 'wex-admin-property-size';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'wex-admin-property-size__slider';
  slider.min = '0';
  slider.step = '1';
  const field = document.createElement('div');
  field.className = 'wex-search-input wex-search-input--small';
  const input = document.createElement('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.value = own ? String(own.amount) : '';
  field.append(input);
  line.append(slider, field);
  /** Its names, its grey value and where the slider stands, for the number and the unit it has now. */
  const refresh = () => {
    const inUnit = `in ${UNIT_WORDS[unit]}`;
    input.setAttribute('aria-label', `${label}, ${inUnit}`);
    input.placeholder = followed ? `${followed.amount}${followed.unit === unit ? '' : UNIT_NAMES[followed.unit]}` : unit === 'deg' ? '0' : 'Auto';
    slider.setAttribute('aria-label', `${label} slider, ${inUnit}`);
    slider.setAttribute('aria-valuetext', input.value ? `${input.value}${UNIT_NAMES[unit]}` : `${input.placeholder}, not set here`);
    slider.max = String(unit === 'px' ? slideTo ?? SLIDER_END.px : SLIDER_END[unit]);
    slider.value = input.value || (followed?.unit === unit ? String(followed.amount) : '0');
    line.toggleAttribute('data-size-unset', !input.value);
  };
  /** @param {string} typed */
  const set = (typed) => {
    const amount = Math.min(Number(typed.replace(/\D/g, '').slice(0, 4)), WEX_PROPERTY_SIZE_MAX[unit]);
    input.value = amount ? String(amount) : '';
    onType(amount ? `${amount}${unit}` : null);
  };
  input.addEventListener('input', () => { set(input.value); refresh(); });
  input.addEventListener('blur', onTyped);
  // Under the pointer the slider stays where it is; let go at its start, it goes to what it follows.
  slider.addEventListener('input', () => { set(slider.value); line.toggleAttribute('data-size-unset', !input.value); });
  slider.addEventListener('change', () => { onTyped(); refresh(); });
  slider.addEventListener('blur', onTyped);
  const drawUnit = () => {
    refresh();
    if (units.length < 2) {
      const word = document.createElement('span');
      word.className = 'wex-admin-property-unit wex-type-body-small-regular';
      word.setAttribute('aria-hidden', 'true');
      word.textContent = UNIT_NAMES[unit];
      return word;
    }
    const select = createSmallSelect(document, `${label} unit`, units.map((code) => ({ code, name: UNIT_NAMES[code] })), unit, (code) => {
      if (code !== unit) {
        onTyped();
        unit = /** @type {Unit} */ (code);
        if (input.value) set(input.value);
        onTyped();
      }
      const next = drawUnit();
      select.replaceWith(next);
      next.querySelector('button')?.focus();
    }, '');
    select.classList.add('wex-admin-property-unit');
    return select;
  };
  return { units: drawUnit(), line };
}

/**
 * Words the user types (Owner-directed, 26 December 2026): the name above the Search Input Small's field, or with `lines` a box of
 * that many lines, which can be pulled taller. Without `named` the name is for screen readers alone.
 * @param {Document} document
 * @param {{ label: string, named?: boolean, value: string, placeholder?: string, maxLength: number, lines?: number,
 *   onType: (value: string) => void, onTyped: () => void }} state
 */
export function createTextBox(document, { label, named = true, value, placeholder = '', maxLength, lines = 1, onType, onTyped }) {
  const box = document.createElement('div');
  box.className = 'wex-admin-property-text';
  const field = document.createElement('div');
  field.className = 'wex-search-input wex-search-input--small';
  const input = document.createElement(lines > 1 ? 'textarea' : 'input');
  if (input instanceof HTMLTextAreaElement) {
    field.classList.add('wex-admin-property-text__lines');
    input.rows = lines;
  } else {
    input.type = 'text';
    input.autocomplete = 'off';
  }
  input.value = value;
  input.placeholder = placeholder;
  input.maxLength = maxLength;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => onType(input.value));
  input.addEventListener('blur', onTyped);
  field.append(input);
  if (named) {
    const name = document.createElement('span');
    name.className = 'wex-admin-property-text__name wex-type-body-small-regular';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = label;
    box.append(name);
  }
  box.append(field);
  return box;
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
 * Default checked. With `preview`, a choice with an icon, that icon shown large is the button.
 * @param {Document} document @param {string} label @param {ReadonlyArray<Choice & { group?: string }>} choices those of one `group` stand under its name
 * @param {string} chosen @param {(code: string) => void} onChoose @param {string} [follows]
 * @param {Choice} [preview] */
export function createSmallSelect(document, label, choices, chosen, onChoose, follows = '', preview = undefined) {
  const box = document.createElement('div');
  box.className = preview ? 'wex-admin-property-preview' : 'wex-search-input wex-search-input--small wex-admin-property-select';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = preview ? 'wex-admin-property-preview__trigger' : 'wex-admin-property-select__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  const value = document.createElement('span');
  const current = choices.find(({ code }) => code === chosen);
  value.textContent = current?.name ?? '';
  trigger.setAttribute('aria-label', `${label}: ${value.textContent}${follows}`);
  if (preview) trigger.append(createSystemIcon(document, /** @type {SystemIconName} */ (preview.icon)));
  else trigger.append(...(current?.icon ? [createSystemIcon(document, /** @type {SystemIconName} */ (current.icon))] : []), value, createSystemIcon(document, 'chevron-down'));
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
  /** @type {string | undefined} */
  let group;
  for (const choice of choices) {
    const { code, name, icon } = choice;
    if (choice.group && choice.group !== group) {
      const title = document.createElement('p');
      title.className = 'wex-admin-property-select__group wex-type-body-small-regular';
      title.textContent = choice.group;
      menu.append(title);
    }
    group = choice.group;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--small';
    item.setAttribute('role', 'menuitemradio');
    item.dataset.choice = code;
    if (choice.group) item.dataset.grouped = '';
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
