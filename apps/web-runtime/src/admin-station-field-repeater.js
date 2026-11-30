import { createChoiceField } from './admin-station-choice-field.js';
import { createImageField, imageFieldImages } from './admin-station-image-field.js';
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
 * follows it when others are removed. A `movable` card also has icon only Move up and Move down actions (existing row
 * arrow icons; unavailable at the ends), and a `numbered` card counts itself in its label pill ("Step 2"). An `image`
 * part is the Media editor's single image field; its value is the image address, with its text under `<key>Alt`.
 * Built only from existing tokens; not a registered Global Component.
 * @typedef {{ key: string, label: string, required?: boolean, image?: boolean, choices?: ReadonlyArray<string>, requiredWhen?: { key: string, value: string } }} RepeaterPart
 * @typedef {Record<string, string>} RepeaterValue
 * @typedef {{ name: string, label: string, itemLabel: string, itemTitle?: string, addText?: string, description?: string, keyed?: boolean, movable?: boolean, numbered?: boolean, parts: RepeaterPart[], values: RepeaterValue[] }} RepeaterOptions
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
    markOrder(items, options);
    /** @type {HTMLElement | null} */ (item.querySelector('.wex-admin-choice-field__trigger, textarea'))?.focus();
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  /** @param {RepeaterValue[]} values */
  const build = (values) => {
    items.replaceChildren(...values.map((value) => createItem(document, options, value)));
    markOrder(items, options);
  };
  build(options.values);
  repeaters.set(box, { options, build });
  if (options.description) {
    const heading = document.createElement('div');
    heading.className = 'wex-admin-field-repeater__heading';
    const description = document.createElement('p');
    description.className = 'wex-admin-field-repeater__description wex-type-body-small-regular';
    description.textContent = options.description;
    description.id = `wex-admin-field-${options.name}-description`;
    box.setAttribute('aria-describedby', description.id);
    heading.append(label, description);
    box.append(heading, items, add);
  } else box.append(label, items, add);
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
    const field = part.image
      ? createImageField(document, { name, label: part.label, images: value[part.key] ? [{ src: value[part.key] ?? '', alt: value[`${part.key}Alt`] ?? '' }] : [], addText: part.label })
      : part.choices
        ? createRepeaterChoice(document, item, options, part, name, value[part.key] ?? '')
        : createOutlinedField(document, { name, label: part.label, value: value[part.key] ?? '', required: isRequired(part, value) });
    field.dataset.repeaterPart = part.key;
    item.append(field);
  }
  const remove = iconButton(document, 'x', `Remove ${options.itemTitle?.toLowerCase() ?? options.itemLabel}`);
  remove.dataset.repeaterRemove = '';
  remove.addEventListener('click', () => {
    const box = item.closest('.wex-admin-field-repeater');
    const items = item.parentElement;
    item.remove();
    if (items) markOrder(items, options);
    box?.dispatchEvent(new Event('input', { bubbles: true }));
  });
  if (options.itemTitle) {
    item.dataset.repeaterLayout = 'card';
    const foot = document.createElement('div');
    foot.className = 'wex-admin-field-repeater__foot';
    if (options.movable) foot.append(moveActions(document, item, options));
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

/** Move up and Move down for a movable card: the item changes places with its neighbour.
 * @param {Document} document @param {HTMLElement} item @param {RepeaterOptions} options */
function moveActions(document, item, options) {
  const moves = document.createElement('div');
  moves.className = 'wex-admin-field-repeater__moves';
  for (const direction of /** @type {const} */ (['up', 'down'])) {
    const button = iconButton(document, `row-${direction}`, `Move ${direction}`);
    button.dataset.repeaterMove = direction;
    button.addEventListener('click', () => {
      const items = item.parentElement;
      const neighbour = direction === 'up' ? item.previousElementSibling : item.nextElementSibling;
      if (!items || !neighbour) return;
      if (direction === 'up') items.insertBefore(item, neighbour);
      else items.insertBefore(neighbour, item);
      markOrder(items, options);
      /* Moving drops focus: keep it on the same action, or on the other one at an end. */
      (button.disabled ? /** @type {HTMLButtonElement | null} */ (moves.querySelector('button:not(:disabled)')) : button)?.focus();
      item.closest('.wex-admin-field-repeater')?.dispatchEvent(new Event('input', { bubbles: true }));
    });
    moves.append(button);
  }
  return moves;
}

/** After any change of order: a numbered card's pill and action names follow its place, and the first Move up and
 * the last Move down are unavailable (`data-repeater-end`, which the field status keeps disabled).
 * @param {Element} items @param {RepeaterOptions} options */
function markOrder(items, options) {
  if (!options.movable && !options.numbered) return;
  const all = [...items.children];
  all.forEach((item, index) => {
    const name = options.numbered ? `${options.itemTitle ?? options.itemLabel} ${index + 1}` : '';
    if (name) {
      const title = item.querySelector(':scope > .wex-admin-outlined-field__label');
      if (title) title.textContent = name;
    }
    for (const button of item.querySelectorAll(':scope > .wex-admin-field-repeater__foot button')) {
      const direction = button.getAttribute('data-repeater-move');
      const label = `${direction ? 'Move' : 'Remove'} ${(name || options.itemLabel).toLowerCase()}${direction ? ` ${direction}` : ''}`;
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      if (!direction || !(button instanceof HTMLButtonElement)) continue;
      const end = direction === 'up' ? index === 0 : index === all.length - 1;
      button.toggleAttribute('data-repeater-end', end);
      button.disabled = end;
    }
  });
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
export function textButton(document, icon, text, label) {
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
    const values = Object.fromEntries([...item.querySelectorAll('[data-repeater-part]')].flatMap((field) => {
      const key = field.getAttribute('data-repeater-part') ?? '';
      if (field.classList.contains('wex-admin-image-field')) {
        const [picture] = imageFieldImages(field);
        return [[key, picture?.src ?? ''], [`${key}Alt`, picture?.alt ?? '']];
      }
      return [[key, field.getAttribute('data-choice') ?? field.querySelector('textarea')?.value ?? '']];
    }));
    const key = item.getAttribute('data-repeater-key');
    return key === null ? values : { key, ...values };
  });
}

/** Rebuilds the items from values (Discard). @param {Element} box @param {RepeaterValue[]} values */
export function setFieldRepeaterValues(box, values) {
  repeaters.get(box)?.build(values);
}
