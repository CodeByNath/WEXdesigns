// Puts the kit's published templates into a Studio build (ADR 0052): what is only saved in the WEX Studio is not sent.
import { unregisteredInTemplate } from '@weerax/schemas';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { templateDigest } from '../src/admin-station-template-versions.js';
import { addedColoursIn } from '../src/admin-station-template-sent-colours.js';
import { createKitFiles, hasColour } from './kit-files.mjs';

/** The colours to send: those the kit adds, each with every version of it. A changed root colour or type setting belongs to the website as a
 * whole and is not sent; a kit that has one stops the build, as it would look different there (ADR 0054). @param {string} folder */
export async function kitColours(folder) {
  const files = createKitFiles(folder);
  const profile = await files.publishedFoundation();
  if (Object.keys(profile?.colours ?? {}).length) throw new Error("The kit's Foundation changes a root colour. Add a colour of its own instead.");
  if (profile && 'settings' in profile && profile.settings) throw new Error("The kit's Foundation has type or spacing settings, which are not sent yet.");
  const [colours, all] = [profile?.custom ?? [], await files.colourVersions()];
  for (const added of colours) if (!hasColour(all[added.id], added)) throw new Error(`The kit's colour ${added.name} was not published in the WEX Studio.`);
  return { colours, versions: Object.fromEntries(colours.map(({ id }) => [id, all[id]])) };
}

/** The templates to send, each checked: a wrong one stops the build. @param {string} folder */
export async function kitTemplates(folder) {
  const templates = await createKitFiles(folder).published();
  const sent = new Set((await kitColours(folder)).colours.map(({ id }) => id));
  for (const template of templates) {
    const name = template.name ?? template.id;
    const unknown = unregisteredInTemplate(template, elementRegistration);
    if (unknown.length) throw new Error(`The kit's ${name} has what is not registered: ${unknown.join('; ')}`);
    if (addedColoursIn(template).some((id) => !sent.has(id))) throw new Error(`The kit's ${name} uses an added colour that is not published in the WEX Studio's Foundation.`);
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
    const { colours, versions } = await kitColours(folder);
    const sent = new Set(templates.map(({ id }) => id));
    const conditions = (await createKitFiles(folder).conditions()).filter(({ template }) => sent.has(template)).map((record) => [record.template, record.conditions]);
    return `export const KIT_TEMPLATES = ${JSON.stringify(templates)};\nexport const KIT_VERSIONS = ${JSON.stringify(await kitVersions(folder, templates))};\nexport const KIT_CONDITIONS = ${JSON.stringify(Object.fromEntries(conditions))};\n`
      + `export const KIT_COLOURS = ${JSON.stringify(colours)};\nexport const KIT_COLOUR_VERSIONS = ${JSON.stringify(versions)};\n`;
  },
});
