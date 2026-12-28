import { WexElementRegistrationSchema } from '@weerax/schemas';
import { elementRegistration as registered } from '@weerax/wex/elements';

/**
 * The WEX Element registration (`@weerax/wex/elements`, ADR 0046), checked once and read here by every editing surface: what
 * the elements are, what each may hold and which properties it has.
 * @typedef {import('@weerax/schemas').WexPropertyRegistration} Property
 * @typedef {import('@weerax/schemas').WexElementTab} ElementTab
 */
export const elementRegistration = WexElementRegistrationSchema.parse(registered);
const properties = new Map(elementRegistration.properties.map((property) => [property.id, property]));

/** The elements, in the order they are offered. */
export const registeredElements = elementRegistration.elements;

/** @param {string} type */
export const registeredElement = (type) => elementRegistration.elements.find((element) => element.type === type);

/** Every property an element has. @param {string} type */
export const registeredProperties = (type) => (registeredElement(type)?.sections ?? [])
  .flatMap((section) => section.properties.map((id) => /** @type {Property} */ (properties.get(id))));

/** An element's sections in one tab, with their properties. @param {string} type @param {ElementTab} tab */
export const registeredSections = (type, tab) => (registeredElement(type)?.sections ?? []).filter((section) => section.tab === tab)
  .map(({ title, on, properties: ids }) => ({ title, on, properties: ids.map((id) => /** @type {Property} */ (properties.get(id))) }));

/** The properties that differ by device in one way. @param {Property['devices']} devices */
export const propertiesByDevice = (devices) => elementRegistration.properties.filter((property) => property.devices === devices).map(({ id }) => id);
