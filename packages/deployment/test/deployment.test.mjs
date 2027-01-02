import assert from 'node:assert/strict';
import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { WEX_NEW_WEBSITE_SETTINGS, WexDeploymentOrderSchema, WexDeploymentSchema } from '@weerax/schemas';
import { renderTemplate } from '../../../apps/web-runtime/src/website/render-template.js';
import { headerTemplateTestSnapshot } from '../../../apps/web-runtime/studio-host/header-template-test-snapshot.js';
import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { packageFiles } from '../scripts/deployment-package.mjs';
import { openPackages, sourceSha } from './packages.mjs';
import { ofHost, openSite, refused } from './reference-host.mjs';
import { asMade, EARLIER, RELEASE } from './releases.mjs';

let one; let two; let real; let make; let done; let releaseRoot;
before(async () => { ({ one, two, real, make, done, releaseRoot } = await openPackages()); });
after(() => done());

// Each has a website of its own, so several run at a time.
describe('deployment', { concurrency: 4 }, () => {
test('a package is the same each time, whole, and holds nothing of a business', async () => {
  assert.deepEqual(await packageFiles({ releaseRoot, releaseId: RELEASE, sourceSha, trial: true, version: '1.0.0', choice: null, prove: asMade }), one.files);
  assert.equal(WexDeploymentSchema.safeParse(one.manifest).success, true);
  assert.equal(one.manifest.studio.manifestDigest, sha384(await readFile(join(releaseRoot, RELEASE, 'manifest.json'))));
  assert.deepEqual(one.manifest.starts.settings, { 'admin-bar': false, 'page-title': false, 'exit-link': true });
  assert.deepEqual([one.manifest.needs.php, one.manifest.needs.wordpress], ['8.2.0', '6.1.0']);
  assert.equal(one.files['foundation/record.json'], '{"schema":"wex-foundation-profile@1","colours":{}}');
  assert.deepEqual([one.manifest.selection, one.manifest.kit, Object.keys(one.files).filter((path) => path.startsWith('kit/'))], [{ kit: null, installation: null }, undefined, []]);
  for (const [path, text] of Object.entries(one.files)) assert.doesNotMatch(text, /qsd|scuba|queensland/i, path);
  assert.equal(one.files['shell/index.php'].includes(`data-wex-shell="${one.manifest.shell.version}"`), true);
  assert.doesNotMatch(one.files['shell/style.css'].replace(/\/\*[\s\S]*?\*\//g, ''), /\S/);
  assert.doesNotMatch(one.files['shell/index.php'], /style=|<style|the_content|the_title/);
});

test('a new website gets the shell, the Studio, a Foundation and its settings', async (t) => {
  const site = await openSite(t);
  const here = await site.ask(one, ['describe']);
  assert.equal(here.isNew, true);
  assert.equal(here.deployed, null);
  assert.deepEqual(await site.options(), { stylesheet: 'twentytwentyfive' });
  assert.equal(WexDeploymentOrderSchema.safeParse(await site.order(one, 'new')).success, true);

  const said = await site.run(one, 'new');
  assert.equal(said.result, 'done');
  assert.equal(said.homePage.is, 'right');
  const held = await site.options();
  assert.equal(held.stylesheet, 'wex-shell-1-0-0');
  assert.deepEqual(held.host_studio, one.manifest.studio);
  assert.deepEqual(held.host_settings, WEX_NEW_WEBSITE_SETTINGS);
  assert.equal(held.host_foundation.record, one.files['foundation/record.json']);

  const { status, text } = await site.page();
  assert.equal(status, 200);
  assert.match(text, /<title>Blue &amp; &lt;Deep&gt;<\/title>/);
  assert.match(text, /content="noindex"/);
  assert.doesNotMatch(text, /<h1/);
  assert.deepEqual((await readdir(join(site.folder, 'themes'))).sort(), ['twentytwentyfive', 'wex-shell-1-0-0']);
});

test('the shell shows a published Header in its place, and its title only where the host says so', async (t) => {
  const site = await openSite(t);
  await site.run(one, 'new');
  const header = renderTemplate(headerTemplateTestSnapshot());
  await site.set({ host_header: header, host_settings: { ...WEX_NEW_WEBSITE_SETTINGS, 'page-title': true } });
  const { text } = await site.page();
  assert.ok(text.indexOf('<body') < text.indexOf(header.html) && text.indexOf(header.html) < text.indexOf('<main id="content"'));
  assert.ok(text.indexOf(header.css) < text.indexOf('</head>'));
  assert.match(text, /<h1>Blue &amp; &lt;Deep&gt;<\/h1>/);
});

test('running it again changes nothing, also after the business made its own changes', async (t) => {
  const site = await openSite(t);
  await site.run(one, 'new');
  await site.set({ host_settings: { 'admin-bar': true, 'page-title': false, 'exit-link': false }, host_foundation: { record: 'its own', website: 'its own' } });
  const held = await site.options();
  assert.equal((await site.run(one, 'new')).result, 'nothing to do');
  assert.deepEqual(await site.options(), held);
});

test('a website that exists keeps its theme, settings and Foundation when it is connected', async (t) => {
  const site = await openSite(t, { theme: 'diving', options: { host_settings: { 'admin-bar': true, 'page-title': true, 'exit-link': true } } });
  await refused(site, site.run(one, 'new'), /not a new website: its theme, diving, is not the one/);
  await refused(site, site.run(one, 'connect', { change: { replaces: 'another' } }), /replace the theme another, but diving is in use/);

  const said = await site.run(one, 'connect');
  assert.equal(said.theme, 'diving');
  let held = await site.options();
  assert.deepEqual(held.host_settings, { 'admin-bar': true, 'page-title': true, 'exit-link': true });
  assert.equal(held.host_foundation, undefined);
  assert.match((await site.page()).text, /The diving theme/);

  assert.equal((await site.run(one, 'connect', { change: { replaces: 'diving' } })).theme, 'wex-shell-1-0-0');
  held = await site.options();
  assert.equal(held.host_settings['page-title'], true);
  assert.match((await site.page()).text, /<h1>/);

  assert.equal((await site.run(one, 'rollback')).theme, 'diving');
  assert.match((await site.page()).text, /The diving theme/);
});

test('a WordPress with the theme it comes with is a new one, whatever that is called', async (t) => {
  const site = await openSite(t, { theme: 'ipsum' });
  assert.equal((await site.run(one, 'new')).theme, 'wex-shell-1-0-0');
});

test('posts, or anything the host has, make a website not a new one', async (t) => {
  const site = await openSite(t, { options: { test_posts: [{ post_name: 'about' }] } });
  await refused(site, site.run(one, 'new'), /it has content of its own \(page\)/);
  await site.set({ test_posts: [], host_header: { html: '', css: '' } });
  await refused(site, site.run(one, 'new'), /it has a header/);
});

test('an update changes the shell and the Studio, and a rollback brings both back', async (t) => {
  const site = await openSite(t);
  await refused(site, site.run(two, 'update'), /WEX is not on this website yet/);
  await site.run(one, 'new');
  await site.set({ host_foundation: { record: 'its own', website: 'its own' } });
  const held = ofHost(await site.options());

  assert.equal((await site.run(two, 'update')).homePage.is, 'right');
  const then = ofHost(await site.options());
  assert.equal(then.stylesheet, 'wex-shell-1-1-0');
  assert.equal(then.host_studio.releaseId, EARLIER);
  assert.deepEqual([then.host_foundation, then.host_settings], [held.host_foundation, held.host_settings]);
  await refused(site, site.run(one, 'update'), /not older than this package/);
  await refused(site, site.run(one, 'rollback'), /not the one in place/);

  assert.equal((await site.run(two, 'rollback')).version, '1.0.0');
  assert.deepEqual(ofHost(await site.options()), held);
  await refused(site, site.run(one, 'rollback'), /nothing noted to go back to/);
  assert.equal((await site.run(two, 'update')).result, 'done');
});

test('an order is good for one website and one package only', async (t) => {
  const site = await openSite(t);
  const { target } = await site.order(one, 'new');
  for (const change of [
    { target: { ...target, installation: '0'.repeat(32) } }, { target: { ...target, address: 'https://example.com' } },
    { target: { ...target, environment: 'staging' } }, { target: null }, { target: { installation: target.installation } },
  ]) await refused(site, site.run(one, 'new', { change }), /for another website/);
  await refused(site, site.run(one, 'new', { change: { package: two.digest } }), /not the approved package/);
  for (const change of [{ action: 'delete' }, { replaces: 'twentytwentyfive' }, { more: 1 }, { schema: 'wex-deployment-order@2' }]) await refused(site, site.run(one, 'new', { change }), /not one that this installer knows/);
  assert.deepEqual(await readdir(join(site.folder, 'themes')), ['twentytwentyfive']);
});

test('what does not fit is refused before anything changes', async (t) => {
  const site = await openSite(t);
  await refused(site, site.run(one, 'new', { WEX_TEST_WORDPRESS: '6.0' }), /needs WordPress 6\.1\.0 or later; this website has 6\.0\.0/);
  // WordPress calls the first of a line 6.1, and not 6.1.0.
  for (const version of ['6.1', '6.1.3', '7.2']) assert.deepEqual((await site.ask(one, ['describe'], { WEX_TEST_WORDPRESS: version })).refusals, [], version);
  await refused(site, site.run(one, 'new', { WEX_TEST_LACKS: 'wex-website-settings@1' }), /does not do yet: wex-website-settings@1/);
  await refused(site, site.run(one, 'new', { WEX_TEST_LACKS: 'host' }), /no host for WEX/);
  await refused(site, site.run(one, 'new', { WEX_TEST_FILES: 'fixed' }), /does not let its files be changed/);
  const live = { ...(await site.order(one, 'new')).target, environment: 'production' };
  await refused(site, site.run(one, 'new', { WEX_TEST_ENVIRONMENT: 'production', change: { target: live } }), /made to try out/);
  assert.equal((await site.run(real, 'new', { WEX_TEST_ENVIRONMENT: 'production', change: { target: live } })).result, 'done');
});

test('a package or a shell with another byte in it is refused', async (t) => {
  const site = await openSite(t);
  const bad = await make('bad', {});
  await appendFile(join(bad.folder, 'shell/index.php'), ' ');
  await assert.rejects(site.ask(bad, ['describe']), /not what its manifest says\. Nothing of it was run/);
  await writeFile(join(bad.folder, 'shell/index.php'), bad.files['shell/index.php']);
  await writeFile(join(bad.folder, 'shell/more.php'), '<?php');
  await assert.rejects(site.ask(bad, ['describe']), /not what its manifest says\. Nothing of it was run/);

  await site.run(one, 'connect');
  await appendFile(join(site.folder, 'themes/wex-shell-1-0-0/index.php'), ' ');
  await site.set({ wex_deployment: '' });
  await refused(site, site.run(one, 'new'), /it has a studio/);
  await refused(site, site.run(one, 'connect'), /there already with other files/);
});

test('a failure at any step leaves the theme and the Studio as they were, and it can be run again', async (t) => {
  for (const step of ['studio', 'foundation', 'settings']) {
    const site = await openSite(t);
    await assert.rejects(site.run(one, 'new', { WEX_TEST_FAILS: step }), /The host failed at/);
    const held = await site.options();
    assert.equal(held.stylesheet, 'twentytwentyfive', step);
    assert.equal(held.host_studio ?? null, null, step);
    assert.equal((await site.run(one, 'new')).result, 'done', step);
  }
});

test('a run that was cut off is put back by the next one', async (t) => {
  for (const step of ['studio', 'foundation', 'settings']) {
    const site = await openSite(t);
    await assert.rejects(site.run(one, 'new', { WEX_TEST_FAILS: `${step}!` }), /SIGKILL/);
    assert.equal((await site.ask(one, ['describe'])).cutOff, true);
    assert.equal((await site.run(one, 'new')).result, 'done', step);
    assert.equal((await site.ask(one, ['describe'])).cutOff, false);
  }
});

test('a home page that breaks with the shell brings the earlier theme back', async (t) => {
  const site = await openSite(t, { theme: 'diving', options: { test_broken: 'wex-shell-1-0-0' } });
  await assert.rejects(site.run(one, 'connect', { change: { replaces: 'diving' } }), /error 500\. The website has its theme and Studio from before\.$/);
  assert.match((await site.page()).text, /The diving theme/);
  assert.equal((await site.options()).host_studio, null);
});

test('a theme that someone chose since is never changed', async (t) => {
  const site = await openSite(t);
  await site.run(one, 'new');
  await site.set({ stylesheet: 'twentytwentyfive' });
  await refused(site, site.run(two, 'new'), /WEX is on it\. Update it instead/);
  await refused(site, site.run(two, 'update'), /changed to twentytwentyfive since/);
  await refused(site, site.run(one, 'new'), /changed to twentytwentyfive since/);
  await refused(site, site.run(one, 'rollback'), /changed to twentytwentyfive since/);
});
});
