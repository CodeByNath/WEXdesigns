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
