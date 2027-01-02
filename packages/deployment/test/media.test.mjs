import assert from 'node:assert/strict';
import { access, readdir, readFile, rename, rm, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { WexMediaAssetSchema, WexMediaLibrarySchema, WexMediaPageSchema, WexMediaUploadSchema, wexMediaIn } from '@weerax/schemas';
import { mediaOf, png } from './media-client.mjs';
import { openPackages } from './packages.mjs';
import { openSite } from './reference-host.mjs';

let one; let two; let done;
before(async () => { ({ one, two, done } = await openPackages()); });
after(() => done());

/** A website with WEX on it, and its library. Its host knows where things are used: nowhere yet. */
async function open(t, more = {}) {
  const site = await openSite(t, { ...more, options: { test_pages: {}, ...more.options } });
  const said = await site.run(one, 'new');
  const space = (await site.options()).wex_media_space;
  const folder = join(site.privately, space);
  return { site, said, space, folder, shared: join(site.folder, 'wp-content/uploads/wex-media', space), media: mediaOf(site.address) };
}
const no = (answer, status, words) => { assert.equal(answer.status, status, JSON.stringify(answer)); assert.match(answer.error, words); };

describe('media library', { concurrency: 4 }, () => {
test('a file goes in, is found, seen, renamed and moved, and stays the same asset at the same address', async (t) => {
  const { media, space } = await open(t);
  const library = await media.get('');
  assert.deepEqual(WexMediaLibrarySchema.parse(library).folders, []);
  const bytes = png(40, 30);
  const { asset } = await media.add('Reef  at/dawn.PNG', bytes);
  WexMediaAssetSchema.parse(asset);
  assert.deepEqual([asset.name, asset.kind, asset.type, asset.width, asset.height, asset.public, asset.space], ['Reef at dawn.png', 'image', 'image/png', 40, 30, false, space]);

  const { asset: shared } = await media.post(`assets/${asset.id}/publish`);
  assert.deepEqual(wexMediaIn(shared.address), { space, id: asset.id });
  const reef = (await media.post('folders', { name: 'Reef' })).folder;
  const deep = (await media.post('folders', { name: 'Deep', parent: reef.id })).folder;
  const { asset: moved } = await media.post(`assets/${asset.id}`, { revision: shared.revision, name: 'Manta', alt: 'A manta ray', folder: deep.id });
  await media.post(`folders/${reef.id}`, { name: 'Outer reef' });
  const { folder } = await media.post(`folders/${deep.id}`, { parent: null });
  assert.equal(folder.parent, null);
  const { asset: now } = await media.get(`assets/${asset.id}`);
  assert.deepEqual([now.id, now.name, now.alt, now.folder, now.address], [asset.id, 'Manta.png', 'A manta ray', deep.id, shared.address]);
  assert.deepEqual(Buffer.from(await (await fetch(now.address)).arrayBuffer()), bytes);
  no(await media.post(`assets/${asset.id}`, { revision: moved.revision - 1, name: 'x' }), 409, /Someone changed this/);
});

test('search, kind, folder, order and pages', async (t) => {
  const { media } = await open(t);
  const { folder } = await media.post('folders', { name: 'Boats' });
  const pdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(64)]);
  for (const [name, bytes, at] of [['Boat 10.png', png(9, 9), folder.id], ['Boat 2.png', png(), folder.id], ['Price list.pdf', pdf, null], ['Dive.mp4', mp4, null]]) assert.equal((await media.add(name, bytes, at)).status, 200, name);
  const names = async (query) => { const page = WexMediaPageSchema.parse(await media.get('assets', query)); return page.assets.map(({ name }) => name); };
  assert.deepEqual(await names({ sort: 'name' }), ['Boat 2.png', 'Boat 10.png', 'Dive.mp4', 'Price list.pdf']);
  assert.deepEqual(await names({ folder: folder.id, sort: 'name' }), ['Boat 2.png', 'Boat 10.png']);
  assert.deepEqual(await names({ folder: 'top', sort: 'name' }), ['Dive.mp4', 'Price list.pdf']);
  assert.deepEqual(await names({ kind: 'document' }), ['Price list.pdf']);
  assert.deepEqual(await names({ words: 'LIST price' }), ['Price list.pdf']);
  assert.deepEqual(await names({ from: 4 }), []);
  no(await media.get('assets', { folder: '../..' }), 400, /cannot be looked for/);
});

test('folders: no two the same, none in itself, not too deep, and none deleted with something in it', async (t) => {
  const { media } = await open(t);
  let parent = null; const all = [];
  for (let deep = 1; deep <= 8; deep += 1) { const { folder } = await media.post('folders', { name: `Level ${deep}`, parent }); all.push(folder.id); parent = folder.id; }
  no(await media.post('folders', { name: 'Level 9', parent }), 409, /8 deep/);
  no(await media.post('folders', { name: 'LEVEL 1' }), 409, /this name already/);
  no(await media.post(`folders/${all[0]}`, { parent: all[3] }), 409, /into itself/);
  no(await media.post(`folders/${all[0]}/delete`), 409, /not empty/);
  const { asset } = await media.add('a.png', png(), all[7]);
  no(await media.post(`folders/${all[7]}/delete`), 409, /not empty/);
  await media.post(`assets/${asset.id}/bin`);
  assert.equal((await media.post(`folders/${all[7]}/delete`)).done, true);
  assert.equal((await media.post(`assets/${asset.id}/restore`)).asset.folder, null);
  no(await media.add('a.png', png(), all[7]), 404, /folder is no longer there/);
});

test('what is used is not binned or deleted, and not knowing is a no', async (t) => {
  const { media, site, folder, shared } = await open(t);
  const { asset } = await media.add('a.png', png());
  const { asset: { address } } = await media.post(`assets/${asset.id}/publish`);
  await site.set({ test_pages: { Header: `<img src="${address}">`, Footer: 'nothing' } });
  for (const does of ['bin', 'unpublish', 'delete']) no(await media.post(`assets/${asset.id}/${does}`), 409, /in use: Header\. Take it out/);

  // The host cannot tell, or stores its records some other way: nothing is taken away.
  for (const unknown of [{ test_pages: null }, { test_pages: {}, test_contract: 'another' }]) {
    await site.set(unknown);
    for (const does of ['bin', 'unpublish', 'delete']) no(await media.post(`assets/${asset.id}/${does}`), 409, /not known where this is used/);
  }
  await site.set({ test_pages: {}, test_contract: 'wex-media-records@1' });
  // The Bin is not private: it says so by staying public, and it can be made private from there.
  const { asset: binned } = await media.post(`assets/${asset.id}/bin`);
  assert.deepEqual([binned.public, binned.address, (await fetch(address)).status], [true, address, 200]);
  no(await media.post(`assets/${asset.id}/publish`), 409, /in the Bin/);
  const { asset: hidden } = await media.post(`assets/${asset.id}/unpublish`);
  assert.deepEqual([hidden.public, hidden.address, hidden.binned, (await readdir(shared)).length], [false, null, binned.binned, 1]);
  const { asset: back } = await media.post(`assets/${asset.id}/restore`);
  assert.deepEqual([back.binned, back.address, back.reference], [null, null, address]);
  no(await media.post(`assets/${asset.id}/delete`), 409, /Only what is in the Bin/);
  await media.post(`assets/${asset.id}/bin`);
  assert.equal((await media.post(`assets/${asset.id}/delete`)).done, true);
  no(await media.get(`assets/${asset.id}`), 404, /no longer there/);
  assert.deepEqual([await readdir(join(folder, 'files')), await readdir(shared)], [[], ['index.html']]);
});

test('a private file is only for the person who was given its address, signed in, and for a while', async (t) => {
  const { media, site, space, shared } = await open(t);
  const bytes = png(20, 20);
  const { asset } = await media.add('a.png', bytes);
  assert.equal(asset.address, null);
  assert.deepEqual(await readdir(shared), ['index.html']);
  // Nothing of it is anywhere in the website's own folder.
  assert.equal((await readdir(site.folder, { recursive: true })).some((name) => name.includes(asset.id) || /registry|wex-media-private/.test(name)), false);
  assert.notEqual((await fetch(asset.reference)).headers.get('content-type'), 'image/png');

  const look = (address, { who = 'owner', headers = {}, ...more } = {}) => fetch(address, { headers: { cookie: `who=${who}`, ...headers }, ...more });
  const seen = await look(asset.preview);
  assert.deepEqual(Buffer.from(await seen.arrayBuffer()), bytes);
  assert.deepEqual(['content-type', 'x-content-type-options', 'cache-control', 'content-security-policy'].map((name) => seen.headers.get(name)), ['image/png', 'nosniff', 'private, no-store', "default-src 'none'; sandbox"]);
  const part = await look(asset.preview, { headers: { range: 'bytes=8-15' } });
  assert.deepEqual([part.status, part.headers.get('content-range'), Buffer.from(await part.arrayBuffer())], [206, `bytes 8-15/${bytes.length}`, bytes.subarray(8, 16)]);
  const end = await look(asset.preview, { headers: { range: 'bytes=-4' } });
  assert.deepEqual(Buffer.from(await end.arrayBuffer()), bytes.subarray(-4));
  assert.equal((await look(asset.preview, { headers: { range: `bytes=${bytes.length}-` } })).status, 416);

  const [, until, seal] = /file\/md-\w+\/(\d+)\/(\w+)$/.exec(asset.preview);
  const { asset: other } = await media.add('b.png', png());
  for (const bad of [asset.preview.replace(until, String(Number(until) + 3600)), asset.preview.replace(seal, '0'.repeat(64)), asset.preview.replace(asset.id, other.id), `${asset.preview}0`]) assert.equal((await look(bad)).ok, false, bad);
  // Its address alone is nothing: not signed out, not for another person who may look too, and not on another website's page.
  assert.equal((await fetch(asset.preview)).status, 401);
  assert.equal((await look(asset.preview, { who: 'nobody' })).status, 401);
  assert.equal((await look(asset.preview, { who: 'editor' })).status, 403);
  const own = (await mediaOf(site.address, 'editor').get(`assets/${asset.id}`)).asset.preview;
  assert.equal((await look(own, { who: 'editor' })).status, 200);
  for (const from of ['cross-site', 'same-site']) assert.equal((await look(asset.preview, { headers: { 'sec-fetch-site': from } })).status, 403);
});

test('only who the host names gets in, only as far as it says, and only from this website', async (t) => {
  const { media, site } = await open(t);
  const { asset } = await media.add('a.png', png());
  const guest = mediaOf(site.address, 'guest'); const editor = mediaOf(site.address, 'editor');
  no(await mediaOf(site.address, 'nobody').get(''), 401, /Sign in/);
  no(await mediaOf(site.address, 'nobody').post(`assets/${asset.id}/publish`), 401, /Sign in/);
  assert.equal((await guest.get('assets')).total, 1);
  for (const path of [`assets/${asset.id}`, `assets/${asset.id}/publish`, `assets/${asset.id}/bin`, 'folders', 'uploads']) no(await guest.post(path, { name: 'x.png', size: 5 }), 403, /not allowed/);
  await editor.post(`assets/${asset.id}/bin`);
  no(await editor.post(`assets/${asset.id}/delete`), 403, /not allowed/);

  const from = /only be asked from the Studio/;
  no(await media.post('folders', { name: 'x' }, { origin: 'https://example.com' }), 403, from);
  no(await media.post('folders', { name: 'x' }, { 'x-wex-media': '' }), 403, from);
  const plain = await fetch(`${site.address}/?wex-media=assets`, { headers: { cookie: 'who=owner' } });
  assert.equal(plain.status, 403);
  assert.equal(plain.headers.get('access-control-allow-origin'), null);
  const put = await fetch(`${site.address}/?wex-media=assets`, { method: 'DELETE', headers: { 'x-wex-media': '1', cookie: 'who=owner' } });
  assert.equal(put.status, 405);
  // The rest of the website does not notice.
  assert.equal((await site.page()).status, 200);
});

test('a file is what its bytes say: nothing that could run, hide or stop a browser gets in', async (t) => {
  const { media, folder, shared } = await open(t);
  const php = Buffer.from('<?php echo 1;');
  for (const name of ['a.php', 'a.png.php', 'a.phtml', '.htaccess', 'a.svg', 'a.html', 'a.js', 'a', 'a.zip', 'a.png ;.php']) no(await media.start(name, php), 415, /cannot be added/);
  for (const [name, bytes] of [['a.png', php], ['a.jpg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')], ['a.pdf', png()], ['a.mp4', png()], ['a.webm', Buffer.from('GIF89a....')]]) no(await media.add(name, bytes), 415, /not the (image|video|document) that its name says/);
  no(await media.add('a.png', png(2, 2).subarray(0, 12)), 415, /damaged/);
  no(await media.add('a.png', png(10000, 10000)), 413, /too many pixels/);
  no(await media.post('uploads', { name: 'a.png', size: 26 * 1024 * 1024 }), 413, /25 MB/);
  no(await media.post('uploads', { name: 'a.mp4', size: 201 * 1024 * 1024 }), 413, /200 MB/);
  for (const size of [0, -1, '5', 1.5, null]) no(await media.post('uploads', { name: 'a.png', size }), 400, /empty/);
  // A name is only words: it never says where something goes.
  const { asset } = await media.add('../../../wp-config\u0000.png', png());
  assert.match(asset.name, /^[^/\\]+\.png$/);
  // A picture with PHP in it is a picture, and given out as one.
  const both = await media.add('b.php.png', Buffer.concat([png(), php]));
  const { asset: shown } = await media.post(`assets/${both.asset.id}/publish`);
  assert.match(shown.address, /\/md-[a-z2-7]{16}\.png$/);
  assert.deepEqual((await readdir(join(folder, 'files'))).sort(), [asset.id, both.asset.id].sort());
  assert.deepEqual((await readdir(shared)).sort(), ['index.html', `${both.asset.id}.png`]);
  assert.deepEqual(await readdir(join(folder, 'uploads')), []);
});

