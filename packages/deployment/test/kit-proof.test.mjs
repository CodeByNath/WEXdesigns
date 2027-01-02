/** The proof of what a Studio offers, on Studios that are really built, with a kit and without, and on the same ones changed (ADR 0052). */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { kitRelease } from '../../../apps/web-runtime/studio-workspace/kit-release.mjs';
import { hydrateReleaseManifest, proveStudioRelease, rebuildStudioRelease, verifyReleaseDirectory } from '../../../tooling/scripts/studio-release.mjs';
import { kitApprovals } from '../scripts/kit-selection.mjs';
import { openPackages } from './packages.mjs';
import { openSite, refused } from './reference-host.mjs';
import { approved } from './releases.mjs';

const runtime = fileURLToPath(new URL('../../../apps/web-runtime', import.meta.url));
const STUDIO = join(runtime, 'public/studio-releases');
/** With QSDC's own Header; it will always be in the repository. */
const RELEASED = 'wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef';
const pages = { options: { test_pages: {} } };
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));

let root; let one; let make; let done; let scuba; let none; let made = 0;
/** A build of this very source, as a release. */
async function built(kit, digit) {
  const sourceSha = digit.repeat(40); const releaseId = `wex-studio-v1-${sourceSha}`;
  const folder = join(root, kit, releaseId);
  await promisify(execFile)(join(runtime, 'node_modules/.bin/vite'), ['build', '--config', 'vite.studio-host.config.ts', '--outDir', folder, '--logLevel', 'error'], { cwd: runtime, env: { ...process.env, WEX_STUDIO_ASSET_VERSION: releaseId, WEX_STUDIO_KIT: kit } });
  await hydrateReleaseManifest(folder, { releaseId, sourceSha });
  const manifest = await verifyReleaseDirectory(folder);
  const { id, version } = await json(join(folder, 'kit.json'));
  // No commit has this source yet: what was built stands for building it again.
  const from = { releaseRoot: join(root, kit), releaseId, prove: (at, name) => proveStudioRelease(at, name, async () => manifest) };
  return { folder, releaseId, sourceSha, from, choice: { id, version, installation: null } };
}
/** The same release with files changed, and every digest of it right again. `edit` gets the contents by path. */
async function changed({ folder, releaseId, sourceSha, from }, edit) {
  const releaseRoot = join(root, `changed-${++made}`); const to = join(releaseRoot, releaseId);
  await cp(folder, to, { recursive: true });
  const { entry, styles, version } = await json(join(to, 'manifest.json'));
  const files = { entry: await readFile(join(to, entry), 'utf8'), kit: await json(join(to, 'kit.json')) };
  await edit(files);
  await writeFile(join(to, entry), files.entry);
  if (files.kit) await writeFile(join(to, 'kit.json'), `${JSON.stringify(files.kit)}\n`); else await rm(join(to, 'kit.json'));
  if (files.extra) await writeFile(join(to, 'assets/extra.js'), files.extra);
  await writeFile(join(to, 'manifest.json'), JSON.stringify({ entry, styles, version }));
  await hydrateReleaseManifest(to, { releaseId, sourceSha });
  return { ...from, releaseRoot };
}
const KIT = /JSON\.parse\(`(\{"wexKit":(?:[^`\\]|\\.)*)`\)/;
/** What a script has of a kit, changed. */
const inScript = (edit) => (files) => {
  const text = files.entry.match(KIT)[1];
  // As the script itself would read it.
  const has = JSON.parse(new Function(`return \`${text}\``)());
  edit(has);
  files.entry = files.entry.replace(KIT, () => `JSON.parse(${JSON.stringify(JSON.stringify(has))})`);
};

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'wex-proof-'));
  [{ one, make, done }, scuba, none] = await Promise.all([openPackages(), built('scuba', '7'), built('none', '8')]);
});
after(async () => { await done(); await rm(root, { recursive: true, force: true }); });

