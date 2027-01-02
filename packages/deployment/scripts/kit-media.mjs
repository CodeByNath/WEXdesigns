// @ts-check
/**
 * The files of the WEX Studio's own media library that a Studio release shows (ADR 0067), for the private package of a business. They are on this computer
 * only, in the kit's `.media`, and never in git or in a release. Each goes along only with a person's word that WEX may give it away.
 *
 *   pnpm --filter @weerax/deployment kit-media --release wex-studio-v1-<sha>
 *   pnpm --filter @weerax/deployment kit-media allow <md-id> --terms "Own photo, every WEX business may use it" --by "Name"
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readKitRelease } from '../../../apps/web-runtime/studio-workspace/kit-release.mjs';
import { WEX_KIT_MEDIA_ADDRESS, wexMediaIn } from '@weerax/schemas';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
export const KIT_MEDIA_FOLDER = join(root, 'kits/scuba/.media');
const PERMISSION = 'wex-kit-media-permission@1';
const ADDRESS = new RegExp(`${WEX_KIT_MEDIA_ADDRESS.replaceAll('.', '\\.')}/wex-media/ms-[a-z2-7]{16}/md-[a-z2-7]{16}\\.[a-z0-9]{2,4}`, 'g');

/** @typedef {{ sha256: string, terms: string, by: string, on: string }} Permission */
/** @typedef {{ id: string, name: string, alt: string, type: string, size: number, sha256: string, public: boolean, binned: string | null }} Asset */

/** The published kit that a release lists, or null for one that lists none. @param {string} folder */
export async function kitIn(folder) {
  const { files } = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'));
  const kit = Object.hasOwn(files, 'kit.json') ? await readKitRelease(await readFile(join(folder, 'kit.json'), 'utf8')) : null;
  // What its Studio shows and what is kept of it are one kit.
  const named = [...new Set(kit?.parts.flatMap(({ media }) => media))].sort();
  assert.deepEqual(named, await addressesIn(folder, files), 'the files that this release names are not those of the kit it lists');
  return kit;
}

/** Every file of the WEX Studio's library that is named anywhere in a release. @param {string} folder @param {Record<string, string>} files @returns {Promise<string[]>} */
async function addressesIn(folder, files) {
  const texts = await Promise.all(Object.keys(files).filter((path) => /\.(?:m?js|json)$/.test(path)).map((path) => readFile(join(folder, path), 'utf8')));
  return [...new Set(texts.flatMap((text) => text.match(ADDRESS) ?? []))].sort();
}

/** @param {string} path @returns {Promise<any>} null when it is not there */
const json = (path) => readFile(path, 'utf8').then(JSON.parse, (error) => { if (error.code !== 'ENOENT') throw error; return null; });

/** The WEX Studio's library on this computer. @param {string} folder @returns {Promise<{ space: string, place: string, assets: Record<string, Asset>, permissions: Record<string, Permission> }>} */
async function libraryIn(folder) {
  const space = (await readFile(join(folder, 'space'), 'utf8').catch(() => '')).trim();
  assert.match(space, /^ms-[a-z2-7]{16}$/, `there is no media library of the WEX Studio in ${folder}`);
  const place = join(folder, 'private', space);
  const registry = await json(join(place, 'registry.json'));
  assert.equal(registry?.space, space, 'the media library there is another one');
  const allowed = await json(join(folder, 'permissions.json')) ?? { schema: PERMISSION, files: {} };
  assert.equal(allowed.schema, PERMISSION, 'the permissions there cannot be read');
  return { space, place, assets: registry.assets, permissions: allowed.files };
}

