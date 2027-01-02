// Puts the kit's published templates into a Studio build (ADR 0052): what is only saved in the WEX Studio is not sent.
import { unregisteredInFoundation, unregisteredInTemplate, wexMediaIn } from '@weerax/schemas';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { templateDigest } from '../src/admin-station-template-versions.js';
import { addedColoursIn } from '../src/admin-station-template-sent-colours.js';
import { createKitFiles, hasVersion } from './kit-files.mjs';

/** The Foundation to send, with every version of each of its records (ADR 0054). A changed colour or a setting that was published before and is not now
 * keeps its versions, so that a website still on one goes back to the WEX value; a colour the kit no longer adds is just not sent, as a website
 * may use it. @param {string} folder */
export async function kitFoundation(folder) {
  const files = createKitFiles(folder);
  const profile = await files.publishedFoundation();
  const unknown = profile ? unregisteredInFoundation(profile, elementRegistration) : [];
  if (unknown.length) throw new Error(`The kit's Foundation has what is not registered: ${unknown.join('; ')}`);
  const { colours, custom, settings } = { colours: {}, custom: [], settings: {}, ...profile };
  const all = await files.foundationVersions();
  // Without it a website that takes this version could never be told from one that changed it.
  for (const [versions, records] of [[all.colours, Object.entries(colours)], [all.custom, custom.map((added) => [added.id, added])], [all.settings, Object.entries(settings)]]) {
    for (const [name, record] of records) if (!hasVersion(versions[name], record)) throw new Error(`The kit's Foundation has ${record.name ?? name}, which was not published in the WEX Studio.`);
  }
  return { foundation: { colours, custom, settings }, versions: { ...all, custom: Object.fromEntries(custom.map(({ id }) => [id, all.custom[id]])) } };
}

/** Each file of a media library that is in a record, wherever it is in it. @param {unknown} record @returns {Array<{ space: string, id: string }>} */
export function mediaIn(record) {
  if (typeof record === 'string') return [wexMediaIn(record) ?? []].flat();
  return typeof record === 'object' && record !== null ? Object.values(record).flatMap(mediaIn) : [];
}

/** The templates to send, each checked: a wrong one stops the build. @param {string} folder */
export async function kitTemplates(folder) {
  const templates = await createKitFiles(folder).published();
  const sent = new Set((await kitFoundation(folder)).foundation.custom.map(({ id }) => id));
  for (const template of templates) {
    const name = template.name ?? template.id;
    const unknown = unregisteredInTemplate(template, elementRegistration);
    if (unknown.length) throw new Error(`The kit's ${name} has what is not registered: ${unknown.join('; ')}`);
    // Until a kit can take its files along, they would be nowhere on the business's website (ADR 0067).
    if (mediaIn(template).length) throw new Error(`The kit's ${name} shows a file of the media library, which cannot be sent with a kit yet.`);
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
    const { foundation, versions } = await kitFoundation(folder);
    const sent = new Set(templates.map(({ id }) => id));
    const conditions = (await createKitFiles(folder).conditions()).filter(({ template }) => sent.has(template)).map((record) => [record.template, record.conditions]);
    return `export const KIT_TEMPLATES = ${JSON.stringify(templates)};\nexport const KIT_VERSIONS = ${JSON.stringify(await kitVersions(folder, templates))};\nexport const KIT_CONDITIONS = ${JSON.stringify(Object.fromEntries(conditions))};\n`
      + `export const KIT_FOUNDATION = ${JSON.stringify(foundation)};\nexport const KIT_FOUNDATION_VERSIONS = ${JSON.stringify(versions)};\n`;
  },
});
