// The published kit as a Studio release lists it in `kit.json` (ADR 0052), so that whoever installs it can keep what it was.
import { WEX_KIT_CONTRACT, WexKitReleaseSchema } from '@weerax/schemas';

import { kitAddressesIn } from '../src/admin-station-template-sent-media.js';
import { templateDigest } from '../src/admin-station-template-versions.js';

/** @typedef {import('@weerax/schemas').WexKitRelease} KitRelease */

/** @param {ReadonlyArray<{ id: string, digest: string }>} parts @param {string} foundation */
const versionOf = (parts, foundation) => templateDigest(/** @type {any} */ ({ parts: Object.fromEntries(parts.map(({ id, digest }) => [id, digest])), foundation }));

/** @param {string} id @param {ReadonlyArray<import('@weerax/schemas').WexTemplateConfiguration>} templates @param {Record<string, unknown>} contents of its Foundation */
export async function kitRelease(id, templates, contents) {
  const parts = await Promise.all(templates.map(async (template) => ({
    id: template.id, kind: template.kind, digest: await templateDigest(template), media: [...new Set(kitAddressesIn(template))].sort(), template,
  })));
  const foundation = { digest: await templateDigest(/** @type {any} */ (contents)), contents };
  return WexKitReleaseSchema.parse({ contract: WEX_KIT_CONTRACT, id, version: await versionOf(parts, foundation.digest), parts, foundation });
}

/** Read back, and only when every digest and every file it names is right. @param {string} text @returns {Promise<KitRelease>} */
export async function readKitRelease(text) {
  const kit = WexKitReleaseSchema.parse(JSON.parse(text));
  const again = await kitRelease(kit.id, /** @type {any} */ (kit.parts.map(({ template }) => template)), kit.foundation.contents);
  if (JSON.stringify(again) !== JSON.stringify(kit)) throw new Error('The kit of this release is not what it says.');
  return kit;
}

/** What the Studio's script has of a kit: every template, colour and setting it offers, where it suggests to show them, and the versions there have been.
 * @typedef {{ templates: readonly any[], versions: Record<string, readonly string[]>, conditions: Record<string, readonly any[]>, foundation: Record<string, any>, foundationVersions: Record<string, any> }} KitContents */

/** The text that it starts with in a script, by which it is found there (`kit-proof.mjs`). */
export const KIT_IN_SCRIPT = '{"wexKit":';

/** The module that a build has in place of `admin-station-template-kit.js`. It is one text that the Studio reads its kit from, so that what it offers can be
 * read from the script itself. @param {{ id: string, version: string }} kit as `kit.json` names it @param {KitContents} contents */
export const kitModule = ({ id, version }, contents) => `const kit = JSON.parse(${JSON.stringify(JSON.stringify({ wexKit: { id, version }, ...contents }))});
export const KIT_TEMPLATES = kit.templates;
export const KIT_VERSIONS = kit.versions;
export const KIT_CONDITIONS = kit.conditions;
export const KIT_FOUNDATION = kit.foundation;
export const KIT_FOUNDATION_VERSIONS = kit.foundationVersions;
`;
