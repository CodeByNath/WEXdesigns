import { createChoiceField } from './admin-station-choice-field.js';
import { createOutlinedField } from './admin-station-outlined-field.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * Repeater field: one field (`data-field-name`) holding a list of items, each item a group of outlined fields
 * (Price options: Type, Custom label, Price and Note; Badges: one text field). The list has no box and its
 * label is a heading like the section's (Owner design); an item ends with a Remove button and the list ends with an Add button (existing Action Button Icon
 * Only Small, system x and plus icons). With an `itemTitle` each item is a card instead (Price options,
 * Owner design): the outlined label pill with the `itemTitle`, its fields, then the Remove icon button at the bottom. With `addText` the Add button shows the
 * plus icon and that text (existing Button Small Neutral). A part with `choices` is a chooser field; `requiredWhen` makes a part required only
 * while another part has that value. Add, Remove, choosing and typing are content changes (input events), never
 * Form configuration changes. A `keyed` repeater keeps each item's `key` with its values, so what belongs to an item
 * follows it when others are removed. Built only from existing tokens; not a registered Global Component.
 * @typedef {{ key: string, label: string, required?: boolean, choices?: ReadonlyArray<string>, requiredWhen?: { key: string, value: string } }} RepeaterPart
 * @typedef {Record<string, string>} RepeaterValue
 * @typedef {{ name: string, label: string, itemLabel: string, itemTitle?: string, addText?: string, keyed?: boolean, parts: RepeaterPart[], values: RepeaterValue[] }} RepeaterOptions
 */

/** @type {WeakMap<Element, { options: RepeaterOptions, build: (values: RepeaterValue[]) => void }>} */
const repeaters = new WeakMap();
let sequence = 0;

/** @param {Document} document @param {RepeaterOptions} options */
export function createFieldRepeater(document, options) {
  const box = document.createElement('div');
  box.className = 'wex-admin-field-repeater';
  box.dataset.fieldName = options.name;
  box.dataset.fieldLabel = options.label;
  box.setAttribute('role', 'group');
  const label = document.createElement('h4');
  label.className = 'wex-admin-field-repeater__title wex-type-navigation-small-semibold';
  label.textContent = options.label;
  label.id = `wex-admin-field-${options.name}-label`;
  box.setAttribute('aria-labelledby', label.id);
  const items = document.createElement('div');
  items.className = 'wex-admin-field-repeater__items';
  const add = options.addText
    ? textButton(document, 'plus', options.addText, `Add ${options.addText.toLowerCase()}`)
    : iconButton(document, 'plus', `Add ${options.itemLabel}`);
  add.dataset.repeaterAdd = '';
  add.addEventListener('click', () => {
    const item = createItem(document, options, Object.fromEntries(options.parts.map((part) => [part.key, part.choices?.[0] ?? ''])));
    items.append(item);
    /** @type {HTMLElement | null} */ (item.querySelector('.wex-admin-choice-field__trigger, textarea'))?.focus();
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  /** @param {RepeaterValue[]} values */
  const build = (values) => items.replaceChildren(...values.map((value) => createItem(document, options, value)));
  build(options.values);
  repeaters.set(box, { options, build });
  box.append(label, items, add);
  return box;
}

/** @param {Document} document @param {RepeaterOptions} options @param {RepeaterValue} value */
function createItem(document, options, value) {
  const id = ++sequence;
  const item = document.createElement('div');
  item.className = 'wex-admin-field-repeater__item';
  item.dataset.repeaterParts = String(options.parts.length);
  if (options.keyed) item.dataset.repeaterKey = value.key ?? `new-${id}`;
  for (const part of options.parts) {
    const name = `${options.name}-${id}-${part.key}`;
    const field = part.choices
      ? createRepeaterChoice(document, item, options, part, name, value[part.key] ?? '')
      : createOutlinedField(document, { name, label: part.label, value: value[part.key] ?? '', required: isRequired(part, value) });
    field.dataset.repeaterPart = part.key;
    item.append(field);
  }
  const remove = iconButton(document, 'x', `Remove ${options.itemTitle?.toLowerCase() ?? options.itemLabel}`);
  remove.addEventListener('click', () => {
    const box = item.closest('.wex-admin-field-repeater');
    item.remove();
    box?.dispatchEvent(new Event('input', { bubbles: true }));
  });
  if (options.itemTitle) {
    item.dataset.repeaterLayout = 'card';
    const foot = document.createElement('div');
    foot.className = 'wex-admin-field-repeater__foot';
    foot.append(remove);
    const title = document.createElement('span');
    title.className = 'wex-admin-outlined-field__label wex-type-body-small-regular';
    title.textContent = options.itemTitle;
    title.id = `wex-admin-field-${options.name}-${id}-title`;
    item.setAttribute('role', 'group');
    item.setAttribute('aria-labelledby', title.id);
    item.prepend(title);
    item.append(foot);
  } else item.append(remove);
  return item;
}

/** @param {RepeaterPart} part @param {RepeaterValue} value */
function isRequired(part, value) {
  return part.required === true || (!!part.requiredWhen && value[part.requiredWhen.key] === part.requiredWhen.value);
}

/** A chooser part: choosing updates which parts of the same item are required.
 * @param {Document} document @param {Element} item @param {RepeaterOptions} options @param {RepeaterPart} part @param {string} name @param {string} value */
function createRepeaterChoice(document, item, options, part, name, value) {
  const { box, show } = createChoiceField(document, {
    name,
    label: part.label,
    choices: (part.choices ?? []).map((choice) => /** @type {const} */ ([choice, choice])),
    onChoose: (code, trigger) => {
      show(code, code);
      for (const other of options.parts.filter((candidate) => candidate.requiredWhen?.key === part.key)) {
        const input = item.querySelector(`[data-repeater-part="${other.key}"] textarea`);
        if (input instanceof HTMLTextAreaElement) input.required = isRequired(other, { [part.key]: code });
      }
      trigger.focus();
      box.dispatchEvent(new Event('input', { bubbles: true }));
    },
  });
  show(value, value);
  return box;
}

/** The existing Button Small Neutral with a system icon before its text.
 * @param {Document} document @param {import('./admin-station-system-icons.js').SystemIconName} icon @param {string} text @param {string} label */
function textButton(document, icon, text, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wex-button wex-button--small wex-button--neutral wex-admin-field-repeater__action';
  button.setAttribute('aria-label', label);
  button.append(createSystemIcon(document, icon), text);
  return button;
}

/** @param {Document} document @param {import('./admin-station-system-icons.js').SystemIconName} icon @param {string} label */
function iconButton(document, icon, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small wex-admin-field-repeater__action';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.append(createSystemIcon(document, icon));
  return button;
}

/** The repeater's current values, item by item. @param {Element} box @returns {RepeaterValue[]} */
export function fieldRepeaterValues(box) {
  return [...box.querySelectorAll('.wex-admin-field-repeater__item')].map((item) => {
    const values = Object.fromEntries([...item.querySelectorAll('[data-repeater-part]')].map((field) => [field.getAttribute('data-repeater-part') ?? '', field.getAttribute('data-choice') ?? field.querySelector('textarea')?.value ?? '']));
    const key = item.getAttribute('data-repeater-key');
    return key === null ? values : { key, ...values };
  });
}

/** Rebuilds the items from values (Discard). @param {Element} box @param {RepeaterValue[]} values */
export function setFieldRepeaterValues(box, values) {
  repeaters.get(box)?.build(values);
}
