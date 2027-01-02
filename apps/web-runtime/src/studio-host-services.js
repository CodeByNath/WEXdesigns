import { createEmptyProduct } from './admin-station-product-record.js';

/**
 * The services a host gives the Studio (ADR 0052, "Chosen for each business"). The service modules show WEX's own samples where nothing reaches them, and
 * those are the courses of one business. So what a host leaves out, or gives in another shape, becomes an empty list here and never a sample.
 */

/** @typedef {import('./admin-station-services.js').ServiceStationSnapshot} Snapshot */
/** @typedef {import('./admin-station-services.js').ServiceListItem} Service */

/** @type {Snapshot} */
export const NO_SERVICES = Object.freeze({ stationId: 'no-services', services: Object.freeze([]) });
const STATES = ['pending', 'disabled', 'active'];

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** @param {unknown} service @returns {service is Service} */
const isService = (service) => isRecord(service) && [service.id, service.name, service.category].every((text) => typeof text === 'string') && service.id !== ''
  && typeof service.value === 'number' && Number.isFinite(service.value) && STATES.includes(String(service.status))
  && (service.imageUrl == null || typeof service.imageUrl === 'string')
  && (service.product == null || isRecord(service.product)) && (service.notifications == null || Array.isArray(service.notifications));

/** `given` with what it lacks taken from `empty`; the same object when it lacks nothing. @param {unknown} given @param {Record<string, unknown>} empty @returns {Record<string, unknown>} */
function completed(given, empty) {
  if (!isRecord(given)) return empty;
  const more = Object.entries(empty).flatMap(([key, none]) => {
    const value = given[key];
    const whole = isRecord(none) ? completed(value, none) : Array.isArray(none) && !Array.isArray(value) ? none : value ?? none;
    return whole === value ? [] : [[key, whole]];
  });
  return more.length ? { ...given, ...Object.fromEntries(more) } : given;
}

/** A section that is left out of a product would show the sample of that section. @param {Service} service @returns {Service} */
function withoutSamples(service) {
  const { product, imageUrl } = service;
  const whole = product == null ? undefined : /** @type {Service['product']} */ (/** @type {unknown} */ (completed(product, createEmptyProduct())));
  return whole === product && typeof imageUrl === 'string' ? service : { ...service, imageUrl: imageUrl ?? '', product: whole };
}

/** @param {() => unknown} read as the host may fail to give them @returns {Snapshot} the host's own object when it is whole */
export function servicesFromHost(read) {
  try {
    const given = read();
    if (given == null) return NO_SERVICES;
    if (!isRecord(given) || typeof given.stationId !== 'string' || !given.stationId || !Array.isArray(given.services) || !given.services.every(isService)) {
      throw new Error('they are not in the shape of a services snapshot');
    }
    const services = given.services.map(withoutSamples);
    return services.every((service, index) => service === /** @type {Service[]} */ (given.services)[index]) ? /** @type {Snapshot} */ (given) : { stationId: given.stationId, services };
  } catch (error) {
    console.warn('The WEX Studio shows no services:', error instanceof Error ? error.message : error);
    return NO_SERVICES;
  }
}
