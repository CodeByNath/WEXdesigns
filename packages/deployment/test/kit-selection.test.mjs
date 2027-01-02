import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { WexDeploymentSchema } from '@weerax/schemas';
import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { choiceFrom, kitApprovals } from '../scripts/kit-selection.mjs';
import { mediaOf, png } from './media-client.mjs';
import { openPackages } from './packages.mjs';
import { ofHost, openSite, refused } from './reference-host.mjs';
import { approved, EARLIER, KITTED, makeRelease, NO_FOUNDATION, RELEASE } from './releases.mjs';

/** Two businesses that have nothing to do with each other. Each word is in one kit only. */
const BUSINESS = {
  dance: { words: ['Mira Dance School', 'Barre on Monday', '#a1b2c3'], el: 'a' },
  bakery: { words: ['Old Mill Bakery', 'Rye every day', '#d4e5f6'], el: 'b' },
};
const kitOf = (kit) => {
  const { words: [name, line, colour], el } = BUSINESS[kit];
  const text = (at, words) => ({ id: `el-${el.repeat(15)}${at}`, type: 'text', content: { kind: 'static', text: words }, settings: {}, children: [] });
  return { kit, foundation: { ...NO_FOUNDATION, custom: [{ id: `brand-${kit}`, group: 'base', name: kit, value: colour }] },
    parts: [{ schema: 'wex-template-configuration@2', id: 'header', kind: 'header', roots: [{ id: `el-${el.repeat(15)}4`, type: 'div', settings: {}, children: [text(2, name), text(3, line)] }] }] };
};
const wordsIn = (text) => Object.keys(BUSINESS).filter((kit) => BUSINESS[kit].words.some((word) => text.includes(word)));
const textOf = (files) => Object.values(files).map(String).join('\n');
const STUDIO = fileURLToPath(new URL('../../../apps/web-runtime/public/studio-releases', import.meta.url));
/** Two that will always be in the repository: with QSDC's own Header, listed and not listed. */
const SCUBA = 'wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef';
const UNLISTED = 'wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490';
const pages = { options: { test_pages: {} } };

let one; let make; let done; let root; let dance; let bakery;
before(async () => {
  ({ one, make, done } = await openPackages());
  root = await mkdtemp(join(tmpdir(), 'wex-kits-'));
  const from = async (kit) => {
    const { releaseId, choice } = await makeRelease(join(root, kit), KITTED, kitOf(kit));
    return { releaseRoot: join(root, kit), releaseId, choice, approvals: [approved(choice)] };
  };
  dance = await from('dance');
  bakery = await from('bakery');
});
after(async () => { await done(); await rm(root, { recursive: true, force: true }); });

