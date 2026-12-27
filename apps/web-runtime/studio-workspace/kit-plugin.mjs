// Puts the kit's published templates into a Studio build (ADR 0052): what is only saved in the WEX Studio is not sent.
import { unregisteredInTemplate, WEX_ADDED_COLOUR_PREFIX } from '@weerax/schemas';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { templateDigest } from '../src/admin-station-template-versions.js';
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

/** Every version of these templates there has been. @param {string} folder @param {ReadonlyArray<{ id: string, name?: string }>} templates */
export async function kitVersions(folder, templates) {
  const files = createKitFiles(folder);
  return Object.fromEntries(await Promise.all(templates.map(async (template) => {
    const versions = await files.versions(template.id);
    // Without it a website that takes this version could never be told from one that changed it.
    if (!versions.includes(await templateDigest(template))) throw new Error(`The kit's ${template.name ?? template.id} was not published in the WEX Studio.`);
    return [template.id, versions];
  })));
}

/** @param {string} folder */
export const kitPlugin = (folder) => ({
  name: 'wex-kit-templates',
  enforce: 'pre',
  async load(id) {
    if (!id.split('?')[0].endsWith('/src/admin-station-template-kit.js')) return null;
    const templates = await kitTemplates(folder);
    const sent = new Set(templates.map(({ id }) => id));
    const conditions = (await createKitFiles(folder).conditions()).filter(({ template }) => sent.has(template)).map((record) => [record.template, record.conditions]);
    return `export const KIT_TEMPLATES = ${JSON.stringify(templates)};\nexport const KIT_VERSIONS = ${JSON.stringify(await kitVersions(folder, templates))};\nexport const KIT_CONDITIONS = ${JSON.stringify(Object.fromEntries(conditions))};\n`;
  },
});
