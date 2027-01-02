// @ts-check
/**
 * Makes the package that puts WEX on a website (ADR 0066), as a folder that is the same byte for byte from the same commit and Studio release.
 *
 *   pnpm --filter @weerax/deployment package --release wex-studio-v1-<sha> (--no-kit | --kit <id>@<version> [--for <installation>]) [--trial]
 *
 * It is written to `dist/`, which is not in git. Making one releases nothing. With the files of a kit in it (`kit-media.mjs`) it is for the business alone: it
 * is never put where others can get it.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  WEX_DEPLOYMENT_HOST_CONTRACTS, WEX_DEPLOYMENT_SCHEMA, WEX_FOUNDATION_PROFILE_SCHEMA, WEX_MEDIA_CONTRACT, WEX_NEW_WEBSITE_SETTINGS, WEX_SHELL_CONTRACT,
  WexDeploymentSchema, WexFoundationProfileSchema,
} from '@weerax/schemas';
import { foundationForWebsite } from '../../../apps/web-runtime/src/website/website-version.js';
import { kitMedia } from './kit-media.mjs';
import { choiceFrom, chosenKit, kitApprovals } from './kit-selection.mjs';
import { proveStudioRelease, sha384, verifyReleaseDirectory } from '../../../tooling/scripts/studio-release.mjs';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(here, '../..');
const releases = join(root, 'apps/web-runtime/public/studio-releases');
const ADDRESS = 'https://codebynath.github.io/WEXdesigns/studio-releases';
/** Of the media library (ADR 0067): a new one whenever a file in `media/` changes after a release, as its folder on a website is never written over. */
const MEDIA_VERSION = '1.0.0';
/** The first file of the website settings (ADR 0065): a Studio made without it has no switches for what a new website starts with. */
const SETTINGS = 'packages/schemas/src/settings/website-settings.schema.ts';

/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** @param {string} name of a header in the theme's `style.css` @param {string} css */
function headerOf(name, css) {
  const value = css.match(new RegExp(`^${name}:\\s*(\\S+)\\s*$`, 'm'))?.[1];
  assert.ok(value, `the shell's style.css has no ${name}`);
  return value;
}

/** Of a shell: one digest for all its files. @param {Record<string, string>} files contents by path */
export const shellDigest = (files) => sha384(Object.keys(files).sort().map((path) => `${path} ${sha384(files[path] ?? '')}\n`).join(''));

/** @param {string} folder @returns {Promise<Record<string, string>>} contents by name */
async function textsIn(folder) {
  const names = (await readdir(folder)).filter((name) => !name.startsWith('.')).sort();
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await readFile(join(folder, name), 'utf8')])));
}

/**
 * @param {{ releaseId: string, sourceSha: string, trial: boolean, releaseRoot?: string, version?: string, shell?: Record<string, string>, media?: string, kitFolder?: string,
 *   choice: import('./kit-selection.mjs').Choice | null, approvals?: readonly import('./kit-selection.mjs').Approval[],
 *   prove?: typeof proveStudioRelease }} from `choice`: the kit for this business, or null for none; `prove` is another way only for releases that no commit has, in tests
 * @returns {Promise<Record<string, string | Uint8Array>>} every file of the package, by path
 */