describe('what a Studio offers is proven', { concurrency: 4 }, () => {
test('a Studio built without a kit is for any business, with nothing of one in the package', async (t) => {
  const pack = await make('none', { ...none.from, choice: null });
  assert.deepEqual([pack.manifest.selection, pack.manifest.kit], [{ kit: null, installation: null }, undefined]);
  assert.doesNotMatch(Object.values(pack.files).map(String).join('\n'), /QUEENSLAND|scuba|PADI/i);
  const site = await openSite(t, pages);
  assert.equal((await site.run(pack, 'new')).outcome, 'successful');
  await assert.rejects(make('none', { ...none.from, choice: scuba.choice, approvals: [approved(scuba.choice)] }), /was chosen, but the Studio of this release offers none/);
});

test('a Studio built with the scuba kit goes only to the website that a person said, and is whole there', async (t) => {
  const { from, choice } = scuba;
  await assert.rejects(make('scuba', { ...from, choice: null }), /no kit was chosen, but the Studio of this release offers scuba@/);
  await assert.rejects(make('scuba', { ...from, choice, approvals: await kitApprovals() }), /is not approved for every business/);
  const [site, other] = [await openSite(t, pages), await openSite(t, pages)];
  const own = { ...choice, installation: (await site.ask(one, ['describe'])).target.installation };
  const pack = await make('scuba', { ...from, choice: own, approvals: [approved(own)] });
  assert.match(pack.files['kit/parts/header.json'], /QUEENSLAND/);
  await refused(other, () => other.run(pack, 'new'), /approved for another website/);
  assert.equal((await site.run(pack, 'new')).outcome, 'successful');
});

test('a Studio with anything else built in than its release lists is for nobody, also when all its digests are right', async () => {
  const { choice } = scuba;
  const { parts } = await json(join(scuba.folder, 'kit.json'));
  const hidden = `;globalThis.more=${JSON.stringify(parts[0].template)};`;
  const other = (text) => text.replace('QUEENSLAND', 'ANOTHER PLACE');
  for (const [name, of, edit, words] of [
    ['a kit, listed as none', scuba, async (files) => { files.kit = await json(join(none.folder, 'kit.json')); }, /is not the one that its release lists/],
    ['none, listed as a kit', none, async (files) => { files.kit = await json(join(scuba.folder, 'kit.json')); }, /is not the one that its release lists/],
    ['the same elements and digests with other words', scuba, inScript((has) => { has.templates = JSON.parse(other(JSON.stringify(has.templates))); }), /is not the one that its release lists/],
    ['a template more', scuba, inScript((has) => { has.templates.push({ ...has.templates[0], id: 'footer', kind: 'footer' }); }), /is not the one/],
    ['a template less', scuba, inScript((has) => { has.templates = []; }), /is not the one/],
    ['another colour', scuba, inScript((has) => { has.foundation.custom[0].value = '#123456'; }), /is not the one/],
    ['a colour that is not listed', none, inScript((has) => { has.foundation.colours.accent = '#123456'; }), /is not the one/],
    ['another version said', scuba, inScript((has) => { has.wexKit.version = none.choice.version; }), /is not the one/],
    ['another kit said', scuba, inScript((has) => { has.wexKit.id = 'bakery'; }), /is not the one/],
    ['versions without its own', scuba, inScript((has) => { has.versions.header = []; }), /not whole: the versions of its templates/],
    ['versions of a template it has not', none, inScript((has) => { has.versions.header = [parts[0].digest]; }), /not whole: the versions of its templates/],
    ['colours of a business in the versions only', none, inScript((has) => { has.foundationVersions.colours.accent = ['#123456']; }), /not whole: it has colours/],
    ['versions of the Foundation without its own', scuba, inScript((has) => { has.foundationVersions.custom = {}; }), /not whole: the versions of its Foundation/],
    ['places for a template it has not', none, inScript((has) => { has.conditions.header = [{ rule: 'include', place: 'site' }]; }), /not whole: it says where/],
    ['a template beside the kit', none, (files) => { files.entry += hidden; }, /has templates built in beside its kit/],
    ['a template in another script', none, (files) => { files.extra = hidden; }, /extra\.js of this Studio has templates built in/],
    ['two kits', none, async (files) => { files.extra = (await readFile(join(scuba.folder, (await json(join(scuba.folder, 'manifest.json'))).entry), 'utf8')).match(KIT)[0]; }, /more than one kit/],
    ['no proof', scuba, (files) => { files.entry = files.entry.replace('{"wexKit":', '{"kit":'); }, /cannot prove which kit/],
    ['a proof in a remark only', none, (files) => { files.entry = `/* ${files.entry.match(KIT)[0]} */${files.entry.replace(KIT, 'globalThis.kit')}`; }, /cannot prove which kit/],
    ['no list', scuba, (files) => { files.kit = null; }, /does not list which kit/],
  ]) {
    const from = await changed(of, edit);
    await assert.rejects(make('changed', { ...from, choice: of === none ? null : choice, approvals: [approved(choice)] }), words, name);
  }
});

test('what no such look would find is found as the release is not what its commit makes', async () => {
  const { choice } = scuba;
  for (const [of, each, edit] of [
    [none, null, (files) => { files.entry += ';globalThis.more=atob("UUxEIFNjdWJh");'; }],
    [none, null, (files) => { files.extra = 'globalThis.colour="#ff2781"'; }],
    [scuba, choice, inScript((has) => { has.conditions = {}; })],
    [scuba, choice, inScript((has) => { has.versions.header.push(`sha256-${'0'.repeat(64)}`); })],
  ]) await assert.rejects(make('changed', { ...await changed(of, edit), choice: each, approvals: [approved(choice)] }), /is not what its commit makes with/);
  // A whole kit, listed and built in alike, that its commit does not have.
  const swapped = await changed(none, async (files) => {
    const kit = await kitRelease('bakery', [], { colours: { accent: '#d4e5f6' }, custom: [], settings: {} });
    files.kit = kit;
    inScript((has) => { Object.assign(has, { wexKit: { id: kit.id, version: kit.version }, foundation: kit.foundation.contents, foundationVersions: { colours: { accent: ['#d4e5f6'] }, custom: {}, settings: {} } }); })(files);
  });
  await assert.rejects(make('changed', { ...swapped, choice: null }), /no kit was chosen, but the Studio of this release offers bakery@/);
});

test('a real release is exactly what its commit makes, and one with a single byte more is not', async () => {
  const release = join(STUDIO, RELEASED);
  const { sourceSha } = await json(join(release, 'manifest.json'));
  const again = await rebuildStudioRelease(sourceSha, 'scuba');
  await proveStudioRelease(release, 'scuba', async () => again);
  const { releaseRoot } = await changed({ folder: release, releaseId: RELEASED, sourceSha, from: {} }, (files) => { files.entry += ' '; });
  await verifyReleaseDirectory(join(releaseRoot, RELEASED));
  await assert.rejects(proveStudioRelease(join(releaseRoot, RELEASED), 'scuba', async () => again), /is not what its commit makes with the kit scuba/);
  await assert.rejects(rebuildStudioRelease('0'.repeat(40), 'none'), /git exited/);
  assert.deepEqual((await readdir(tmpdir())).filter((name) => name.startsWith('wex-release-')), []);
});
});
