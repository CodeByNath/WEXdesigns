import assert from 'node:assert/strict';
import { appendFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { WexDeploymentSchema } from '@weerax/schemas';
import { mediaOf, png } from './media-client.mjs';
import { openPackages } from './packages.mjs';
import { ofHost, openSite, refused } from './reference-host.mjs';

let one; let later; let make; let done;
before(async () => {
  ({ one, make, done } = await openPackages());
  later = await make('later', { version: '1.2.0', media: '1.1.0' });
});
after(() => done());

const pages = { options: { test_pages: {} } };
const inUse = async (site) => (await site.options()).wex_media_code;
const plugins = (site) => join(site.folder, 'wp-content/mu-plugins');
/** Everything that the business has in its library, byte for byte. */
async function kept(site) {
  const folder = join(site.folder, 'wp-content');
  const files = (await readdir(folder, { recursive: true, withFileTypes: true })).filter((each) => each.isFile() && /wex-media-private|uploads/.test(each.parentPath)).map((each) => join(each.parentPath, each.name)).sort();
  return Object.fromEntries(await Promise.all(files.map(async (file) => [file, (await readFile(file)).toString('base64')])));
}
async function withOne(site) {
  const media = mediaOf(site.address);
  const { asset } = await media.add('a.png', png());
  return { media, asset: (await media.post(`assets/${asset.id}/publish`)).asset };
}

describe('the media library of a deployment', { concurrency: 4 }, () => {
test('a new website has it at once, empty, private and with nothing of WordPress\'s own library', async (t) => {
  const site = await openSite(t, pages);
  assert.equal(WexDeploymentSchema.safeParse(one.manifest).success, true);
  assert.deepEqual(one.manifest.media, { contract: 'wex-media@1', version: '1.0.0', folder: 'wex-media-1-0-0' });
  assert.equal((await site.ask(one, ['describe'])).media, null);
  const said = await site.run(one, 'new');
  assert.deepEqual([said.outcome, said.media], ['successful', { version: 'wex-media-1-0-0', closed: null }]);
  assert.deepEqual((await readdir(plugins(site))).sort(), ['wex-media', 'wex-media.php']);
  const media = mediaOf(site.address);
  assert.deepEqual([(await media.get('')).contract, (await media.get('assets')).total], ['wex-media@1', 0]);
  for (const text of Object.values(one.files)) assert.doesNotMatch(text, /wp_insert_attachment|media_handle|wp_posts\b/);
});

test('a website that exists gets it, and keeps its theme and its records', async (t) => {
  const site = await openSite(t, { theme: 'diving', options: { ...pages.options, host_settings: { 'admin-bar': true, 'page-title': true, 'exit-link': true } } });
  await site.run(one, 'connect');
  assert.match((await site.page()).text, /The diving theme/);
  assert.equal((await withOne(site)).asset.public, true);
});

test('an update changes only which version is used, and a rollback that alone', async (t) => {
  const site = await openSite(t, pages);
  await site.run(one, 'new');
  const { media, asset } = await withOne(site);
  const held = await kept(site);
  assert.equal((await site.run(later, 'update')).media.version, 'wex-media-1-1-0');
  assert.deepEqual(await kept(site), held);
  const { asset: second } = await media.add('b.png', png(3, 3));
  await media.post(`assets/${second.id}/publish`);
  const more = await kept(site);

  await site.run(later, 'rollback');
  assert.equal(await inUse(site), 'wex-media-1-0-0');
  assert.deepEqual(await kept(site), more);
  assert.deepEqual((await media.get('assets')).assets.map(({ id }) => id).sort(), [asset.id, second.id].sort());
  assert.equal((await fetch(asset.address)).status, 200);
  assert.equal((await site.run(later, 'update')).result, 'done');
});

test('a package without one leaves the library as it is', async (t) => {
  const site = await openSite(t, pages);
  await site.run(one, 'new');
  const { asset } = await withOne(site);
  const { media: _, ...manifest } = { ...later.manifest, version: '1.3.0' };
  assert.equal(WexDeploymentSchema.safeParse(manifest).success, true);
  const without = await make('without', { version: '1.3.0' });
  const { sha384 } = await import('../../../tooling/scripts/studio-release.mjs');
  const { media: __, ...bare } = without.manifest;
  const text = `${JSON.stringify(bare, null, 2)}\n`;
  await writeFile(join(without.folder, 'manifest.json'), text);
  await site.run({ ...without, digest: sha384(text) }, 'update');
  assert.equal(await inUse(site), 'wex-media-1-0-0');
  assert.equal((await mediaOf(site.address).get(`assets/${asset.id}`)).status, 200);
});

test('taken back after a failure at any step, and cut off at any, with every file of the business there', async (t) => {
  for (const [step, words] of [['studio', /The host failed at/], ['studio!', /SIGKILL/]]) {
    const site = await openSite(t, pages);
    await assert.rejects(site.run(one, 'new', { WEX_TEST_FAILS: step }), words);
    assert.equal((await site.run(one, 'new')).result, 'done', step);
    await withOne(site);
    const held = await kept(site);
    const two = await make(`two-${step.length}`, { version: '1.4.0', media: '1.1.0', releaseId: JSON.parse(await readFile(new URL('../../../apps/web-runtime/public/studio-releases/staging-pointer.json', import.meta.url), 'utf8')).previous.releaseId });
    await assert.rejects(site.run(two, 'update', { WEX_TEST_FAILS: step }), words);
    if (step === 'studio!') await site.run(one, 'recover');
    assert.equal(await inUse(site), 'wex-media-1-0-0', step);
    assert.deepEqual(await kept(site), held, step);
    assert.equal((await mediaOf(site.address).get('assets')).total, 1, step);
  }
});

test('a page that breaks with the new shell brings back the library from before', async (t) => {
  const site = await openSite(t, { ...pages, theme: 'diving' });
  await site.run(one, 'connect');
  await site.set({ test_broken: 'wex-shell-1-0-0' });
  await assert.rejects(site.run(one, 'connect', { change: { replaces: 'diving' } }), /error 500/);
  assert.equal(await inUse(site), 'wex-media-1-0-0');
  await site.run(one, 'rollback');
  assert.equal(await inUse(site), '');
  assert.equal((await mediaOf(site.address).get('')).status, 503);
  assert.equal((await site.page()).status, 200);
});

test('nothing of someone else is written over', async (t) => {
  const site = await openSite(t, pages);
  await mkdir(join(plugins(site), 'wex-media/wex-media-1-0-0'), { recursive: true });
  await writeFile(join(plugins(site), 'wex-media.php'), '<?php // theirs');
  await refused(site, site.run(one, 'new'), /wex-media\.php is there already with other contents/);
  await rm(join(plugins(site), 'wex-media.php'));
  await refused(site, site.run(one, 'new'), /wex-media-1-0-0 is there already with other files/);
  await rm(join(plugins(site), 'wex-media'), { recursive: true });
  await site.run(one, 'new');
  await appendFile(join(plugins(site), 'wex-media/wex-media-1-0-0/Api.php'), ' ');
  await refused(site, site.run(one, 'new'), /there already with other files/);
  await refused(site, site.run(later, 'update', { WEX_TEST_FILES: 'fixed' }), /Put the package's media folder at .*wex-media-1-1-0/);
});

test('a library that has an error, or whose files are gone, does not stop the website, and comes back with the same order', async (t) => {
  const site = await openSite(t, pages);
  await site.run(one, 'new');
  const { asset } = await withOne(site);
  const code = join(plugins(site), 'wex-media/wex-media-1-0-0');
  const held = await readFile(join(code, 'Library.php'));
  await writeFile(join(code, 'Library.php'), '<?php this is not PHP');
  assert.equal((await mediaOf(site.address).get('')).error, 'This website has no media library in use.');
  assert.equal((await site.page()).status, 200);
  await writeFile(join(code, 'Library.php'), held);
  await rename(code, `${code}-gone`);
  await rm(join(plugins(site), 'wex-media.php'));
  assert.equal((await fetch(asset.address)).status, 200);
  assert.equal((await site.run(one, 'new')).result, 'nothing to do');
  assert.equal((await mediaOf(site.address).get(`assets/${asset.id}`)).status, 200);
});

test('the installer writes nothing of the business, and a backup of one folder and one option is the library', async (t) => {
  const site = await openSite(t, pages);
  await site.run(one, 'new');
  const { asset, media } = await withOne(site);
  const held = ofHost(await site.options());
  const folder = join(site.folder, 'wp-content/wex-media-private');
  await rename(folder, `${folder}-backup`);
  await rm(join(site.folder, 'wp-content/uploads'), { recursive: true });
  assert.equal((await media.get('assets')).status, 503);
  await rename(`${folder}-backup`, folder);
  await site.run(one, 'new');
  // The public copies are made again from the private files.
  assert.equal((await media.post(`assets/${asset.id}/publish`)).asset.address, asset.address);
  assert.equal((await fetch(asset.address)).status, 200);
  assert.deepEqual(ofHost(await site.options()), held);
});
});
