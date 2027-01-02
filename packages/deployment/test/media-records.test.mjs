import assert from 'node:assert/strict';
import { access, chmod, mkdir, readdir, readFile, rename, rm, rmdir, symlink, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { mediaOf, png } from './media-client.mjs';
import { openPackages } from './packages.mjs';
import { openSite } from './reference-host.mjs';

let one; let done;
before(async () => { ({ one, done } = await openPackages()); });
after(() => done());

/** A website with a library that has one private file. */
async function open(t, more = {}) {
  const site = await openSite(t, { ...more, options: { test_pages: {}, ...more.options } });
  const said = await site.run(one, 'new');
  const media = mediaOf(site.address);
  const space = (await site.options()).wex_media_space;
  const bytes = png(20, 20);
  const { asset } = await media.add('a.png', bytes);
  const shared = join(site.folder, 'wp-content/uploads/wex-media', space);
  const at = async (id = asset.id) => (await media.get(`assets/${id}`)).asset;
  const isThere = () => access(join(shared, `${asset.id}.png`)).then(() => true, () => false);
  return { site, said, media, space, asset, bytes, shared, at, isThere, folder: join(site.privately, space), pages: async () => (await site.options()).test_pages };
}
const no = (answer, status, words) => { assert.equal(answer.status, status, JSON.stringify(answer)); assert.match(answer.error, words); };
const until = async (is) => { for (let tries = 0; !await is(); tries += 1) { assert.ok(tries < 200); await new Promise((next) => { setTimeout(next, 25); }); } };
/** A visitor, signed in nowhere, gets nothing there, and nobody keeps that answer. */
const nobody = async (address) => { const answer = await fetch(address); assert.deepEqual([answer.status, answer.headers.get('cache-control')], [404, 'no-store'], address); };
/** As a while after a server stopped. */
const aged = async (folder) => {
  const file = join(folder, 'unfinished.json');
  const all = JSON.parse(await readFile(file, 'utf8'));
  await writeFile(file, JSON.stringify(Object.fromEntries(Object.entries(all).map(([id, one]) => [id, { ...one, since: 1 }]))));
};
const settled = async (folder) => assert.equal((await readdir(folder)).includes('unfinished.json'), false);

describe('records with files of the library', { concurrency: 4 }, () => {
test('choosing and saving show nothing to anyone; publishing does, at the address that was saved', async (t) => {
  const { site, asset, at, isThere, bytes } = await open(t);
  const text = JSON.stringify({ image: { src: asset.reference } });
  assert.equal((await site.store('Header (saved)', text)).done, true);
  assert.deepEqual([(await at()).public, await isThere()], [false, false]);
  assert.equal((await site.store('Header', text)).done, true);
  assert.deepEqual([(await at()).public, (await at()).address], [true, asset.reference]);
  assert.deepEqual(Buffer.from(await (await fetch(asset.reference)).arrayBuffer()), bytes);
  // As PHP writes it, with its slashes.
  const { asset: second } = await mediaOf(site.address).add('b.png', png(3, 3));
  await site.store('Footer', text.replace(asset.reference, second.reference).replaceAll('/', '\\/'));
  assert.equal((await at(second.id)).public, true);
});

test('a publish that fails leaves what was private private, and what others use public', async (t) => {
  const { site, media, asset, at, isThere, pages, folder } = await open(t);
  assert.equal((await site.store('Header', asset.reference, { fails: 'before' })).status, 500);
  assert.deepEqual([Object.keys(await pages()), (await at()).public, await isThere()], [[], false, false]);
  // Tried again it is there; then another record with the same file fails.
  assert.equal((await site.store('Header', asset.reference)).done, true);
  assert.equal((await site.store('Footer', asset.reference, { fails: 'before' })).status, 500);
  assert.deepEqual([(await at()).public, await isThere()], [true, true]);
  // The record was stored and only what came after it failed: the website shows it, so the file is there.
  const { asset: late } = await media.add('late.png', png(5, 5));
  assert.equal((await site.store('Page', late.reference, { fails: 'after' })).status, 500);
  assert.equal((await at(late.id)).public, true);
  await settled(folder);
});

test('a server that stops before the record is stored leaves the file private, with no request in between', async (t) => {
  const { site, asset, at, isThere, folder, media } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '3' } });
  assert.equal((await site.store('Header', asset.reference, { fails: 'before!' })).status, 0);
  assert.equal(await isThere(), false);
  await nobody(asset.reference);
  assert.deepEqual([(await at()).public, await isThere()], [false, false]);
  // The database may still be ending what it was told, so nobody takes the file away yet.
  for (const does of ['bin', 'unpublish']) no(await media.post(`assets/${asset.id}/${does}`), 409, /Try again in a minute/);
  await aged(folder);
  assert.equal((await media.post(`assets/${asset.id}/bin`)).status, 200);
  assert.deepEqual((await readdir(join(folder, 'uploads'))), []);
  await settled(folder);
});

