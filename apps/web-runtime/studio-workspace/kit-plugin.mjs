// Puts the kit's published templates into a Studio build (ADR 0052): what is only saved in the WEX Studio is not sent.
import { basename } from 'node:path';

import { unregisteredInFoundation, unregisteredInTemplate } from '@weerax/schemas';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { templateDigest } from '../src/admin-station-template-versions.js';
import { addedColoursIn } from '../src/admin-station-template-sent-colours.js';
import { kitAddressesIn } from '../src/admin-station-template-sent-media.js';
import { createKitFiles, hasVersion } from './kit-files.mjs';
import { kitRelease } from './kit-release.mjs';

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

/** The templates to send, each checked: a wrong one stops the build. `say` hears of each that needs files of the WEX Studio's media library:
 * those are never in a release, and go in the business's private package (ADR 0067).
 * @param {string} folder @param {(words: string) => void} [say] */
export async function kitTemplates(folder, say = console.warn) {
  const templates = await createKitFiles(folder).published();
  const sent = new Set((await kitFoundation(folder)).foundation.custom.map(({ id }) => id));
  for (const template of templates) {
    const name = template.name ?? template.id;
    const unknown = unregisteredInTemplate(template, elementRegistration);
    if (unknown.length) throw new Error(`The kit's ${name} has what is not registered: ${unknown.join('; ')}`);
    const files = kitAddressesIn(template);
    // The Studio of the business changes whole addresses for its own; any other mention would stay and lead nowhere.
    const mentions = JSON.stringify(template).match(/\/wex-media\/|media\.wex\.invalid/g)?.length ?? 0;
    if (mentions !== files.length * 2) throw new Error(`The kit's ${name} names a file of a media library in a way that cannot be sent.`);
    if (files.length) say(`The kit's ${name} needs ${new Set(files).size} of the WEX Studio's media library: put them in the business's package with kit-media.`);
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
  /** The same kit once more, for who installs it: the Studio's script is not to be read by others. */
  async generateBundle() {
    const kit = await kitRelease(basename(folder), await kitTemplates(folder, () => {}), (await kitFoundation(folder)).foundation);
    this.emitFile({ type: 'asset', fileName: 'kit.json', source: `${JSON.stringify(kit)}\n` });
  },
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
