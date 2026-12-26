/**
 * A div's settings per device (Owner-directed, 26 December 2026). Desktop is the base; Tablet follows Desktop and Mobile
 * follows Tablet until a value of its own is chosen there. What is chosen is kept as `data-template-on-<device>-<property>`,
 * and that is what the change history steps through. `data-template-<property>` is only what the shown device comes to,
 * written again on every change: the CSS and the canvas read that one.
 * @typedef {'desktop' | 'tablet' | 'mobile'} TemplateDevice
 */

/** The next wider device each one follows. @type {Readonly<Record<TemplateDevice, TemplateDevice | null>>} */
const FOLLOWS = Object.freeze({ desktop: null, tablet: 'desktop', mobile: 'tablet' });

/** @param {TemplateDevice} device @param {string} property */
export const deviceAttribute = (device, property) => `data-template-on-${device}-${property}`;

/** Where a property is kept whose devices are each on their own, none following another. It stands apart from the values above
 * because all three are in view at once, so a step back never changes the device.
 * @param {TemplateDevice} device @param {string} property */
export const separateAttribute = (device, property) => `data-template-each-${device}-${property}`;

/** The attribute a registered property's choice is kept in; for one that is the same on `all` devices, whichever is given.
 * @param {{ id: string, devices: 'follow' | 'separate' | 'all' }} property @param {TemplateDevice} device */
export function settingAttribute({ id, devices }, device) {
  if (devices === 'all') return `data-template-${id}`;
  return devices === 'separate' ? separateAttribute(device, id) : deviceAttribute(device, id);
}

/** The device a kept attribute is for, or null when it is for all. @param {string} attribute */
export const attributeDevice = (attribute) =>
  /** @type {TemplateDevice | null} */ (/^data-template-on-(desktop|tablet|mobile)-/.exec(attribute)?.[1] ?? null);

/** The value a property has on a device, null for its default, and the device it was chosen on.
 * @param {Element} field @param {string} property @param {TemplateDevice} device
 * @returns {{ value: string | null, from: TemplateDevice }} */
export function valueOnDevice(field, property, device) {
  const value = field.getAttribute(deviceAttribute(device, property));
  const wider = FOLLOWS[device];
  return value !== null || !wider ? { value, from: device } : valueOnDevice(field, property, wider);
}

/** What a property has on a device with nothing of its own there. @param {Element} field @param {string} property
 * @param {TemplateDevice} device */
export function followedOnDevice(field, property, device) {
  const wider = FOLLOWS[device];
  return wider ? valueOnDevice(field, property, wider).value : null;
}

/** Shows `editor`'s elements as they are on `device`. @param {Element} editor
 * @param {{ follow: ReadonlyArray<string>, separate: ReadonlyArray<string> }} properties @param {TemplateDevice} device */
export function showTemplateDevice(editor, { follow, separate }, device) {
  for (const field of editor.querySelectorAll('.wex-admin-template-canvas, [data-template-element]')) {
    /** @param {string} property @param {string | null} value */
    const show = (property, value) => {
      if (value === null) field.removeAttribute(`data-template-${property}`);
      else field.setAttribute(`data-template-${property}`, value);
    };
    for (const property of follow) show(property, valueOnDevice(field, property, device).value);
    for (const property of separate) show(property, field.getAttribute(separateAttribute(device, property)));
  }
}