test('a server that stops once the record is stored breaks nothing: the file itself, or any page, ends it', async (t) => {
  const { site, asset, isThere, folder, media, bytes, shared } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '3' } });
  assert.equal((await site.store('Header', asset.reference, { fails: 'after!' })).status, 0);
  assert.equal(await isThere(), false);
  const first = await fetch(asset.reference);
  assert.deepEqual([first.status, first.headers.get('content-type'), Buffer.from(await first.arrayBuffer())], [200, 'image/png', bytes]);
  assert.equal(await isThere(), true);
  // A web server that does not ask WordPress for a file it does not have: the page that shows it comes first.
  const { asset: second } = await media.add('b.png', png(4, 4));
  assert.equal((await site.store('Footer', second.reference, { fails: 'after!' })).status, 0);
  assert.equal((await site.options()).wex_media_unfinished, '1');
  await site.page();
  await access(join(shared, `${second.id}.png`));
  await settled(folder);
  assert.equal((await site.options()).wex_media_unfinished, '');
  // The last step cannot be done: visitors get the file all the same, and nobody keeps that answer.
  const { asset: third } = await media.add('c.png', png(5, 5));
  assert.equal((await site.store('Page', third.reference, { fails: 'after!' })).status, 0);
  const copy = join(shared, `${third.id}.png`);
  await mkdir(join(copy, 'x'), { recursive: true });
  const given = await fetch(third.reference, { headers: { range: 'bytes=0-7' } });
  assert.deepEqual([given.status, given.headers.get('cache-control'), (await given.arrayBuffer()).byteLength], [206, 'no-store', 8]);
  await rm(copy, { recursive: true });
  await site.page();
  assert.equal((await readFile(copy)).length, third.size);
  // For a while the note stays, as the database may not have ended everything.
  await aged(folder);
  await site.page();
  await settled(folder);
});

test('a visitor who keeps asking never gets a file before its record is stored, and never waits for it', async (t) => {
  const { site, media, folder } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '8' } });
  for (const [name, fails] of [['Good', ''], ['Bad', 'before'], ['Open', 'open'], ['Stopped', 'before!'], ['Late', 'after'], ['Cut', 'after!']]) {
    const { asset } = await media.add(`${name}.png`, png(7, 7));
    await rm(join(site.folder, 'storing'), { force: true });
    const seen = [];
    let isOn = true;
    const asking = Promise.all([1, 2].map(async () => {
      while (isOn) {
        const answer = await fetch(asset.reference);
        await answer.arrayBuffer();
        // Looked at after the answer, so a record that is there was there for it, or came within it.
        seen.push({ status: answer.status, cache: answer.headers.get('cache-control'), isStored: (await site.options()).test_pages[name] !== undefined });
      }
    }));
    await site.store(name, asset.reference, { fails, slow: 900 });
    await new Promise((next) => { setTimeout(next, 150); });
    isOn = false;
    await asking;
    const isStored = ['Good', 'Late', 'Cut'].includes(name);
    // Each of the two that ask would have had one answer, had it waited.
    assert.ok(seen.filter(({ status }) => status === 404).length > 4, name);
    assert.deepEqual(seen.filter(({ status, isStored: is, cache }) => (status === 200 ? !is : status !== 404 || cache !== 'no-store')), [], name);
    assert.equal(seen.at(-1).status, isStored ? 200 : 404, name);
    assert.equal((await media.get(`assets/${asset.id}`)).asset.public, isStored, name);
  }
  await aged(folder);
  await media.get('assets');
  await settled(folder);
});

test('a host that cannot say what is published, or an address that is not quite one, gives nobody anything', async (t) => {
  const { site, asset, media } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '3' } });
  await site.store('Header', asset.reference, { fails: 'after!' });
  const pages = (await site.options()).test_pages;
  await site.set({ test_pages: null });
  await nobody(asset.reference);
  await site.set({ test_pages: pages });
  for (const address of [asset.reference.replace('.png', '.jpg'), asset.reference.replace(/ms-\w+/, `ms-${'a'.repeat(16)}`), asset.reference.replace('/uploads', ''), asset.reference.replace(asset.id, `md-${'a'.repeat(16)}`)]) await nobody(address);
  assert.equal((await fetch(asset.reference)).status, 200);
  // Taken back, it is gone at once, also where the web server asks WordPress.
  await site.set({ test_pages: {} });
  assert.equal((await media.post(`assets/${asset.id}/unpublish`)).status, 200);
  await nobody(asset.reference);
});