test('an upload that was cut off goes on where it stopped, and adds one asset', async (t) => {
  const { media, site, folder } = await open(t);
  const bytes = png(4, 4, 2_000_000);
  const { upload } = await media.start('big.png', bytes);
  WexMediaUploadSchema.parse(upload);
  const send = (at, to) => media.post(`uploads/${upload.id}/part/${at}`, bytes.subarray(at, to));
  assert.equal((await send(0, 900_000)).upload.received, 900_000);
  // The answer was lost, so it is sent again.
  const again = await send(0, 900_000);
  assert.deepEqual([again.status, again.received], [409, 900_000]);
  no(await media.post(`uploads/${upload.id}/finish`), 409, /not whole yet/);
  assert.equal((await media.get(`uploads/${upload.id}`)).upload.received, 900_000);
  assert.equal((await media.get('assets')).total, 0);
  // Nobody else goes on with it.
  no(await mediaOf(site.address, 'editor').get(`uploads/${upload.id}`), 404, /no longer there/);
  no(await send(900_001, 900_100), 409, /another place/);
  assert.equal((await media.post(`uploads/${upload.id}/part/900000`, Buffer.alloc(900_001))).status, 413);
  for (let at = 900_000; at < bytes.length; at += 900_000) assert.equal((await send(at, at + 900_000)).status, 200);
  no(await media.post(`uploads/${upload.id}/part/${bytes.length}`, Buffer.from('x')), 413, /more than/);

  // The server stopped after the file was taken over and before it was in the registry.
  const registry = await readFile(join(folder, 'registry.json'));
  const noted = await readFile(join(folder, 'uploads', `${upload.id}.json`));
  const { asset: id } = JSON.parse(noted);
  const first = await media.post(`uploads/${upload.id}/finish`);
  assert.equal(first.asset.id, id);
  await writeFile(join(folder, 'registry.json'), registry);
  await writeFile(join(folder, 'uploads', `${upload.id}.json`), JSON.stringify({ ...JSON.parse(noted), about: { kind: 'image', type: 'image/png', width: 4, height: 4, sha256: first.asset.sha256 } }));
  assert.equal((await media.post(`uploads/${upload.id}/finish`)).asset.id, id);
  assert.equal((await media.get('assets')).total, 1);
});

