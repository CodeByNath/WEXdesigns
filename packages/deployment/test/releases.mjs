/** Studio releases for the tests, always the same ones: small, whole, and not those that staging happens to use. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { kitModule, kitRelease } from '../../../apps/web-runtime/studio-workspace/kit-release.mjs';
import { sha384 } from '../../../tooling/scripts/studio-release.mjs';

const idOf = (digit) => `wex-studio-v1-${digit.repeat(40)}`;
/** Without a kit: one in use, and one from before it. With a kit: the one that `releaseWith` makes. */
export const RELEASE = idOf('1');
export const EARLIER = idOf('2');
export const KITTED = idOf('3');
export const NO_FOUNDATION = { colours: {}, custom: [], settings: {} };

const each = (records) => Object.fromEntries(Object.entries(records).map(([name, record]) => [name, [record]]));
const versionsOf = ({ colours, custom, settings }) => ({ colours: each(colours), custom: each(Object.fromEntries(custom.map((added) => [added.id, added]))), settings: each(settings) });
const made = new Map();
/** That a release is as it was made here, in place of building it again: no commit has these. */
export const asMade = async (folder) => assert.deepEqual(JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8')), made.get(folder), 'this release is not what was made');

/**
 * A release whose Studio has these templates built in, as a build writes them.
 * @param {string} root @param {string} releaseId
 * @param {{ kit?: string, parts?: object[], foundation?: object, built?: object[], lists?: boolean, script?: (script: string) => string }} [of] `built` is what its script has, where that is something else; `lists` false leaves `kit.json` out, as before 2 January 2027; `script` changes the script
 */
export async function makeRelease(root, releaseId, { kit = 'none', parts = [], foundation = NO_FOUNDATION, built = parts, lists = true, script = (same) => same } = {}) {
  const listed = await kitRelease(kit, parts, foundation);
  const has = await kitRelease(kit, built, foundation);
  const files = {
    'assets/studio.css': ':root{}',
    'assets/studio.js': script(`const release = ${JSON.stringify(releaseId)};\n${kitModule(has, {
      templates: built, versions: Object.fromEntries(has.parts.map(({ id, digest }) => [id, [digest]])), conditions: {}, foundation, foundationVersions: versionsOf(foundation),
    })}`),
    'assets/website.css': 'main{}',
    'website.json': JSON.stringify({ contract: 'wex-website@1', styles: ['assets/website.css'] }),
    ...(lists ? { 'kit.json': JSON.stringify(listed) } : {}),
  };
  const manifest = { contract: 'wex-studio-host@1', entry: 'assets/studio.js', styles: ['assets/studio.css'], version: releaseId, releaseId, sourceSha: releaseId.slice(-40), files: Object.fromEntries(Object.entries(files).map(([path, text]) => [path, sha384(text)])) };
  for (const [path, text] of Object.entries({ ...files, 'manifest.json': JSON.stringify(manifest) })) {
    await mkdir(dirname(join(root, releaseId, path)), { recursive: true });
    await writeFile(join(root, releaseId, path), text);
  }
  made.set(join(root, releaseId), manifest);
  return { root, releaseId, choice: { id: listed.id, version: listed.version, installation: null } };
}

/** A person's word for such a kit. */
export const approved = ({ id, version, installation }) => ({ kit: id, version, installation, because: 'Made for the tests', by: 'The tests', on: '2027-01-02' });