test('while a record is being stored its file cannot be taken away, by anyone', async (t) => {
  const { site, media, asset, pages, at } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '6' } });
  for (const [name, does] of [['Header (saved)', 'bin'], ['Footer', 'unpublish']]) {
    const storing = site.store(name, asset.reference, { slow: 700 });
    await until(() => access(join(site.folder, 'storing')).then(() => true, () => false));
    const taken = await media.post(`assets/${asset.id}/${does}`);
    no(taken, 409, /in use/);
    assert.equal((await storing).done, true);
  }
  assert.deepEqual([(await at()).public, Object.keys(await pages()).length], [true, 2]);
});

test('whoever is first wins, and never is a record left with a file that is gone', async (t) => {
  const { site, media, folder } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '6' } });
  for (let turn = 0; turn < 12; turn += 1) {
    const { asset } = await media.add(`r${turn}.png`, png(6, 6));
    const isBinned = turn % 2 === 0;
    if (isBinned) await media.post(`assets/${asset.id}/bin`);
    const [stored, taken] = await Promise.all([site.store(`Page ${turn}`, asset.reference), media.post(`assets/${asset.id}/${isBinned ? 'delete' : 'bin'}`)]);
    assert.notEqual(stored.done === true, taken.status === 200, JSON.stringify([stored, taken]));
    const has = (await site.options()).test_pages[`Page ${turn}`] !== undefined;
    assert.equal(has, stored.done === true);
    if (has) assert.deepEqual([(await media.get(`assets/${asset.id}`)).asset.binned, (await fetch(asset.reference)).status], [null, 200]);
  }
  await settled(folder);
});

test('a record with a file that is gone, in the Bin or of another business is not stored; any other record never waits for the library', async (t) => {
  const { site, media, asset, pages, folder } = await open(t);
  await media.post(`assets/${asset.id}/bin`);
  for (const name of ['Header', 'Header (saved)']) no(await site.store(name, asset.reference), 409, /a\.png is in the Bin/);
  await media.post(`assets/${asset.id}/delete`);
  // Also an earlier version that is brought back.
  for (const name of ['Header', 'Header (saved)']) no(await site.store(name, asset.reference), 409, /no longer in the media library/);
  const other = asset.reference.replace(/ms-\w+/, `ms-${'a'.repeat(16)}`);
  no(await site.store('Header', other), 409, /library of another website/);
  assert.equal((await site.store('Draft (saved)', other)).done, true);
  await writeFile(join(folder, 'registry.json'), 'damaged');
  assert.equal((await site.store('Header', 'https://elsewhere.example/a.png')).done, true);
  no(await site.store('Page', asset.reference), 503, /could not be read/);
  assert.deepEqual(Object.keys(await pages()).sort(), ['Draft (saved)', 'Header']);
});

test('without the host\'s word that it stores records this way, none can have a file', async (t) => {
  const { site, media, asset } = await open(t);
  assert.equal((await media.get('')).stores, true);
  await site.set({ test_contract: 'something else' });
  assert.equal((await media.get('')).stores, false);
  no(await site.store('Header', asset.reference), 503, /cannot use files of the media library yet/);
});

test('files and registry stay the same story when a step between them fails', async (t) => {
  const { media, asset, shared, folder, at, isThere } = await open(t);
  // The public copy cannot be made, as something is in its place.
  const copy = join(shared, `${asset.id}.png`);
  await mkdir(join(copy, 'x'), { recursive: true });
  assert.equal((await media.post(`assets/${asset.id}/publish`)).status, 500);
  assert.equal((await at()).public, false);
  await rm(copy, { recursive: true });
  await media.post(`assets/${asset.id}/publish`);
  // The registry cannot be written once the public copy is gone: that comes back.
  const making = join(folder, 'registry.json.making');
  await mkdir(making);
  assert.equal((await media.post(`assets/${asset.id}/unpublish`)).status, 500);
  assert.deepEqual([(await at()).public, await isThere()], [true, true]);
  // And once it is there, for one that was private: that goes.
  await rmdir(making);
  await media.post(`assets/${asset.id}/unpublish`);
  await mkdir(making);
  assert.equal((await media.post(`assets/${asset.id}/publish`)).status, 500);
  assert.deepEqual([(await at()).public, await isThere()], [false, false]);
  await rmdir(making);
  // Nothing at all can be written: closed, and as it was.
  await chmod(folder, 0o555);
  t.after(() => chmod(folder, 0o755).catch(() => {}));
  no(await media.post(`assets/${asset.id}/publish`), 503, /may not write/);
  await chmod(folder, 0o755);
  // The server stopped after the registry had let go of a file: it is deleted with the next request.
  await media.post(`assets/${asset.id}/bin`);
  const bytes = await readFile(join(folder, 'files', asset.id));
  await media.post(`assets/${asset.id}/delete`);
  await writeFile(join(folder, 'files', asset.id), bytes);
  await writeFile(copy, bytes);
  await writeFile(join(folder, 'unfinished.json'), JSON.stringify({ [asset.id]: { name: `${asset.id}.png`, isStored: false } }));
  await media.get('assets');
  assert.deepEqual([await readdir(join(folder, 'files')), await isThere()], [[], false]);
  await settled(folder);
});
});