describe('the kit for each business', { concurrency: 4 }, () => {
test('each of two businesses gets the kit that was chosen for it, and nothing of the other, in the package and in its Studio', async (t) => {
  for (const [kit, from] of Object.entries({ dance, bakery })) {
    const pack = await make(`for-${kit}`, from);
    assert.deepEqual(pack.manifest.selection, { kit: { id: kit, version: from.choice.version }, installation: null });
    assert.deepEqual([pack.manifest.kit.id, wordsIn(textOf(pack.files))], [kit, [kit]]);
    assert.deepEqual((await make(`for-${kit}-again`, from)).files, pack.files);
    const site = await openSite(t, pages);
    assert.equal((await site.run(pack, 'new')).outcome, 'successful');
    const held = await site.options();
    assert.deepEqual([Object.keys(JSON.parse(held.wex_kits).kits), wordsIn(JSON.stringify(held))], [[kit], [kit]]);
    // The Studio that the website opens from now on.
    const offered = await readFile(join(from.releaseRoot, held.host_studio.releaseId, 'assets/studio.js'), 'utf8');
    assert.equal(held.host_studio.manifestDigest, sha384(await readFile(join(from.releaseRoot, held.host_studio.releaseId, 'manifest.json'))));
    assert.deepEqual(wordsIn(offered), [kit]);
    // Its own Foundation and templates are not touched by a kit: it starts with the WEX values, and nothing is published.
    assert.deepEqual([held.host_foundation.record, held.host_header], [one.files['foundation/record.json'], undefined]);
  }
});

test('without a kit there is none: not in the package, not on the website and not in its Studio', async (t) => {
  const site = await openSite(t, pages);
  assert.deepEqual((await site.ask(one, ['describe'])).kit, { kit: null, installation: null });
  await site.run(one, 'new');
  const held = await site.options();
  assert.equal(held.wex_kits, undefined);
  assert.deepEqual(wordsIn(textOf(one.files)), []);
  // To leave it out of the package is not enough while the Studio has it.
  for (const { releaseRoot, releaseId } of [dance, bakery]) await assert.rejects(make('none', { releaseRoot, releaseId, choice: null }), /no kit was chosen, but the Studio of this release offers (dance|bakery)@sha256-/);
});

test('nothing said, another kit, another version, or a release that does not offer it: no package', async () => {
  const wrong = (change, words) => assert.rejects(make('wrong', { ...dance, ...change }), words);
  await wrong({ choice: undefined }, /say which kit this business gets, or that it gets none/);
  await wrong({ choice: bakery.choice, approvals: [approved(bakery.choice)] }, /bakery@\S+ was chosen, but the Studio of this release offers dance@/);
  const other = { ...dance.choice, version: `sha256-${'0'.repeat(64)}` };
  await wrong({ choice: other, approvals: [approved(other)] }, /was chosen, but the Studio of this release offers dance@/);
  await wrong({ releaseId: `wex-studio-v1-${'9'.repeat(40)}` }, /ENOENT/);
  const bare = await makeRelease(join(root, 'bare'), RELEASE);
  await wrong({ releaseRoot: bare.root, releaseId: RELEASE }, /was chosen, but the Studio of this release offers none/);
  // Nobody asks for the one that stands for none.
  await wrong({ releaseRoot: bare.root, releaseId: RELEASE, choice: bare.choice, approvals: [approved(bare.choice)] }, /offers none/);
  assert.deepEqual((await readdir(join(one.folder, '..'))).filter((name) => name.startsWith('wrong')), []);
});

test('a Studio of which it is not certain what it offers is for nobody', async () => {
  const from = async (name, of) => ({ releaseRoot: (await makeRelease(join(root, name), EARLIER, of)).root, releaseId: EARLIER });
  const { parts, foundation } = kitOf('dance');
  for (const [name, of, words] of [
    ['unlisted', { ...kitOf('dance'), lists: false }, /does not list which kit its Studio offers/],
    ['hidden', { built: parts }, /built in are not those of the kit that its release lists/],
    ['other', { ...kitOf('dance'), built: kitOf('bakery').parts }, /built in are not those/],
    ['older', { ...kitOf('dance'), built: parts.map((part) => ({ ...part, name: 'Before' })) }, /does not have the version of header/],
  ]) for (const choice of [null, dance.choice]) await assert.rejects(make(name, { ...await from(name, of), choice, approvals: [approved(dance.choice)] }), words, name);
  // Colours alone are of a business too.
  await assert.rejects(make('colours', { ...await from('colours', { kit: 'dance', foundation }), choice: null }), /no kit was chosen, but/);
});

test('a kit needs a person\'s word for that version, and one for a single website is good there only', async (t) => {
  const no = (approvals, choice = dance.choice) => assert.rejects(make('unapproved', { ...dance, choice, approvals }), /is not approved for/);
  const word = approved(dance.choice);
  await no([]);
  for (const change of [{ kit: 'bakery' }, { version: bakery.choice.version }, { because: ' ' }, { by: '' }, { installation: 'a'.repeat(32) }]) await no([{ ...word, ...change }]);
  const [site, other] = [await openSite(t, pages), await openSite(t, pages)];
  const { installation } = (await site.ask(one, ['describe'])).target;
  const choice = { ...dance.choice, installation };
  // Neither stands for the other.
  await no([word], choice);
  const own = await make('own', { ...dance, choice, approvals: [approved(choice)] });
  assert.deepEqual(own.manifest.selection.installation, installation);
  assert.match((await other.ask(own, ['describe'])).refusals.join(), /approved for another website/);
  for (const action of ['new', 'connect', 'update']) await refused(other, () => other.run(own, action), /approved for another website\. Nothing was changed/);
  const held = await other.options();
  assert.deepEqual([held.wex_kits, held.wex_media_code, wordsIn(JSON.stringify(held))], [undefined, undefined, []]);
  assert.equal((await site.run(own, 'new')).outcome, 'successful');
});

test('a package that says another kit than it has, or nothing, is refused by the website also when its digest was approved', async (t) => {
  const pack = await make('said', dance);
  const change = async (from, name, edit, more = {}) => {
    const folder = join(root, `changed-${name}`);
    await cp(from.folder, folder, { recursive: true });
    const manifest = structuredClone(from.manifest);
    for (const [path, text] of Object.entries(more)) { await writeFile(join(folder, path), text); manifest.files[path] = sha384(text); }
    edit(manifest);
    const text = JSON.stringify(manifest);
    await writeFile(join(folder, 'manifest.json'), text);
    return { folder, manifest, digest: sha384(text) };
  };
  const site = await openSite(t, pages);
  for (const [name, edit, words, more] of [
    ['silent', (all) => { delete all.selection; }, /does not say which kit was chosen/],
    ['half', (all) => { delete all.selection.installation; }, /does not say which kit/],
    ['none', (all) => { all.selection.kit = null; }, /not the one that was chosen/],
    ['other', (all) => { all.selection.kit = { id: 'bakery', version: bakery.choice.version }; }, /not the one that was chosen/],
    ['older', (all) => { all.selection.kit.version = `sha256-${'0'.repeat(64)}`; }, /not the one that was chosen/],
    ['stray', () => {}, /not the one that was chosen/, { 'kit/parts/footer.json': '{}' }],
    ['left', (all) => { delete all.kit; all.selection.kit = null; }, /not the one that was chosen/],
  ]) {
    const bad = await change(pack, name, edit, more);
    assert.equal(WexDeploymentSchema.safeParse(bad.manifest).success, false, name);
    await refused(site, () => site.run(bad, 'new'), words);
  }
  // Changed without a new digest, nothing of it is run at all.
  await writeFile(join(root, 'changed-none', 'manifest.json'), JSON.stringify(pack.manifest).replace('dance', 'dunce'));
  await refused(site, () => site.ask({ folder: join(root, 'changed-none'), digest: pack.digest }, ['describe']), /not the approved package/);
  assert.equal((await site.options()).wex_kits, undefined);
  assert.equal(WexDeploymentSchema.safeParse(pack.manifest).success, true);
  assert.equal(WexDeploymentSchema.safeParse({ ...one.manifest, selection: { kit: null, installation: 'a'.repeat(32) } }).success, false);
});

test('what a business made stays through an update to another choice, a refused one and a rollback', async (t) => {
  const site = await openSite(t, pages);
  await site.run(await make('first', dance), 'new');
  const media = mediaOf(site.address);
  const { asset } = await media.add('own.png', png(7, 7));
  await site.set({ host_foundation: { record: 'its own', website: 'its own' }, host_settings: { 'admin-bar': true, 'page-title': true, 'exit-link': true }, host_header: { html: '<p>its own</p>', css: '' } });
  const held = await site.options();
  const own = ({ host_foundation, host_settings, host_header }) => ({ host_foundation, host_settings, host_header });

  const elsewhere = { ...bakery.choice, installation: 'f'.repeat(32) };
  await refused(site, async () => site.run(await make('elsewhere', { ...bakery, choice: elsewhere, approvals: [approved(elsewhere)], version: '1.1.0' }), 'update'), /approved for another website/);
  assert.deepEqual(await site.options(), held);

  const none = await make('none-now', { version: '1.2.0' });
  assert.equal((await site.run(none, 'update')).outcome, 'successful');
  const then = await site.options();
  assert.equal(then.host_studio.releaseId, RELEASE);
  // What came before is still known, for comparing (ADR 0052).
  assert.deepEqual([own(then), then.wex_kits], [own(held), held.wex_kits]);
  await site.run(none, 'rollback');
  assert.deepEqual(ofHost(await site.options()), ofHost(held));
  assert.deepEqual([own(await site.options()), (await media.get(`assets/${asset.id}`)).asset.id], [own(held), asset.id]);
});

test('going back is never refused for the kit', async (t) => {
  const site = await openSite(t, pages);
  const { installation } = (await site.ask(one, ['describe'])).target;
  const choice = { ...dance.choice, installation };
  const own = await make('going-back', { ...dance, choice, approvals: [approved(choice)], version: '1.1.0' });
  await site.run(one, 'new');
  const held = ofHost(await site.options());
  for (const action of ['rollback', 'recover']) {
    await site.run(own, 'update');
    await site.run(own, action);
    assert.equal((await site.options()).host_studio.releaseId, held.host_studio.releaseId, action);
  }
});

test('the scuba kit as it was released goes to nobody without a word for it, and the release before it to nobody', async (t) => {
  const { id, version } = JSON.parse(await readFile(join(STUDIO, SCUBA, 'kit.json'), 'utf8'));
  const choice = { id, version, installation: null };
  const scuba = { releaseRoot: STUDIO, releaseId: SCUBA };
  await assert.rejects(make('scuba', { ...scuba, choice: null }), /no kit was chosen, but the Studio of this release offers scuba@/);
  await assert.rejects(make('scuba', { ...scuba, choice, approvals: await kitApprovals() }), /is not approved for every business/);
  await assert.rejects(make('unlisted', { releaseRoot: STUDIO, releaseId: UNLISTED, choice: null }), /does not list which kit/);
  // For the one business that it is of, it is whole, and refused everywhere else.
  const [site, other] = [await openSite(t, pages), await openSite(t, pages)];
  const own = { ...choice, installation: (await site.ask(one, ['describe'])).target.installation };
  const pack = await make('scuba', { ...scuba, choice: own, approvals: [approved(own)] });
  assert.match(pack.files['kit/parts/header.json'], /QUEENSLAND/);
  await refused(other, () => other.run(pack, 'new'), /approved for another website/);
  assert.equal((await site.run(pack, 'new')).outcome, 'successful');
});

test('the command asks for one of the two', () => {
  const version = dance.choice.version;
  assert.equal(choiceFrom(['--no-kit']), null);
  assert.deepEqual(choiceFrom(['--kit', `dance@${version}`]), { id: 'dance', version, installation: null });
  assert.deepEqual(choiceFrom(['--kit', `dance@${version}`, '--for', 'a'.repeat(32)]).installation, 'a'.repeat(32));
  for (const args of [[], ['--no-kit', '--kit', `dance@${version}`], ['--kit'], ['--kit', 'dance'], ['--kit', `../dance@${version}`], ['--no-kit', '--for', 'a'.repeat(32)], ['--kit', `dance@${version}`, '--for'], ['--kit', `dance@${version}`, '--for', 'all']]) assert.throws(() => choiceFrom(args), undefined, args.join(' '));
  const script = fileURLToPath(new URL('../scripts/deployment-package.mjs', import.meta.url));
  assert.throws(() => execFileSync('node', [script, '--release', SCUBA], { stdio: 'pipe' }), /say which kit this business gets/);
});
});
