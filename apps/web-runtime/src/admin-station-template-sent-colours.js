import { WEX_ADDED_COLOUR_PREFIX } from '@weerax/schemas';
import { foundationProfileStoreFor, swatchKey } from './admin-station-foundation-profile.js';

/** @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template */
/** @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement */

/** The ids of the added colours a template uses. @param {Template} template */
export function addedColoursIn(template) {
  /** @param {TemplateElement} element @returns {string[]} */
  const codesOf = ({ settings, children }) => [...Object.values(settings).flatMap((choices) => Object.values(choices ?? {})), ...children.flatMap(codesOf)];
  return [...new Set(template.roots.flatMap(codesOf).filter((code) => code.startsWith(WEX_ADDED_COLOUR_PREFIX)))].map((code) => code.slice(WEX_ADDED_COLOUR_PREFIX.length));
}

/**
 * Stores the colours WEX sent that a template uses, before the template itself is saved or published: so a stored template never names a
 * colour the business does not have, and the website never lacks one (ADR 0054). False when the host did not confirm it.
 * @param {Element} shell @param {'save' | 'publish'} action @param {Template} template
 */
export const keepSentColours = (shell, action, template) => foundationProfileStoreFor(shell).takeIn(action, addedColoursIn(template).map(swatchKey));
