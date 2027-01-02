// @ts-check
/**
 * Which kit a business gets is said for each package, and never taken over from the Studio release (ADR 0052, "Chosen for each business").
 *
 * A Studio has its kit built in and offers it to whoever opens it. So a kit, or none, can only be chosen with a release that offers exactly that; to leave
 * the kit out of the package would not take it out of the Studio. What cannot be established is refused.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { kitIn } from './kit-media.mjs';

const APPROVALS = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'kit-approvals.json');

/** @typedef {{ id: string, version: string, installation: string | null }} Choice `installation` is the one website it is for, as `describe` names it there; null for any business */
/** A person's word in `kit-approvals.json`, for this version only. One for any business says that the kit has nothing of a single one in it.
 * @typedef {{ kit: string, version: string, installation: string | null, because: string, by: string, on: string }} Approval */
/** @typedef {import('@weerax/schemas').WexKitRelease} Kit */

/** @returns {Promise<Approval[]>} */
export const kitApprovals = async () => JSON.parse(await readFile(APPROVALS, 'utf8'));

/** From the command: `--no-kit`, or `--kit <id>@<version>` with `--for <installation>` where it is for one website. @param {string[]} args @returns {Choice | null} */
export function choiceFrom(args) {
  /** @param {string} name */
  const given = (name) => { const at = args.indexOf(name); return at < 0 ? null : args[at + 1] ?? ''; };
  const [kit, installation] = [given('--kit'), given('--for')];
  assert.ok(args.includes('--no-kit') !== (kit !== null), 'say which kit this business gets: either --kit <id>@<version> or --no-kit');
  if (kit === null) {
    assert.equal(installation, null, '--for goes with --kit');
    return null;
  }
  const [, id, version] = /^([a-z][a-z0-9-]*)@(sha256-[0-9a-f]{64})$/.exec(kit) ?? [];
  assert.ok(id && version, 'name the kit with its version, as the kit.json of the Studio release has it: --kit <id>@sha256-…');
  assert.ok(installation === null || /^[0-9a-f]{32}$/.test(installation), '--for takes the installation that describe gives on the website');
  return { id, version, installation };
}

/** @param {string} text @returns {string[]} the elements of templates that are named in it */
const elementsIn = (text) => [...new Set(text.match(/\bel-[a-z2-7]{16}\b/g))].sort();

/**
 * What the Studio of a release offers to who opens it, or an error when that is not certain.
 * @param {string} folder @returns {Promise<Kit>} without parts and with an empty Foundation where it offers none
 */
async function offeredIn(folder) {
  const kit = await kitIn(folder);
  // A release from before 2 January 2027 has a kit built in as well, and says nothing of it.
  assert.ok(kit, 'this Studio release does not list which kit its Studio offers: use one that does');
  const { files } = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'));
  const scripts = (await Promise.all(Object.keys(files).filter((path) => /\.m?js$/.test(path)).map((path) => readFile(join(folder, path), 'utf8')))).join('\n');
  assert.deepEqual(elementsIn(scripts), elementsIn(JSON.stringify(kit.parts)), 'the templates that this Studio has built in are not those of the kit that its release lists');
  for (const { id, digest } of kit.parts) assert.ok(scripts.includes(digest), `this Studio does not have the version of ${id} that its release lists`);
  assert.ok(kit.parts.length || !/sha256-[0-9a-f]{64}/.test(scripts), 'this Studio knows templates of a kit, and its release lists none');
  return kit;
}

/** @param {Kit} kit */
const isNone = ({ parts, foundation: { contents } }) => !parts.length && Object.values(contents).every((records) => typeof records === 'object' && records !== null && !Object.keys(records).length);

/**
 * The kit that was chosen, or null where none was. Anything else is an error: nothing said, another kit or version than the Studio offers, or no approval.
 * @param {string} folder of the Studio release @param {Choice | null | undefined} choice @param {readonly Approval[]} approvals @returns {Promise<Kit | null>}
 */
export async function chosenKit(folder, choice, approvals) {
  assert.notEqual(choice, undefined, 'say which kit this business gets, or that it gets none');
  const kit = await offeredIn(folder);
  const offers = isNone(kit) ? 'none' : `${kit.id}@${kit.version}`;
  if (!choice) {
    assert.equal(offers, 'none', `no kit was chosen, but the Studio of this release offers ${offers}: use a release without a kit`);
    return null;
  }
  assert.equal(offers, `${choice.id}@${choice.version}`, `${choice.id}@${choice.version} was chosen, but the Studio of this release offers ${offers}`);
  assert.ok(kit.parts.length, `${offers} has no published template`);
  const isSaid = approvals.some(({ kit: id, version, installation, because, by }) => id === choice.id && version === choice.version && installation === choice.installation && because?.trim() && by?.trim());
  assert.ok(isSaid, `${offers} is not approved for ${choice.installation === null ? 'every business' : `the website ${choice.installation}`}: see kit-approvals.json`);
  return kit;
}
