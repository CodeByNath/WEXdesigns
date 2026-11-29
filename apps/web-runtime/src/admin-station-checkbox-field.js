/**
 * Checkbox field (Overview Type, Owner-directed 29 November 2026): one field (`data-field-name`) holding only the
 * browser's own checkbox and its sentence, with no box, background or description text. The field label
 * (`data-field-label`) names it in the Form Editor. No WEX checkbox family exists, so the control keeps its native
 * size and shape and takes only the existing accent colour; it is not a registered Global Component.
 * @param {Document} document @param {{ name: string, label: string, text: string, checked?: boolean }} options
 */
export function createCheckboxField(document, { name, label, text, checked = false }) {
  const box = document.createElement('div');
  box.className = 'wex-admin-checkbox-field';
  box.dataset.fieldName = name;
  box.dataset.fieldLabel = label;
  const control = document.createElement('label');
  control.className = 'wex-admin-checkbox-field__control wex-type-navigation-small-semibold';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = `wex-admin-field-${name}`;
  input.name = name;
  input.className = 'wex-admin-checkbox-field__input';
  input.checked = checked;
  input.defaultChecked = checked;
  const sentence = document.createElement('span');
  sentence.className = 'wex-admin-checkbox-field__label';
  sentence.textContent = text;
  control.append(input, sentence);
  box.append(control);
  return box;
}

/** Sets the checkbox (Discard). @param {Element} box @param {boolean} checked */
export function setCheckboxFieldValue(box, checked) {
  const input = box.querySelector('input');
  if (input) input.checked = checked;
}

/**
 * Checkbox list (FAQ / Booking Related Tours, Owner-directed 30 November 2026): one field holding a checkbox per
 * choice, each the existing native checkbox, under a heading like a list's, so dividers, gaps and the Form Editor
 * behaviour are the shared list ones. Ticking is a content change (input event).
 * @param {Document} document
 * @param {{ name: string, label: string, choices: ReadonlyArray<readonly [string, string]>, values: ReadonlyArray<string> }} options
 */
export function createCheckboxListField(document, { name, label, choices, values }) {
  const box = document.createElement('div');
  box.className = 'wex-admin-field-repeater wex-admin-checkbox-list';
  box.dataset.fieldName = name;
  box.dataset.fieldLabel = label;
  box.setAttribute('role', 'group');
  const title = document.createElement('h4');
  title.className = 'wex-admin-field-repeater__title wex-type-navigation-small-semibold';
  title.id = `wex-admin-field-${name}-label`;
  title.textContent = label;
  box.setAttribute('aria-labelledby', title.id);
  const list = document.createElement('div');
  list.className = 'wex-admin-checkbox-list__choices';
  for (const [value, sentence] of choices) {
    const row = document.createElement('label');
    row.className = 'wex-admin-checkbox-field__control wex-type-navigation-small-semibold';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = value;
    input.className = 'wex-admin-checkbox-field__input';
    input.checked = values.includes(value);
    const text = document.createElement('span');
    text.textContent = sentence;
    row.append(input, text);
    list.append(row);
  }
  box.append(title, list);
  return box;
}

/** The ticked values. @param {Element} box */
export function checkboxListValues(box) {
  return [...box.querySelectorAll('input')].filter((input) => input.checked).map((input) => input.value);
}

/** Sets the ticks (Discard). @param {Element} box @param {ReadonlyArray<unknown>} values */
export function setCheckboxListValues(box, values) {
  for (const input of box.querySelectorAll('input')) input.checked = values.includes(input.value);
}
