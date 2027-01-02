import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { wexMediaIn } from '@weerax/schemas';
// The Search and the navigation name each other; the Studio, too, reaches the Search first.
import '../src/admin-station-search.js';
import { createMediaClient } from '../src/admin-station-media-client.js';
import { foldersFor, foldersInOrder, mediaAdapterFrom, mediaProblem, setMediaAdapter, sizeWords } from '../src/admin-station-media-state.js';
import { folderChoices } from '../src/admin-station-media-parts.js';
import { isOffered, sidebarTabInputs } from '../src/admin-station-navigation.js';
import { createMediaServer, MEDIA_ADDRESS, MEDIA_PATH } from '../studio-workspace/media-server.mjs';
import { kitAddressesIn } from '../src/admin-station-template-sent-media.js';
import { createKitFiles } from '../studio-workspace/kit-files.mjs';
import { kitTemplates, kitVersions } from '../studio-workspace/kit-plugin.mjs';
import { createStoredMedia } from '../src/admin-station-media-shown.js';
import { png } from '../../../packages/deployment/test/media-client.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const noPhp = spawnSync('php', ['-v']).status === 0 ? false : 'PHP is not on this computer';
const soon = async () => {};
const folder = (id, name, parent = null) => ({ id: `mf-${id.repeat(16)}`, name, parent: parent && `mf-${parent.repeat(16)}` });

