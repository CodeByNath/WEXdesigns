import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { WexDeploymentSchema } from '@weerax/schemas';
import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { sentMediaFrom } from '../../../apps/web-runtime/src/admin-station-template-sent-media.js';
import { sameTemplate, templateDigest } from '../../../apps/web-runtime/src/admin-station-template-versions.js';
import { kitRelease } from '../../../apps/web-runtime/studio-workspace/kit-release.mjs';
import { allowKitMedia, kitIn, kitMedia } from '../scripts/kit-media.mjs';
import { mediaOf, png } from './media-client.mjs';
import { openPackages, pointer } from './packages.mjs';
import { openSite, refused } from './reference-host.mjs';

const releases = fileURLToPath(new URL('../../../apps/web-runtime/public/studio-releases', import.meta.url));
const SPACE = `ms-${'w'.repeat(16)}`;
const id = (letter) => `md-${letter.repeat(16)}`;
const addressOf = (letter) => `https://media.wex.invalid/wex-media/${SPACE}/${id(letter)}.png`;
const pictures = { a: png(20, 10), b: png(30, 10), c: png(40, 10), d: png(50, 10) };

/** The WEX Studio's library on a computer, with a word for each of its files. */
async function studio(change = {}) {
  const folder = await mkdtemp(join(tmpdir(), 'wex-studio-media-'));
  await mkdir(join(folder, 'private', SPACE, 'files'), { recursive: true });
  const assets = {};
  for (const [letter, bytes] of Object.entries(pictures)) {
    assets[id(letter)] = { id: id(letter), name: `Ray ${letter}.png`, alt: `Ray ${letter}`, note: 'Only for WEX', by: 'owner@wex', type: 'image/png', size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), public: true, binned: null, ...change[letter] };
    await writeFile(join(folder, 'private', SPACE, 'files', id(letter)), bytes);
  }
  await writeFile(join(folder, 'space'), SPACE);
  await writeFile(join(folder, 'private', SPACE, 'registry.json'), JSON.stringify({ schema: 'wex-media-registry@1', space: SPACE, folders: {}, assets }));
  for (const letter of ['a', 'b', 'c']) await allowKitMedia(id(letter), { terms: 'Own photo, for every WEX business', by: 'The Owner' }, folder);
  return folder;
}
const el = (kind, at) => `el-${kind}${'2'.repeat(15 - kind.length)}${at + 2}`;
/** A part as the WEX Studio publishes it: a text, a colour, and a picture with a link to itself for each letter. */
const part = (kind, text, colour, letters = []) => ({
  schema: 'wex-template-configuration@2', id: kind, kind, roots: [{ id: el(kind, 4), type: 'div', settings: {}, children: [
    { id: el(kind, 3), type: 'text', content: { kind: 'static', text }, settings: { all: { 'text-colour': colour } }, children: [] },
    ...letters.map((letter, at) => ({ id: el(kind, at), type: 'image', content: { kind: 'static', image: { src: addressOf(letter), alt: `Ray ${letter}` } }, link: addressOf(letter), settings: {}, children: [] })),
  ] }],
});
/** A Studio release with such a kit. `named` is what its script names, where that is something else. */
async function releaseWith(root, parts, named = parts) {
  const folder = join(root, pointer.releaseId);
  await cp(join(releases, pointer.releaseId), folder, { recursive: true });
  const manifest = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'));
  const text = `${await readFile(join(folder, manifest.entry), 'utf8')}\n//${JSON.stringify(named)}`;
  const kit = JSON.stringify(await kitRelease('scuba', parts, { colours: {}, custom: [], settings: {} }));
  await writeFile(join(folder, 'kit.json'), kit);
  manifest.files['kit.json'] = sha384(kit);
  await writeFile(join(folder, manifest.entry), text);
  manifest.files[manifest.entry] = sha384(text);
  await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest));
  return root;
}
const parts = async (site) => (await readdir(site.privately, { recursive: true })).filter((name) => /aside-|ready-|\/files\/md-/.test(name));

