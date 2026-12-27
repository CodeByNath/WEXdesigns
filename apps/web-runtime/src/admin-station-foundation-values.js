import { elementRegistration } from './admin-station-element-registration.js';

/**
 * What the business's Foundation settings come to (ADR 0050): the one reading of them, for the template editor and for a website.
 * Each target the registration names has the properties and choices registered for it, chosen by device; a smaller device follows
 * the wider ones. A setting that is not registered draws nothing.
 * @typedef {import('./admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 * @typedef {import('./admin-station-element-registration.js').Property} Property
 * @typedef {import('@weerax/schemas').WexFoundationSettings} Settings
 * @typedef {NonNullable<typeof elementRegistration.foundation>[number]} FoundationTarget
 */
export const foundationTargets = elementRegistration.foundation ?? [];

/** The widest first. @type {ReadonlyArray<TemplateDevice>} */
const DEVICES = ['desktop', 'tablet', 'mobile'];

/** @param {string} id */
const registered = (id) => elementRegistration.properties.find((property) => property.id === id);

/** A target's properties, each with the choices it has there: a type offers only its own weights.
 * @param {FoundationTarget} target @returns {Property[]} */
export function foundationProperties({ properties, fixed = {} }) {
  const limits = Object.entries(fixed).flatMap(([id, code]) => {
    const limit = registered(id)?.choices.find((choice) => choice.code === code)?.limits;
    return limit ? [limit] : [];
  });
  return properties.flatMap((id) => {
    const property = registered(id);
    return property ? [{ ...property, choices: property.choices.filter(({ code }) => limits.every((limit) => limit[id]?.includes(code) ?? true)) }] : [];
  });
}

/** What was chosen for a property as it is on a device, null for nothing, and the device it was chosen on.
 * @param {Settings[string] | null | undefined} held @param {string} property @param {TemplateDevice} device
 * @returns {{ value: string | null, from: TemplateDevice }} */
export function settingOnDevice(held, property, device) {
  for (const from of DEVICES.slice(0, DEVICES.indexOf(device) + 1).reverse()) {
    const value = held?.[from]?.[property];
    if (value !== undefined) return { value, from };
  }
  return { value: null, from: 'desktop' };
}

/**
 * Every value the rules ask for, as on a device: the name it is handed over by, without its prefix, and the WEX token chosen, or
 * null where the rules keep the WEX default. A Size of its own without a Line height has lines as high as its letters need, as a
 * Text's own Size has.
 * @param {Settings | undefined} settings @param {TemplateDevice} device @returns {Array<[name: string, value: string | null]>}
 */
export function foundationValues(settings, device) {
  return foundationTargets.flatMap((target) => {
    const values = foundationProperties(target).map(({ id, choices }) => {
      const { value } = settingOnDevice(settings?.[target.id], id, device);
      const chosen = choices.find(({ code }) => code === value);
      // Only 0 has no token.
      return { id, value: chosen ? chosen.token ? `var(${chosen.token})` : '0px' : null };
    });
    const sized = values.some(({ id, value }) => id === 'size' && value);
    return values.map(({ id, value }) => /** @type {[string, string | null]} */ ([`${target.id}-${id}`, value ?? (id === 'line-height' && sized ? 'normal' : null)]));
  });
}
