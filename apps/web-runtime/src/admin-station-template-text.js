import { allowedPropertyChoices, WEX_TEMPLATE_TEXT_MAX } from '@weerax/schemas';
import { elementRegistration, registeredElement, registeredProperties } from './admin-station-element-registration.js';
import { createOutlinedField } from './admin-station-outlined-field.js';
import { templateElementType } from './admin-station-template-elements.js';
import { endTyping, trackTyping } from './admin-station-template-history.js';
import { valueOnDevice } from './admin-station-template-responsive.js';

/**
 * The Text element (Owner-directed, 26 December 2026; ADR 0046): its words, and what its Foundation type allows. The words are
 * content, apart from every setting, and the same on all devices. They are kept on the element as `data-template-text`, which
 * the change history steps through; what is in the body shell is drawn from that. `admin-station-template-text.css` draws its
 * settings.
 * @typedef {import('./admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 * @typedef {import('./admin-station-element-registration.js').Property} Property
 */
export const TEMPLATE_TEXT = 'data-template-text';

/** @param {Element} field */
export const holdsText = (field) => registeredElement(templateElementType(field))?.content === 'text';

/** The field its words are typed in: the WEX outlined field. @param {Document} document @param {Element} field */
export function createTextField(document, field) {
  const box = createOutlinedField(document, { name: 'template-text', label: 'Text', value: field.getAttribute(TEMPLATE_TEXT) ?? '' });
  const input = box.querySelector('textarea');
  if (!input) return box;
  input.maxLength = WEX_TEMPLATE_TEXT_MAX;
  // What is typed without leaving the field is one step.
  input.addEventListener('input', () => trackTyping(field, TEMPLATE_TEXT, input.value || null));
  input.addEventListener('blur', () => endTyping(field));
  return box;
}

/** What may be chosen for `property` on `device`, as the others are there. @param {Element} field @param {Property} property
 * @param {TemplateDevice} device */
export const choicesOnDevice = (field, property, device) => allowedPropertyChoices(elementRegistration, templateElementType(field),
  property.id, (id) => valueOnDevice(field, id, device).value);

/** Whether a value kept for `property` counts on `device`; one its type does not have is as nothing chosen. A colour the business
 * added always does. @param {Element} field @param {Property} property @param {TemplateDevice} device @param {string} value */
export const countsOnDevice = (field, property, device, value) =>
  !property.choices.some(({ code }) => code === value) || choicesOnDevice(field, property, device).some(({ code }) => code === value);

/** Shows every Text's words, and leaves out what its type does not have, once the device is shown.
 * @param {Element} editor @param {TemplateDevice} device */
export function showTemplateText(editor, device) {
  for (const field of editor.querySelectorAll('[data-template-element]')) {
    if (!holdsText(field)) continue;
    for (const property of registeredProperties(templateElementType(field))) {
      const shown = `data-template-${property.id}`;
      const value = field.getAttribute(shown);
      if (property.devices === 'follow' && value !== null && !countsOnDevice(field, property, device, value)) field.removeAttribute(shown);
    }
    const words = field.getAttribute(TEMPLATE_TEXT);
    let holder = field.querySelector(':scope > .wex-admin-template-text');
    if (words === null) { holder?.remove(); continue; }
    if (!holder) {
      holder = field.ownerDocument.createElement('span');
      holder.className = 'wex-admin-template-text';
      field.append(holder);
    }
    if (holder.textContent !== words) holder.textContent = words;
  }
}