test('uploads that nobody goes on with are cleaned up, and there are only so many', async (t) => {
  const { media, folder } = await open(t);
  const ids = [];
  for (let n = 0; n < 20; n += 1) ids.push((await media.start('a.png', png())).upload.id);
  no(await media.start('a.png', png()), 429, /Too many/);
  assert.equal((await media.post(`uploads/${ids[1]}/drop`)).done, true);
  await utimes(join(folder, 'uploads', `${ids[0]}.json`), 1, 1);
  assert.equal((await media.start('a.png', png())).status, 200);
  await assert.rejects(access(join(folder, 'uploads', `${ids[0]}.part`)), { code: 'ENOENT' });
});

test('two businesses in one folder of a server never see each other', async (t) => {
  const first = await open(t);
  const root = join(first.site.folder, 'outside');
  const env = { WEX_TEST_PRIVATE: root };
  const [one1, two2] = [await open(t, { env }), await open(t, { env })];
  assert.equal(one1.said.media.closed, null);
  assert.notEqual(one1.space, two2.space);
  const { asset } = await one1.media.add('a.png', png());
  assert.equal((await two2.media.get('assets')).total, 0);
  no(await two2.media.get(`assets/${asset.id}`), 404, /no longer there/);
  no(await two2.media.post(`assets/${asset.id}/publish`), 404, /no longer there/);
  // Its address for a while is of its own website only.
  assert.equal((await fetch(asset.preview.replace(one1.site.address, two2.site.address), { headers: { cookie: 'who=owner' } })).status, 403);
  // Also when someone puts one's folder where the other's was.
  await rename(two2.folder, `${two2.folder}-was`);
  await rename(one1.folder, two2.folder);
  no(await two2.media.get('assets'), 503, /belongs to another business/);
});

