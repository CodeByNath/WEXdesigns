// Puts the kit's published templates into a Studio build (ADR 0052): what is only saved in the WEX Studio is not sent.
import { unregisteredInTemplate, WEX_ADDED_COLOUR_PREFIX } from '@weerax/schemas';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { createKitFiles } from './kit-files.mjs';

const elementsIn = (element) => [element, ...element.children.flatMap(elementsIn)];

/** The templates to send, each checked: a wrong one stops the build. @param {string} folder */
export async function kitTemplates(folder) {
  const templates = await createKitFiles(folder).published();
  for (const template of templates) {
    const name = template.name ?? template.id;
    const unknown = unregisteredInTemplate(template, elementRegistration);
    if (unknown.length) throw new Error(`The kit's ${name} has what is not registered: ${unknown.join('; ')}`);
    const codes = template.roots.flatMap(elementsIn).flatMap(({ settings }) => Object.values(settings).flatMap((choices) => Object.values(choices)));
    // The Foundation is not sent, so another website would have no such colour.
    if (codes.some((code) => code.startsWith(WEX_ADDED_COLOUR_PREFIX))) throw new Error(`The kit's ${name} uses a colour added in the WEX Studio's Foundation, which is not sent.`);
  }
  return templates;
}

/** @param {string} folder */
export const kitPlugin = (folder) => ({
  name: 'wex-kit-templates',
  enforce: 'pre',
  async load(id) {
    if (!id.split('?')[0].endsWith('/src/admin-station-template-kit.js')) return null;
    return `export const KIT_TEMPLATES = ${JSON.stringify(await kitTemplates(folder))};\n`;
  },
});
