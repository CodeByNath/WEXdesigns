import { WexElementRegistrationSchema } from '@weerax/schemas';
import { elementRegistration } from '@weerax/wex/elements';

/**
 * The WEX Element registration (`@weerax/wex/elements`, ADR 0046), checked once and read here by every editing surface: what
 * the elements are, what each may hold and which properties it has.
 * @typedef {import('@weerax/schemas').WexPropertyRegistration} Property
 * @typedef {import('@weerax/schemas').WexElementTab} ElementTab
 */
const registration = WexElementRegistrationSchema.parse(elementRegistration);
const properties = new Map(registration.properties.map((property) => [property.id, property]));

/** The elements, in the order they are offered. */
export const registeredElements = registration.elements;

/** @param {string} type */
export const registeredElement = (type) => registration.elements.find((element) => element.type === type);

/** An element's sections in one tab, with their properties. @param {string} type @param {ElementTab} tab */
export const registeredSections = (type, tab) => (registeredElement(type)?.sections ?? []).filter((section) => section.tab === tab)
  .map(({ title, properties: ids }) => ({ title, properties: ids.map((id) => /** @type {Property} */ (properties.get(id))) }));

/** The properties that differ by device in one way. @param {Property['devices']} devices */
export const propertiesByDevice = (devices) => registration.properties.filter((property) => property.devices === devices).map(({ id }) => id);