test('a registry that is damaged or gone is never begun again, and comes back from its copy', async (t) => {
  const { media, folder, site } = await open(t);
  const { asset } = await media.add('a.png', png());
  await media.post(`assets/${asset.id}/publish`);
  const file = join(folder, 'registry.json');
  await writeFile(file, '{"schema":');
  no(await media.get('assets'), 503, /could not be read/);
  no(await media.start('b.png', png()), 503, /could not be read/);
  await rm(file);
  await assert.rejects(site.run(two, 'update'), /its registry is gone.*from registry\.previous\.json/s);
  // Also when the whole folder is: a library is begun once.
  await rename(folder, `${folder}-was`);
  no(await media.get('assets'), 503, /could not be opened/);
  await rename(`${folder}-was`, folder);
  await rename(join(folder, 'registry.previous.json'), file);
  assert.equal((await media.get('assets')).assets[0].id, asset.id);
});

test('many changes at the same moment are all there', async (t) => {
  const { media } = await open(t, { env: { PHP_CLI_SERVER_WORKERS: '4' } });
  const said = await Promise.all(Array.from({ length: 12 }, (_, n) => media.post('folders', { name: `Folder ${n}` })));
  assert.deepEqual(said.map(({ status }) => status), Array(12).fill(200));
  assert.equal((await media.get('')).folders.length, 12);
});
});