export async function packageFiles({ releaseId, sourceSha, trial, releaseRoot = releases, version, shell, media, kitFolder, choice, approvals, prove = proveStudioRelease }) {
  const release = await verifyReleaseDirectory(join(releaseRoot, releaseId), { releaseId });
  assert.ok(Object.hasOwn(release.files, 'website.json'), 'that Studio release has nothing for websites');

  const theme = shell ?? await textsIn(join(here, 'shell'));
  const shellVersion = headerOf('Version', theme['style.css'] ?? '');
  const known = JSON.parse(await readFile(join(here, 'shell-versions.json'), 'utf8'));
  assert.ok(!Object.hasOwn(known, shellVersion) || known[shellVersion] === shellDigest(theme), `the shell ${shellVersion} was released with other files: give it a new version`);

  // A Foundation that changes nothing: the WEX values, until the business chooses its own.
  const profile = WexFoundationProfileSchema.parse({ schema: WEX_FOUNDATION_PROFILE_SCHEMA, colours: {} });
  const { record, foundation } = await foundationForWebsite(profile);

  const kit = await chosenKit(join(releaseRoot, releaseId), choice, approvals ?? await kitApprovals());
  // Last, as it takes the longest: nothing in the release is other than its commit makes with this kit.
  await prove(join(releaseRoot, releaseId), kit?.id ?? 'none');
  // Of this kit's own library, and no other's.
  const taken = await kitMedia([...new Set(kit?.parts.flatMap(({ media }) => media))].sort(), kitFolder ?? (kit ? join(root, 'kits', kit.id, '.media') : undefined));
  /** @type {Record<string, string | Uint8Array>} */
  const files = { ...taken.files, 'foundation/record.json': record, 'foundation/website.json': JSON.stringify(foundation) };
  for (const [name, text] of Object.entries(theme)) files[`shell/${name}`] = text;
  for (const folder of ['host', 'media', 'loader']) for (const [name, text] of Object.entries(await textsIn(join(here, folder)))) files[`${folder}/${name}`] = text;
  const library = media ?? MEDIA_VERSION;
  const parts = (kit?.parts ?? []).map(({ template, ...part }) => {
    const path = `kit/parts/${part.id}.json`;
    files[path] = JSON.stringify(template);
    return { ...part, path };
  });
  if (kit) files['kit/foundation.json'] = JSON.stringify(kit.foundation.contents);

  const manifest = WexDeploymentSchema.parse({
    schema: WEX_DEPLOYMENT_SCHEMA,
    version: version ?? JSON.parse(await readFile(join(here, 'package.json'), 'utf8')).version,
    sourceSha,
    trial,
    studio: {
      contract: release.contract, releaseId,
      manifestUrl: `${ADDRESS}/${releaseId}/manifest.json`,
      manifestDigest: sha384(await readFile(join(releaseRoot, releaseId, 'manifest.json'))),
    },
    shell: { contract: WEX_SHELL_CONTRACT, version: shellVersion, folder: `wex-shell-${shellVersion.replaceAll('.', '-')}` },
    media: { contract: WEX_MEDIA_CONTRACT, version: library, folder: `wex-media-${library.replaceAll('.', '-')}` },
    selection: { kit: kit && { id: kit.id, version: kit.version }, installation: choice?.installation ?? null },
    ...(kit ? { kit: { contract: kit.contract, id: kit.id, version: kit.version, parts, foundation: { digest: kit.foundation.digest, path: 'kit/foundation.json' }, files: taken.named } } : {}),
    starts: { foundation: { record: 'foundation/record.json', website: 'foundation/website.json' }, settings: WEX_NEW_WEBSITE_SETTINGS },
    needs: { php: '8.2.0', wordpress: '6.1.0', contracts: [...WEX_DEPLOYMENT_HOST_CONTRACTS] },
    files: Object.fromEntries(Object.keys(files).sort().map((path) => [path, sha384(files[path])])),
  });
  return { ...files, 'manifest.json': `${JSON.stringify(manifest, null, 2)}\n` };
}

/** Writes them as a new folder, all or nothing. @param {string} folder @param {Record<string, string | Uint8Array>} files */
export async function writePackage(folder, files) {
  const making = `${folder}.making-${process.pid}`;
  try {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(making, path)), { recursive: true });
      await writeFile(join(making, path), text, { flag: 'wx' });
    }
    await rename(making, folder);
  } finally {
    await rm(making, { recursive: true, force: true });
  }
}

async function main() {
  const at = process.argv.indexOf('--release');
  const releaseId = (at > 0 && process.argv[at + 1]) || '';
  assert.ok(/^wex-studio-v1-[0-9a-f]{40}$/.test(releaseId), 'name the Studio release: --release wex-studio-v1-<sha>');
  const choice = choiceFrom(process.argv.slice(2));
  const trial = process.argv.includes('--trial');
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '', 'a package is made from a clean worktree');
  if (!trial) {
    try {
      git('cat-file', '-e', `${releaseId.slice(-40)}:${SETTINGS}`);
    } catch {
      throw new Error('that Studio release has no website settings (ADR 0065): a new website could not switch on again what starts off. Use a later release, or --trial');
    }
  }
  const files = await packageFiles({ releaseId, sourceSha: git('rev-parse', 'HEAD'), trial, choice });
  const manifest = String(files['manifest.json']);
  const digest = sha384(manifest);
  const { version } = JSON.parse(manifest);
  const folder = join(here, 'dist', `wex-${version}-${createName(digest)}`);
  await writePackage(folder, files).catch((error) => {
    // The name is the contents, so one that is there is this one.
    if (!['ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error;
  });
  console.log(`${folder}\n${digest}`);
}

/** @param {string} digest */
const createName = (digest) => Buffer.from(digest.slice(7), 'base64').toString('hex').slice(0, 16);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