describe('where private files may be', { concurrency: 4 }, () => {
test('anywhere that the website gives out, or might, the library is closed, and nothing is made there', async (t) => {
  for (const [name, privately] of [
    ['in wp-content', (root) => join(root, 'wp-content/wex-media-private')], ['in the website', (root) => join(root, 'private')], ['the website itself', (root) => root],
    ['above the website', (root) => join(root, '..')], ['not a whole path', () => 'private'], ['with dots', (root) => `${root}/../x/../${root.split('/').pop()}/private`], ['empty', () => '/'],
  ]) {
    const site = await openSite(t, { options: { test_pages: {} }, privately });
    const said = await site.run(one, 'new');
    assert.equal(said.outcome, 'successful', name);
    assert.match(said.media.closed ?? '', /WEX_MEDIA_PRIVATE/, name);
    const media = mediaOf(site.address);
    for (const answer of [await media.get(''), await media.get('assets'), await media.start('a.png', png())]) no(answer, 503, /The media library is closed.*WEX_MEDIA_PRIVATE/);
    assert.equal((await site.store('Header', `${site.address}/wp-content/uploads/wex-media/ms-${'a'.repeat(16)}/md-${'b'.repeat(16)}.png`)).status, 503, name);
    assert.equal((await site.store('Header', 'nothing')).done, true, name);
    assert.equal((await readdir(site.folder, { recursive: true })).some((each) => /registry\.json/.test(each)), false, name);
    // Who may not look does not hear how the server is set up.
    no(await mediaOf(site.address, 'nobody').get(''), 401, /^Sign in/);
  }
});

test('a link into the website is followed before it is judged, also one that is made later', async (t) => {
  const { site, media, folder, asset } = await open(t);
  const inside = join(site.folder, 'wp-content/moved');
  await rename(site.privately, inside);
  await symlink(inside, site.privately);
  no(await media.get('assets'), 503, /closed/);
  assert.equal((await fetch(asset.preview, { headers: { cookie: 'who=owner' } })).status, 503);
  no(await site.store('Header', asset.reference), 503, /closed/);
  await unlink(site.privately);
  await rename(inside, site.privately);
  // Or a folder in it.
  await rename(join(folder, 'files'), join(site.folder, 'wp-content/files'));
  await symlink(join(site.folder, 'wp-content/files'), join(folder, 'files'));
  no(await media.get('assets'), 503, /is a link to another place/);
  await unlink(join(folder, 'files'));
  await rename(join(site.folder, 'wp-content/files'), join(folder, 'files'));
  assert.equal((await media.get('assets')).total, 1);
});

test('a library whose files are in wp-content is closed until they are moved out, and is then the same one', async (t) => {
  const { site, media, folder, space, asset } = await open(t);
  const inside = join(site.folder, 'wp-content/wex-media-private');
  await mkdir(inside);
  await rename(folder, join(inside, space));
  no(await media.get('assets'), 503, /are in wp-content.*move that folder/);
  assert.equal((await readdir(site.privately)).includes(space), false);
  await rename(join(inside, space), folder);
  assert.equal((await media.get('assets')).assets[0].id, asset.id);
});

test('a website that appears around it closes it, with the next request', async (t) => {
  const { site, media } = await open(t);
  const file = join(site.privately, '..', 'index.php');
  await writeFile(file, '');
  no(await media.get('assets'), 503, /looks like a website/);
  await rm(file);
  assert.equal((await media.get('assets')).total, 1);
});

test('no way around it is left in the code: no asking the server, no weaker sign, nothing remembered', async () => {
  const text = await readFile(new URL('../media/Storage.php', import.meta.url), 'utf8');
  assert.doesNotMatch(text, /wp_remote|sslverify|transient|redirection/);
});
});