/** The library of the Studio on this computer, and what its page asks it with. */
async function library(t) {
  const kit = await mkdtemp(join(tmpdir(), 'wex-media-'));
  const media = createMediaServer(kit);
  const server = createServer((request, response) => { request.url = request.url.slice(MEDIA_PATH.length) || '/'; void media.handler(request, response); });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(async () => { await media.stop(); server.closeAllConnections(); server.close(); await rm(kit, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const address = `${origin}${MEDIA_PATH}?wex-media=`;
  return { kit, origin, store: media.store, address, adapter: (request = fetch) => mediaAdapterFrom(createMediaClient(address, request, soon), origin) };
}

test('Media is only there with a host that has a library, and only one of its own website', () => {
  const site = sidebarTabInputs.site ?? Object.values(sidebarTabInputs).find((tabs) => JSON.stringify(tabs).includes('"media"'));
  assert.match(JSON.stringify(site), /"media"/);
  const shell = { ownerDocument: { baseURI: 'https://business.example/studio/' } };
  assert.equal(isOffered(shell, { id: 'media' }), false);
  for (const given of [undefined, null, {}, 'https://elsewhere.example/?wex-media=', 'javascript:alert(1)']) {
    setMediaAdapter(shell, given);
    assert.equal(isOffered(shell, { id: 'media' }), false, String(given));
  }
  setMediaAdapter(shell, '/?wex-media=');
  assert.equal(isOffered(shell, { id: 'media' }), true);
  assert.equal(isOffered(shell, { id: 'templates' }), true);
});

test('folders are shown each after the one it is in, and none can be moved into itself', () => {
  const folders = [folder('a', 'Reef'), folder('b', 'Manta rays', 'a'), folder('c', 'Boats'), folder('d', 'Night', 'b')];
  assert.deepEqual(foldersInOrder(folders).map(({ name, deep }) => [name, deep]), [['Reef', 0], ['Manta rays', 1], ['Night', 2], ['Boats', 0]]);
  assert.deepEqual(foldersFor(folders, folders[0].id).map(({ name }) => name), ['Boats']);
  assert.deepEqual(folderChoices(folders).map(({ name }) => name), ['No folder', 'Reef', 'Reef / Manta rays', 'Reef / Manta rays / Night', 'Boats']);
  assert.deepEqual([500, 2048, 1572864, 26214400].map(sizeWords), ['1 KB', '2 KB', '1.5 MB', '25 MB']);
});

test('a file is added in parts, moved, renamed, used and kept from the Bin, over the library a website gets', { skip: noPhp }, async (t) => {
  const { kit, origin, adapter } = await library(t);
  const media = adapter();
  assert.deepEqual((await media.open()).may, ['look', 'change', 'delete']);
  const reef = await media.addFolder('Reef', null);
  const bytes = png(40, 30, 2_000_000);
  const seen = [];
  const added = await media.upload(new File([bytes], 'Manta ray.png'), { folder: reef.id, progress: (received) => seen.push(received) });
  assert.deepEqual([added.name, added.folder, added.width, added.size, added.public, seen.length, seen.at(-1)], ['Manta ray.png', reef.id, 40, bytes.length, false, 3, bytes.length]);
  assert.deepEqual(Buffer.from(await (await fetch(new URL(added.preview, origin))).arrayBuffer()), bytes);
  const shown = await media.publish(added.id);
  assert.ok(shown.address.startsWith(`${MEDIA_ADDRESS}/wex-media/`));
  assert.equal(wexMediaIn(shown.address).id, added.id);
  const there = () => fetch(shown.address.replace(MEDIA_ADDRESS, `${origin}${MEDIA_PATH}/public`));
  assert.deepEqual([(await there()).status, (await there()).headers.get('content-type')], [200, 'image/png']);
  // Neither its name nor its folder is in its address.
  const moved = await media.change(added.id, shown.revision, { name: 'Reef manta', alt: 'A manta ray', folder: null });
  assert.deepEqual([moved.id, moved.name, moved.alt, moved.folder, moved.address], [added.id, 'Reef manta.png', 'A manta ray', null, shown.address]);
  await mkdir(join(kit, 'templates'), { recursive: true });
  const record = join(kit, 'templates/header.saved.json');
  await writeFile(record, JSON.stringify({ name: 'Main header', picture: shown.address }));
  await assert.rejects(media.bin(added.id), /in use: Main header \(saved\)/);
  await assert.rejects(media.unpublish(added.id), /in use/);
  await rm(record);
  assert.ok((await media.bin(added.id)).binned);
  // It can come back, so what may still show it is not broken by the Bin; it is gone for everyone once it is deleted.
  assert.equal((await there()).status, 200);
  assert.deepEqual([(await media.find({})).total, (await media.find({ bin: true })).total], [0, 1]);
  assert.equal((await media.restore(added.id)).id, added.id);
  await media.bin(added.id);
  await media.remove(added.id);
  await assert.rejects(media.get(added.id), /no longer|not/i);
  assert.equal((await there()).status, 404);
});

test('an upload that is cut off goes on where it was, and one that is stopped or refused leaves nothing', { skip: noPhp }, async (t) => {
  const { kit, adapter } = await library(t);
  const bytes = png(8, 8, 2_000_000);
  let part = 0;
  // The first part arrives and its answer does not; the second does not arrive at all the first time.
  const unsteady = async (address, options) => {
    if (!address.includes('/part/')) return fetch(address, options);
    part += 1;
    if (part === 2) throw new TypeError('offline');
    const answer = await fetch(address, options);
    if (part === 1) throw new TypeError('offline');
    return answer;
  };
  const added = await adapter(unsteady).upload(new File([bytes], 'a.png'), { folder: null });
  assert.equal(added.size, bytes.length);
  const signal = { aborted: false };
  await assert.rejects(adapter().upload(new File([bytes], 'b.png'), { folder: null, signal, progress: () => { signal.aborted = true; } }), /Stopped/);
  await assert.rejects(adapter().upload(new File(['<?php echo 1;'], 'c.png'), { folder: null }), /not the image/);
  await assert.rejects(adapter().upload(new File(['<?php echo 1;'], 'c.php'), { folder: null }), Error);
  await new Promise((done) => { setTimeout(done, 300); });
  assert.equal((await adapter().find({})).total, 1);
  const [space] = await readdir(join(kit, '.media/private'));
  const left = (await readdir(join(kit, '.media/private', space), { recursive: true })).filter((name) => /mu-/.test(name));
  assert.deepEqual(left, []);
});

test('a library that cannot be reached or gives something else says so, and nothing of it is shown', async () => {
  const client = (answer) => mediaAdapterFrom(createMediaClient('https://a.example/?wex-media=', answer, soon), 'https://a.example/');
  await assert.rejects(client(async () => { throw new TypeError('offline'); }).open(), /could not be reached/);
  await assert.rejects(client(async () => new Response('<html>', { status: 200 })).open(), /no answer that could be read/);
  await assert.rejects(client(async () => Response.json({ error: 'Not for you.' }, { status: 403 })).open(), /Not for you/);
  const wrong = await client(async () => Response.json({ assets: [{ id: 'x' }], total: 1 })).find({}).catch((cause) => cause);
  assert.equal(mediaProblem(wrong), 'The media library gave an answer that cannot be used.');
});

test('the library of this computer answers this computer only, and shows nothing but its public files', { skip: noPhp }, async (t) => {
  const { origin, address } = await library(t);
  assert.equal((await fetch(address)).status, 403);
  assert.equal((await fetch(address, { headers: { 'x-wex-media': '1', origin: 'https://elsewhere.example' } })).status, 403);
  for (const path of ['/public/../secret', '/public/%2e%2e/secret', '/public/wex-media/../../secret', '/public/wex-media/ms-aaaaaaaaaaaaaaaa/../registry.json']) {
    const body = await (await fetch(`${origin}${MEDIA_PATH}${path}`)).text();
    assert.match(body, /error/, path);
  }
  assert.match(read('../../../.gitignore'), /^kits\/\*\/\.media\/$/m);
});

/** A Header with one Image. */
const header = (src, more = {}) => ({ schema: 'wex-template-configuration@2', id: 'header', kind: 'header', roots: [{ id: `el-${'r'.repeat(16)}`, type: 'div', settings: {}, children: [
  { id: `el-${'i'.repeat(16)}`, type: 'image', content: { kind: 'static', image: { src, alt: 'A ray' } }, settings: {}, children: [], ...more }] }] });

test('saving in the WEX Studio keeps a file private, publishing makes it public, and a record never names one that is gone', { skip: noPhp }, async (t) => {
  const { kit, origin, store, adapter } = await library(t);
  const [files, media] = [createKitFiles(kit, store), adapter()];
  const asset = await media.upload(new File([png(9, 9)], 'ray.png'), { folder: null });
  const there = () => fetch(asset.reference.replace(MEDIA_ADDRESS, `${origin}${MEDIA_PATH}/public`));
  await files.write('header', 'saved', header(asset.reference));
  assert.deepEqual([(await media.get(asset.id)).public, (await there()).status], [false, 404]);
  await assert.rejects(media.bin(asset.id), /in use/);
  await files.write('header', 'published', header(asset.reference));
  assert.deepEqual([(await media.get(asset.id)).public, (await there()).status], [true, 200]);
  await files.remove('header');
  await media.bin(asset.id);
  await media.remove(asset.id);
  for (const state of ['saved', 'published']) await assert.rejects(files.write('header', state, header(asset.reference)), /no longer in the media library/);
  await assert.rejects(createKitFiles(kit).write('header', 'saved', header(asset.reference)), /no media library here/);
  assert.deepEqual(await files.list(), []);
  // No page can store by itself what only the kit's files may.
  assert.equal((await fetch(`${origin}${MEDIA_PATH}/store`, { method: 'POST', body: '{}' })).status, 403);
});

test('a release names the files of its kit and has none of them, and a name that could not be exchanged stops it', { skip: noPhp }, async (t) => {
  const { kit, store, adapter } = await library(t);
  const files = createKitFiles(kit, store);
  const asset = await adapter().upload(new File([png(9, 9)], 'ray.png'), { folder: null });
  await files.write('header', 'published', header(asset.reference, { link: asset.reference }));
  const said = [];
  const [sent] = await kitTemplates(kit, (words) => said.push(words));
  assert.deepEqual(kitAddressesIn(sent), [asset.reference, asset.reference]);
  assert.match(said.join(), /header needs 1 of the WEX Studio's media library/);
  assert.equal((await kitVersions(kit, [sent])).header.length, 1);
  for (const link of [`${asset.reference}#page=2`, `${asset.reference}?a`, asset.reference.replace('media.wex.invalid', 'business.example')]) {
    await files.write('header', 'published', header(asset.reference, { link })).catch(() => {});
    await writeFile(join(kit, 'templates/header.published.json'), JSON.stringify(header(asset.reference, { link })));
    await assert.rejects(kitTemplates(kit, () => {}), /in a way that cannot be sent/, link);
  }
});

test('the Studio shows a private file from its address for the person, asks once, and knows one that is not there', async () => {
  const reference = `https://a.example/wex-media/ms-${'a'.repeat(16)}/md-${'b'.repeat(16)}.png`;
  let asked = 0; let now = 0; let answer = async () => ({ reference, preview: 'https://a.example/?wex-media=file/x' });
  const stored = createStoredMedia({ get: async () => { asked += 1; return answer(); } }, () => now);
  assert.equal((await stored.find(reference)).preview, 'https://a.example/?wex-media=file/x');
  await stored.find(reference);
  assert.equal(asked, 1);
  assert.equal(await stored.find(reference.replace('ms-a', 'ms-c')), null);
  assert.equal(await stored.find('https://a.example/b.png'), null);
  now = 31 * 60 * 1000;
  answer = async () => { throw Object.assign(new Error('offline'), { status: 0 }); };
  await assert.rejects(stored.find(reference));
  answer = async () => { throw Object.assign(new Error('gone'), { status: 404 }); };
  assert.equal(await stored.find(reference), null);
});

test('the picker answers the fields as they are, and its look is made of registered values', () => {
  const [picker, runtime, host, css, all] = ['../src/admin-station-media-picker.js', '../src/admin-station-runtime.js', '../src/studio-host.js', '../src/admin-station-media.css', '../src/admin-station.css'].map(read);
  assert.match(picker, /event\.defaultPrevented/);
  // Choosing makes nothing public, and nothing is chosen where the host could not publish it.
  assert.doesNotMatch(picker, /publish\(/);
  assert.match(picker, /src: reference/);
  assert.match(picker, /disabled = !stores/);
  // Nor does the Studio on this computer give the library's own files out by their path.
  assert.match(read('../vite.workspace.config.ts'), /deny: \[[^\]]*'\*\*\/\.media\/\*\*'/);
  assert.match(runtime, /setMediaAdapter\(shell, options\.mediaAdapter\);\s+answerMediaPicks\(shell\);/);
  assert.match(host, /mediaAdapter: options\.mediaAdapter/);
  assert.match(all, /@import "\.\/admin-station-media\.css";/);
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(plain, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|!important/i);
  assert.deepEqual([...new Set(plain.match(/\b[\d.]+(?:px|rem|em)\b/g))].sort(), ['640px', '767px']);
  assert.doesNotMatch(plain, /^\s*--wex/m);
});