/** Why a file may not go along, or null. @param {Awaited<ReturnType<typeof libraryIn>>} library @param {string} address */
function whyNot({ space, assets, permissions }, address) {
  const named = wexMediaIn(address);
  const asset = named && assets[named.id];
  if (named?.space !== space) return `${address} is from another media library`;
  if (!asset) return `${address} is no longer in the media library`;
  if (asset.binned) return `${asset.name} is in the Bin`;
  if (!asset.public) return `${asset.name} is private: it was not published in the WEX Studio`;
  const word = permissions[asset.id];
  if (!word?.terms?.trim() || !word.by?.trim()) return `${asset.name} (${asset.id}) has no permission to be given to a business`;
  return word.sha256 === asset.sha256 ? null : `the permission of ${asset.name} is for other contents`;
}

/**
 * All of them or an error that names each that may not go along.
 * @param {readonly string[]} addresses @param {string} [folder]
 * @returns {Promise<{ named: Array<Record<string, string | number>>, files: Record<string, Uint8Array> }>}
 */
export async function kitMedia(addresses, folder = KIT_MEDIA_FOLDER) {
  if (!addresses.length) return { named: [], files: {} };
  const library = await libraryIn(folder);
  const no = addresses.flatMap((address) => whyNot(library, address) ?? []);
  assert.equal(no.length, 0, `the kit cannot be sent: ${no.join('; ')}`);
  const taken = await Promise.all(addresses.map(async (address) => {
    const { id } = /** @type {{ id: string }} */ (wexMediaIn(address));
    const { name, alt, type, size, sha256 } = /** @type {Asset} */ (library.assets[id]);
    const from = join(library.place, 'files', id);
    assert.ok((await lstat(from)).isFile(), `${name} is not a file`);
    const bytes = await readFile(from);
    assert.ok(bytes.length === size && createHash('sha256').update(bytes).digest('hex') === sha256, `${name} is not the file that was added to the library`);
    return { bytes, address, path: `kit/files/${id}`, type, size, sha256, name, alt, terms: /** @type {Permission} */ (library.permissions[id]).terms.trim() };
  }));
  // In the order of their names and not of reading, as the same commit has to give the same package.
  return { named: taken.map(({ bytes: _, ...named }) => named), files: Object.fromEntries(taken.map(({ path, bytes }) => [path, bytes])) };
}

/** A person's word, for these very contents. @param {string} id @param {{ terms: string, by: string, on?: string }} word @param {string} [folder] */
export async function allowKitMedia(id, { terms, by, on = new Date().toISOString().slice(0, 10) }, folder = KIT_MEDIA_FOLDER) {
  const { assets, permissions } = await libraryIn(folder);
  const asset = assets[id];
  assert.ok(asset, `${id} is not in the media library`);
  assert.ok(terms.trim() && terms.length <= 1000 && by.trim(), 'say what allows it, with --terms, and who says so, with --by');
  const file = join(folder, 'permissions.json');
  await writeFile(`${file}.making`, `${JSON.stringify({ schema: PERMISSION, files: { ...permissions, [id]: { sha256: asset.sha256, terms: terms.trim(), by: by.trim(), on } } }, null, 2)}\n`);
  await rename(`${file}.making`, file);
  return asset.name;
}

async function main() {
  const args = process.argv.slice(2);
  /** @param {string} name */
  const given = (name) => { const at = args.indexOf(`--${name}`); return (at >= 0 && args[at + 1]) || ''; };
  if (args[0] === 'allow') {
    console.log(`${await allowKitMedia(args[1] ?? '', { terms: given('terms'), by: given('by') })} may go along with the kit.`);
    return;
  }
  assert.match(given('release'), /^wex-studio-v1-[0-9a-f]{40}$/, 'name the Studio release: --release wex-studio-v1-<sha>');
  const kit = await kitIn(join(root, 'apps/web-runtime/public/studio-releases', given('release')));
  const addresses = [...new Set(kit?.parts.flatMap(({ media }) => media))].sort();
  if (!addresses.length) { console.log('The kit of this release has no files of the media library.'); return; }
  const library = await libraryIn(KIT_MEDIA_FOLDER);
  for (const address of addresses) console.log(whyNot(library, address) ?? `${library.assets[wexMediaIn(address)?.id ?? '']?.name} goes along`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
