import { WEX_KIT_MEDIA_ADDRESS, WexTemplateConfigurationSchema, wexMediaIn } from '@weerax/schemas';
import { mediaAdapterFor } from './admin-station-media-state.js';

/**
 * The files of a template that WEX sent (ADR 0067). In a Studio release it names them as the WEX Studio has them. The files themselves came to the
 * business another way, in its own package, and are in its own library under ids of their own. So before anything is shown or stored each address becomes
 * the business's. A template with one that is not there is not offered, and the Studio says so: it is never shown with a picture missing.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {{ arrived: (template: Template) => Template | null, asSent: (template: Template) => Template }} SentMedia
 */

/** @param {string} text */
const isKitAddress = (text) => text.startsWith(`${WEX_KIT_MEDIA_ADDRESS}/`) && wexMediaIn(text) !== null;

/** Each address of such a file, wherever it is in a template. @param {unknown} value @returns {string[]} */
export function kitAddressesIn(value) {
  if (typeof value === 'string') return isKitAddress(value) ? [value] : [];
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(kitAddressesIn) : [];
}

/** The same, with whole texts exchanged. @template T @param {T} value @param {ReadonlyMap<string, string>} by @returns {T} */
function exchanged(value, by) {
  if (typeof value === 'string') return /** @type {T} */ (by.get(value) ?? value);
  if (Array.isArray(value)) return /** @type {T} */ (value.map((each) => exchanged(each, by)));
  return typeof value === 'object' && value !== null ? /** @type {T} */ (Object.fromEntries(Object.entries(value).map(([key, each]) => [key, exchanged(each, by)]))) : value;
}

/** @param {Readonly<Record<string, string>>} kit what a record stores of each here, by the address in the kit @returns {SentMedia} */
export function sentMediaFrom(kit) {
  const own = new Map(Object.entries(kit));
  const sent = new Map(Object.entries(kit).map(([address, reference]) => [reference, address]));
  return {
    /**
     * With the business's own addresses, or null when one of its files is not here or could not be stored: a template takes https addresses only, and
     * without that its picture would be gone with the first Save.
     */
    arrived: (template) => {
      const here = exchanged(template, own);
      return kitAddressesIn(here).length || !WexTemplateConfigurationSchema.safeParse(here).success ? null : here;
    },
    /** What the business stored, as WEX would have sent it: only so can it be told whether it changed anything. */
    asSent: (template) => exchanged(template, sent),
  };
}

/** @type {WeakMap<Element, Promise<SentMedia>>} */
const asked = new WeakMap();

/** Asked once; when the library gives no answer none of its files are known to be here, and the next one asks again. @param {Element} shell @returns {Promise<SentMedia>} */
export function sentMediaOf(shell) {
  const before = asked.get(shell);
  if (before) return before;
  const adapter = mediaAdapterFor(shell);
  const answer = adapter ? adapter.open().then(({ kit }) => sentMediaFrom(kit), () => { asked.delete(shell); return sentMediaFrom({}); }) : Promise.resolve(sentMediaFrom({}));
  asked.set(shell, answer);
  return answer;
}
