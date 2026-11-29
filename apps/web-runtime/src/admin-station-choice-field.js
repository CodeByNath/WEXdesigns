import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * Chooser field: an outlined field whose value is chosen in the existing Dropdown Menu Default (Currency,
 * Price row Type). The value is a button laid out like the outlined value. The chosen code is kept on the
 * field (`data-choice`). Built only from existing tokens; not a registered Global Component.
 * @param {Document} document
 * @param {{ name: string, label: string, choices: ReadonlyArray<readonly [string, string]>, onChoose: (code: string, trigger: HTMLButtonElement) => void }} options
 */
export function createChoiceField(document, { name, label, choices, onChoose }) {
  const box = document.createElement('div');
  box.className = 'wex-admin-outlined-field wex-admin-choice-field';
  box.dataset.fieldName = name;
  box.dataset.fieldLabel = label;
  const text = document.createElement('label');
  text.className = 'wex-admin-outlined-field__label wex-type-body-small-regular';
  text.htmlFor = `wex-admin-field-${name}`;
  text.textContent = label;
  const control = document.createElement('div');
  control.className = 'wex-admin-choice-field__control wex-type-navigation-small-semibold';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = `wex-admin-field-${name}`;
  trigger.className = 'wex-admin-choice-field__trigger';
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  const chosen = document.createElement('span');
  trigger.append(chosen, createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-choice-field__menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', label);
  menu.hidden = true;
  const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
  for (const [code, itemText] of choices) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--default';
    item.setAttribute('role', 'menuitemradio');
    item.dataset.choice = code;
    item.textContent = itemText;
    item.addEventListener('click', () => { close(); onChoose(code, trigger); });
    menu.append(item);
  }
  trigger.addEventListener('click', () => {
    if (menu.hidden) { menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); /** @type {HTMLElement | null} */ (menu.querySelector('[aria-pressed="true"]'))?.focus(); } else close();
  });
  box.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(); trigger.focus(); } });
  box.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node) || !box.contains(event.relatedTarget)) close(); });
  /** Shows a value: its text on the field and its menu item pressed. @param {string} code @param {string} shown */
  const show = (code, shown) => {
    box.dataset.choice = code;
    chosen.textContent = shown;
    for (const item of menu.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item.dataset.choice === code));
  };
  control.append(trigger, menu);
  box.append(text, control);
  return { box, control, menu, show };
}