const first = [part('header', 'Dive with us', 'navy', ['a', 'b', 'a']), part('footer', 'Since 1987', 'navy')];
const second = [part('header', 'Dive with us', 'teal', ['a', 'b', 'c']), part('footer', 'Since 1987', 'teal')];
let one; let kitted; let more; let make; let done; let root; let kitFolder;
before(async () => {
  ({ one, make, done } = await openPackages());
  root = await mkdtemp(join(tmpdir(), 'wex-releases-'));
  kitFolder = await studio();
  kitted = await make('kitted', { releaseRoot: await releaseWith(join(root, '1'), first), kitFolder, version: '1.1.0' });
  more = await make('more', { releaseRoot: await releaseWith(join(root, '2'), second), kitFolder, version: '1.2.0' });
});
after(async () => { await done(); await rm(root, { recursive: true, force: true }); await rm(kitFolder, { recursive: true, force: true }); });
const pages = { options: { test_pages: {} } };

describe('a kit with its files', { concurrency: 4 }, () => {
test('a package has exactly the files that its Studio release names, with what allows them, and nothing else of the WEX Studio', async () => {
  assert.deepEqual((await kitIn(join(root, '1', pointer.releaseId))).parts.map(({ id: name, media }) => [name, media]), [['header', [addressOf('a'), addressOf('b')]], ['footer', []]]);
  assert.equal(WexDeploymentSchema.safeParse(kitted.manifest).success, true);
  assert.deepEqual(kitted.manifest.kit.files[0], { address: addressOf('a'), path: `kit/files/${id('a')}`, type: 'image/png', size: pictures.a.length, sha256: createHash('sha256').update(pictures.a).digest('hex'), name: 'Ray a.png', alt: 'Ray a', terms: 'Own photo, for every WEX business' });
  assert.deepEqual(Object.keys(kitted.files).filter((path) => path.startsWith('kit/')), [`kit/files/${id('a')}`, `kit/files/${id('b')}`, 'kit/parts/header.json', 'kit/parts/footer.json', 'kit/foundation.json']);
  assert.doesNotMatch(kitted.files['manifest.json'], /Only for WEX|owner@wex|The Owner/);
  assert.equal(one.manifest.kit, undefined);
  // The same once more is the same package.
  assert.equal((await make('again', { releaseRoot: join(root, '1'), kitFolder, version: '1.1.0' })).digest, kitted.digest);
});

test('no package is made of a release whose kit is not what it lists, and none of a part without a file it needs', async () => {
  const other = await releaseWith(join(root, '3'), first, second);
  await assert.rejects(make('other', { releaseRoot: other, kitFolder }), /are not those of the kit it lists/);
  const file = join(await releaseWith(join(root, '4'), first), pointer.releaseId, 'kit.json');
  await writeFile(file, (await readFile(file, 'utf8')).replace('Since 1987', 'Since 1988'));
  await assert.rejects(kitIn(join(root, '4', pointer.releaseId)), /is not what it says/);
  const less = structuredClone(kitted.manifest);
  less.kit.files.pop();
  assert.equal(WexDeploymentSchema.safeParse(less).success, false);
});

test('no package is made with a file that is private, binned, of another library, changed, or that nobody allowed', async (t) => {
  const folder = await studio({ b: { public: false }, c: { binned: '2027-01-01T00:00:00Z' } });
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const [address, words] of [[addressOf('b'), /Ray b\.png is private/], [addressOf('c'), /in the Bin/], [addressOf('d'), /Ray d\.png .* has no permission/], [addressOf('e'), /no longer in the media library/], [addressOf('a').replace(SPACE, `ms-${'x'.repeat(16)}`), /another media library/]]) {
    await assert.rejects(kitMedia([addressOf('a'), address], folder), words);
  }
  const file = join(folder, 'permissions.json');
  const word = JSON.parse(await readFile(file, 'utf8'));
  word.files[id('a')].sha256 = '0'.repeat(64);
  await writeFile(file, JSON.stringify(word));
  await assert.rejects(kitMedia([addressOf('a')], folder), /for other contents/);
  await allowKitMedia(id('a'), { terms: 'Own photo', by: 'The Owner' }, folder);
  await writeFile(join(folder, 'private', SPACE, 'files', id('a')), pictures.b);
  await assert.rejects(kitMedia([addressOf('a')], folder), /is not the file that was added/);
  await assert.rejects(allowKitMedia(id('a'), { terms: ' ', by: 'x' }, folder), /say what allows it/);
  await assert.rejects(make('none', { releaseRoot: join(root, '1'), kitFolder: join(folder, 'nothing') }), /no media library of the WEX Studio/);
});

test('a business gets them in its own library, private, under its own ids, and its published page shows them', async (t) => {
  const site = await openSite(t, pages);
  const said = await site.run(kitted, 'new');
  assert.deepEqual([said.outcome, said.media.kit], ['successful', 2]);
  const media = mediaOf(site.address);
  const { kit } = await media.get('');
  const { assets } = await media.get('assets');
  assert.deepEqual(Object.keys(kit).sort(), [addressOf('a'), addressOf('b')]);
  assert.deepEqual(assets.map(({ name, alt, public: is, note, by }) => [name, alt, is, note, by]).sort(), ['a', 'b'].map((each) => [`Ray ${each}.png`, `Ray ${each}`, false, 'Came with the kit. Own photo, for every WEX business', 'wex-kit']));
  const own = kit[addressOf('a')];
  assert.ok(own.startsWith(`${site.address}/wp-content/uploads/wex-media/`) && !own.includes(id('a')) && !own.includes(SPACE));
  assert.equal((await fetch(own)).status, 404);
  assert.equal((await site.store('Header (saved)', own)).done, true);
  assert.equal((await fetch(own)).status, 404);
  assert.equal((await site.store('Header', own)).done, true);
  assert.deepEqual(Buffer.from(await (await fetch(own)).arrayBuffer()), pictures.a);
  assert.equal((await fetch(kit[addressOf('b')])).status, 404);
  // A name of the WEX Studio is no file of the business, should anything still have it.
  assert.equal((await site.store('Footer', addressOf('a'))).status, 409);
  // Another business has its own.
  const other = await openSite(t, pages);
  await other.run(kitted, 'new');
  assert.notEqual((await mediaOf(other.address).get('')).kit[addressOf('a')].slice(-40), own.slice(-40));
});

test('again and later only what is new comes, and what the business did with the others stays, through a rollback too', async (t) => {
  const site = await openSite(t, pages);
  await site.run(kitted, 'new');
  const media = mediaOf(site.address);
  const [a, b] = ['a', 'b'].map((letter) => async () => (await media.get('assets', { words: `ray ${letter}` })).assets[0]);
  const own = (await media.add('own.png', png(7, 7))).asset;
  const first = await a();
  await media.post(`assets/${first.id}`, { revision: first.revision, name: 'Our ray', alt: 'Ours' });
  await media.post(`assets/${(await b()).id}/bin`);
  const before = (await media.get('')).kit;
  assert.equal((await site.run(kitted, 'new')).result, 'nothing to do');
  assert.deepEqual((await media.get('')).kit, before);
  assert.equal((await site.run(more, 'update')).media.kit, 3);
  const { kit } = await media.get('');
  assert.deepEqual([kit[addressOf('a')], kit[addressOf('b')], Object.keys(kit).length], [before[addressOf('a')], before[addressOf('b')], 3]);
  const now = (await media.get(`assets/${first.id}`)).asset;
  assert.deepEqual([now.name, now.alt], ['Our ray.png', 'Ours']);
  assert.equal((await media.get('assets', { bin: '1' })).total, 1);
  const files = await parts(site);
  await site.run(more, 'rollback');
  assert.deepEqual([await parts(site), (await media.get('')).kit, (await media.get(`assets/${own.id}`)).asset.id], [files, kit, own.id]);
  // Deleted for good it comes back with the same order, as the kit cannot be shown without it.
  await media.post(`assets/${(await media.get('assets', { bin: '1' })).assets[0].id}/delete`);
  assert.equal(Object.keys((await media.get('')).kit).length, 2);
  await site.run(kitted, 'new');
  assert.equal(Object.keys((await media.get('')).kit).length, 3);
});

test('what came first stays on the website, so that later WEX\'s changes and the business\'s can be told apart', async (t) => {
  const site = await openSite(t, pages);
  await site.run(kitted, 'new');
  const record = async () => JSON.parse((await site.options()).wex_kits).kits.scuba;
  const media = mediaOf(site.address);
  const sent = async () => sentMediaFrom(Object.fromEntries(Object.entries((await media.get('')).kit).map(([address, own]) => [address, own.replace('http:', 'https:')])));
  const then = await record();
  assert.deepEqual([then.versions.length, then.versions[0].version, then.versions[0].studio], [1, kitted.manifest.kit.version, pointer.releaseId]);
  for (const each of first) {
    const [only] = then.parts[each.id];
    assert.deepEqual(JSON.parse(only.template), each);
    assert.equal(await templateDigest(JSON.parse(only.template)), only.digest);
  }
  // The business takes both and changes a word of its Header; its copy has its own files and the kit's identities.
  const [header, footer] = first.map((await sent()).arrived);
  header.roots[0].children[0].content.text = 'Dive with Nath';
  assert.doesNotMatch(JSON.stringify(header), /invalid|md-aaaa/);
  // The same again, and a later kit: nothing that is there changes.
  const text = (await site.options()).wex_kits;
  await site.run(kitted, 'new');
  assert.equal((await site.options()).wex_kits, text);
  await site.run(more, 'update');
  const now = await record();
  assert.deepEqual([now.versions.length, now.versions[0], now.parts.header[0], now.parts.footer[0]], [2, then.versions[0], then.parts.header[0], then.parts.footer[0]]);
  // All three of each part, with nothing asked of WEX.
  const [base, upstream] = now.parts.header.map(({ template }) => JSON.parse(template));
  const local = (await sent()).asSent(header);
  const at = (template) => [template.roots[0].children[0].content.text, template.roots[0].children[0].settings.all['text-colour']];
  assert.deepEqual([at(base), at(local), at(upstream)], [['Dive with us', 'navy'], ['Dive with Nath', 'navy'], ['Dive with us', 'teal']]);
  assert.deepEqual(local.roots[0].children.slice(1), base.roots[0].children.slice(1));
  assert.equal(sameTemplate((await sent()).asSent(footer), JSON.parse(now.parts.footer[0].template)), true);
  // One part by itself has all that it needs here.
  const { kit } = await media.get('');
  assert.ok(now.parts.header[1].media.every((address) => kit[address]));
  await site.run(more, 'rollback');
  assert.deepEqual(await record(), now);
  // Another business begins with the same versions, and files of its own.
  const other = await openSite(t, pages);
  await other.run(kitted, 'new');
  assert.deepEqual(JSON.parse((await other.options()).wex_kits).kits.scuba.parts, then.parts);
  assert.ok(Object.values((await mediaOf(other.address).get('')).kit).every((own) => !Object.values(kit).includes(own)));
});

test('a record that cannot be read is not written over', async (t) => {
  const site = await openSite(t, pages);
  await site.run(kitted, 'new');
  await site.set({ wex_kits: '{"half":' });
  await refused(site, () => site.run(more, 'update'), /record of the kits.*cannot be read.*Nothing was changed/);
  assert.equal((await site.options()).wex_kits, '{"half":');
});

test('a file that is missing, changed or added on the way stops the order before anything is changed', async (t) => {
  const site = await openSite(t, pages);
  const file = join(kitted.folder.replace(/kitted$/, 'touched'), 'kit/files', id('b'));
  await cp(kitted.folder, join(kitted.folder, '../touched'), { recursive: true });
  const touched = { ...kitted, folder: join(kitted.folder, '../touched') };
  for (const change of [() => writeFile(file, pictures.c), () => unlink(file), async () => { await writeFile(file, pictures.b); await writeFile(`${file}x`, 'more'); }]) {
    await change();
    await refused(site, () => site.ask(touched, ['describe']), /not what its manifest says/);
  }
  assert.equal((await site.options()).wex_media_space, undefined);
  // Changed after it was checked: what is used is looked at once more.
  const php = `define('ABSPATH', '/'); require '${fileURLToPath(new URL('../host/Package.php', import.meta.url))}';
    $p = new WEX\\Deployment\\Package('x', json_decode(file_get_contents('${touched.folder}/manifest.json'), true), [], '${touched.folder}');
    foreach (['${id('a')}', '${id('b')}'] as $i) { try { $p->bring("kit/files/$i", '${touched.folder}/to'); echo 'ok '; } catch (RuntimeException $e) { echo $e->getMessage(); } }`;
  await writeFile(file, pictures.c);
  assert.match(execFileSync('php', ['-r', php]).toString(), /^ok kit\/files\/md-b+ of this package is not what/);
});

test('files that are not what the manifest says of them come all or not at all, and the website is as it was', async (t) => {
  for (const [change, words] of [[{ type: 'image/webp' }, /not what it is said to be/], [{ sha256: '0'.repeat(64) }, /did not arrive as it was sent/], [{ size: 5 }, /did not arrive/], [{ terms: ' ' }, /may not give away/], [{ address: 'https://elsewhere.example/a.png' }, /does not name rightly/]]) {
    const folder = join(kitted.folder, `../wrong-${Math.random()}`);
    await cp(kitted.folder, folder, { recursive: true });
    const manifest = JSON.parse(kitted.files['manifest.json']);
    Object.assign(manifest.kit.files[1], change);
    const text = JSON.stringify(manifest);
    await writeFile(join(folder, 'manifest.json'), text);
    const site = await openSite(t, pages);
    await refused(site, () => site.run({ folder, digest: sha384(text) }, 'new'), words);
    assert.deepEqual(await parts(site), []);
    // With the right one it goes on.
    assert.equal((await site.run(kitted, 'new')).media.kit, 2);
  }
});

test('an order that stops or fails after the files came goes on with the same ones', async (t) => {
  for (const fails of ['studio!', 'studio', 'foundation!']) {
    const site = await openSite(t, pages);
    await assert.rejects(site.run(kitted, 'new', { WEX_TEST_FAILS: fails }));
    const files = await parts(site);
    assert.equal(files.length, 2, fails);
    assert.equal((await site.run(kitted, 'new')).outcome, 'successful');
    assert.deepEqual(await parts(site), files);
    assert.equal((await mediaOf(site.address).get('assets')).total, 2);
  }
});

test('a website that visitors use has to have https before a kit with files is put there', async (t) => {
  const site = await openSite(t, { ...pages, environment: 'staging' });
  const real = await make('real kit', { releaseRoot: join(root, '1'), kitFolder, version: '1.1.0', trial: false });
  await refused(site, () => site.run(real, 'new'), /only from an https address.*Nothing was changed/);
});

test('without a safe place for its files a kit is not put there at all', async (t) => {
  const site = await openSite(t, { ...pages, privately: (folder) => join(folder, 'private') });
  assert.match((await site.ask(kitted, ['describe'])).refusals.join(), /Its kit has pictures/);
  await refused(site, () => site.run(kitted, 'new'), /Its kit has pictures.*WEX_MEDIA_PRIVATE.*Nothing was changed/);
  assert.equal((await site.options()).wex_media_code, undefined);
  // One whose templates need no file goes there all the same.
  const bare = await make('bare kit', { releaseRoot: await releaseWith(join(root, '5'), [part('footer', 'Since 1987', 'navy')]), kitFolder: join(root, 'nothing') });
  assert.equal((await site.run(bare, 'new')).outcome, 'successful');
  assert.deepEqual(Object.keys(JSON.parse((await site.options()).wex_kits).kits.scuba.parts), ['footer']);
});
});
