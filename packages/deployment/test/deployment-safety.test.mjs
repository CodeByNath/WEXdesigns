/** The three findings of the review of 1 January 2027: websites that exist, what is looked at after a change, and packages that were changed. */
import assert from 'node:assert/strict';
import { access, appendFile, mkdir, readFile, rename, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { WexDeploymentOrderSchema } from '@weerax/schemas';
import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { openPackages } from './packages.mjs';
import { ofHost, openSite, refused } from './reference-host.mjs';

let one; let two; let make; let done;
before(async () => { ({ one, two, make, done } = await openPackages()); });
after(() => done());

const SHELL = 'wex-shell-1-0-0';
const header = { html: '<header>Dive with us</header>', css: '' };
const diving = (options = {}) => ({ theme: 'diving', options: { host_header: header, ...options } });
const instead = { change: { replaces: 'diving' } };

describe('a website that exists', { concurrency: 4 }, () => {
  test('no order with a package that is here already puts the shell in the place of its theme', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect');
    for (const action of ['new', 'update', 'confirm']) await refused(site, site.run(one, action), /Nothing was changed/);
    await refused(site, site.run(one, 'new'), /WEX is on it\. Update it instead/);
    await refused(site, site.run(one, 'connect', { change: { replaces: 'another' } }), /replace the theme another, but diving is in use/);
    assert.equal((await site.run(one, 'connect')).result, 'nothing to do');
    assert.equal((await site.run(two, 'update')).theme, 'diving');
    await refused(site, site.run(two, 'new'), /WEX is on it/);
    await refused(site, site.run(two, 'connect'), /Update it instead/);
    await refused(site, site.run(one, 'connect', instead), /Update it instead/);
    assert.match((await site.page()).text, /The diving theme/);
    assert.equal((await site.run(two, 'connect', instead)).theme, 'wex-shell-1-1-0');
  });

  test('each action is asked again on a website that was new, also with the same package', async (t) => {
    const site = await openSite(t);
    await site.run(one, 'new');
    for (const [action, more] of [['connect', {}], ['connect', { change: { replaces: SHELL } }], ['update', {}], ['confirm', {}]]) {
      await refused(site, site.run(one, action, more), /Nothing was changed/);
    }
    assert.equal((await site.run(one, 'new')).result, 'nothing to do');
  });

  test('any sign of use, or of not knowing, makes it one that exists', async (t) => {
    const site = await openSite(t);
    const is = async (options, words) => {
      const was = await site.options();
      await site.set(options);
      const here = await site.ask(one, ['describe']);
      assert.equal(here.isNew, words === null, here.whyNotNew);
      if (words !== null) {
        assert.match(here.whyNotNew, words);
        await refused(site, site.run(one, 'new'), /This is not a new website/);
      }
      await writeFile(join(site.folder, 'options.json'), JSON.stringify(was));
    };
    await is({}, null);
    // What WordPress makes by itself, and a first page that was deleted.
    await is({ test_posts: [{ post_type: 'wp_navigation', post_content: '<!-- wp:page-list /-->' }, { post_type: 'wp_global_styles', post_content: '{"version":3}' }] }, null);
    await is({ test_first_posts: [] }, null);
    const post = { post_type: 'post', post_name: 'hello-world' };
    await is({ test_first_posts: [{ ...post, post_modified_gmt: '2027-01-02 00:00:00' }] }, /content of its own \(post\)/);
    await is({ test_first_posts: [{ ...post, post_date_gmt: '2026-01-02 00:00:00', post_modified_gmt: '2026-01-02 00:00:00' }] }, /content of its own/);
    for (const type of ['page', 'product', 'attachment', 'revision', 'wp_template', 'nav_menu_item', 'customize_changeset']) await is({ test_posts: [{ post_type: type }] }, /content of its own/);
    await is({ test_posts: [{ post_type: 'wp_global_styles', post_content: '{"version":3,"styles":{"color":{}}}' }] }, /wp_global_styles/);
    await is({ test_users: ['2027-01-01 00:00:00', '2027-01-01 00:00:01'] }, /more than one account/);
    await is({ test_users: [] }, /could not be read/);
    await is({ test_comments: ['2027-02-01 00:00:00'] }, /comments/);
    await is({ test_terms: 2 }, /categories/);
    await is({ active_plugins: ['shop/shop.php'] }, /another plugin is in use \(shop\/shop\.php\)/);
    await is({ active_plugins: ['reference-host/host.php'] }, null);
    await is({ test_tables: ['wp_bookings'] }, /tables that are not known \(wp_bookings\)/);
    await is({ fresh_site: '0' }, /worked on/);
    await is({ show_on_front: 'page' }, /worked on/);
    await is({ test_mods: { custom_logo: 4 } }, /was changed/);
    await is({ test_mods: { sidebars_widgets: { time: 1 }, custom_css_post_id: -1 } }, null);
  });

  test('a theme named like one of WordPress is no proof, nor is an older one of them', async (t) => {
    for (const theme of ['twentydivers', 'twentytwentyfour']) {
      const site = await openSite(t, { theme });
      await mkdir(join(site.folder, 'themes/twentytwentyfive'));
      await writeFile(join(site.folder, 'themes/twentytwentyfive/style.css'), '');
      await refused(site, site.run(one, 'new'), new RegExp(`its theme, ${theme}, is not the one`));
    }
  });

  test('after a first try that failed, only what that try stored is no reason', async (t) => {
    const site = await openSite(t);
    await assert.rejects(site.run(one, 'new', { WEX_TEST_FAILS: 'settings' }), /The host failed at settings/);
    assert.equal((await site.ask(one, ['describe'])).isNew, true);
    const was = await site.options();
    await site.set({ host_foundation: { record: 'its own', website: 'its own' } });
    await refused(site, site.run(one, 'new'), /it has a foundation/);
    await writeFile(join(site.folder, 'options.json'), JSON.stringify({ ...was, host_header: header }));
    await refused(site, site.run(one, 'new'), /it has a header/);
    await writeFile(join(site.folder, 'options.json'), JSON.stringify(was));
    assert.equal((await site.run(one, 'new')).outcome, 'successful');
  });

  test('taking back a package beside the theme never changes a theme that was chosen since', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect');
    await mkdir(join(site.folder, 'themes/snorkel'));
    await writeFile(join(site.folder, 'themes/snorkel/style.css'), '');
    await writeFile(join(site.folder, 'themes/snorkel/index.php'), '<!DOCTYPE html><html><body>Snorkel</body></html>');
    await site.set({ stylesheet: 'snorkel' });
    const said = await site.run(one, 'rollback');
    assert.deepEqual([said.outcome, said.theme, said.studio], ['successful', 'snorkel', null]);
  });
});

describe('the home page after a change', { concurrency: 4 }, () => {
  test('a page seen to be wrong brings the theme and the Studio back', async (t) => {
    for (const [what, words] of [
      ['broken', /error 500/], ['empty', /answers with nothing/], ['other', /not drawn by the WEX Shell/], ['cut', /not a whole document/],
      ['wall', /answers 401.* It could be seen before/], ['moved', /answers 302.* It could be seen before/],
    ]) {
      const site = await openSite(t, diving({ [`test_${what}`]: SHELL }));
      await assert.rejects(site.run(one, 'connect', instead), words, what);
      const held = await site.options();
      assert.deepEqual([held.stylesheet, held.host_studio], ['diving', null], what);
      assert.match((await site.page()).text, /The diving theme/);
      const here = await site.ask(one, ['describe']);
      assert.deepEqual([here.deployed, here.waiting, here.cutOff], [null, null, false], what);
    }
  });

  test('another version of the shell is not the one that was meant', async (t) => {
    const files = Object.fromEntries(Object.entries(one.files).flatMap(([path, text]) => (path.startsWith('shell/') ? [[path.slice(6), text]] : [])));
    const shell = { ...files, 'style.css': files['style.css'].replace('1.0.0', '1.2.0') };
    const wrong = await make('wrong', { version: '1.2.0', shell });
    const site = await openSite(t);
    await site.run(one, 'new');
    await assert.rejects(site.run(wrong, 'update'), /drawn by the WEX Shell 1\.0\.0, not 1\.2\.0/);
    assert.equal((await site.options()).stylesheet, SHELL);
    assert.equal((await site.run(one, 'new')).result, 'nothing to do');
  });

  test('a business with a page does not get an empty one', async (t) => {
    const site = await openSite(t, { theme: 'diving' });
    await assert.rejects(site.run(one, 'connect', instead), /nothing that WEX can show on it is published/);
    assert.equal((await site.options()).stylesheet, 'diving');
    await site.set({ host_header: header });
    assert.equal((await site.run(one, 'connect', instead)).outcome, 'successful');
  });

  test('a page that cannot be seen is unverified, and never noted as done by itself', async (t) => {
    for (const wall of [{ options: { test_wall: true } }, { options: { test_moved: true } }, { env: { WEX_TEST_OFFLINE: '1' } }]) {
      const site = await openSite(t, { options: wall.options });
      const env = wall.env ?? {};
      for (let time = 0; time < 2; time += 1) {
        const said = await site.run(one, 'new', env);
        assert.deepEqual([said.outcome, said.result, said.homePage.is], ['unverified', 'waiting', 'unseen']);
        const here = await site.ask(one, ['describe']);
        assert.deepEqual([here.deployed, here.waiting.version, here.isNew], [null, '1.0.0', false]);
      }
      await refused(site, site.run(two, 'update', env), /1\.0\.0 is waiting here, unverified/);
      await refused(site, site.run(two, 'confirm', env), /is waiting here, unverified/);
      await refused(site, site.run(one, 'connect', env), /is waiting here, unverified/);
      const said = await site.run(one, 'confirm', env);
      assert.deepEqual([said.outcome, said.result], ['successful', 'done']);
      assert.equal((await site.ask(one, ['describe'])).deployed.seenBy, 'person');
      assert.equal((await site.run(one, 'new', env)).outcome, 'unverified');
    }
  });

  test('one that waits is done only when a person confirms it, and taken back once it is seen to be wrong', async (t) => {
    const site = await openSite(t, { options: { test_wall: true } });
    await site.run(one, 'new');
    await site.set({ test_wall: false });
    const said = await site.run(one, 'new');
    assert.deepEqual([said.outcome, said.result, said.homePage.is], ['unverified', 'waiting', 'right']);
    assert.equal((await site.run(one, 'confirm')).outcome, 'successful');
    assert.equal((await site.ask(one, ['describe'])).deployed.seenBy, 'installer');

    const other = await openSite(t, diving({ test_wall: true }));
    await other.run(one, 'connect', instead);
    await other.set({ test_wall: false, test_broken: SHELL });
    await assert.rejects(other.run(one, 'confirm'), /error 500\. The website has its theme and Studio from before/);
    assert.deepEqual([(await other.options()).stylesheet, (await other.options()).host_studio], ['diving', null]);
  });

  test('one that waits can be taken back, also after someone chose another theme', async (t) => {
    const site = await openSite(t, diving({ test_wall: true }));
    await site.run(one, 'connect', instead);
    let said = await site.run(one, 'rollback');
    assert.deepEqual([said.outcome, said.result, said.theme, said.studio], ['unverified', 'rolled back', 'diving', null]);
    await site.run(one, 'connect', instead);
    await site.set({ stylesheet: 'diving' });
    await refused(site, site.run(one, 'confirm'), /changed to diving since/);
    said = await site.run(one, 'rollback');
    assert.deepEqual([said.theme, said.studio], ['diving', null]);
    assert.equal((await site.ask(one, ['describe'])).waiting, null);
  });

  test('a page from a cache is never taken for the new one', async (t) => {
    const site = await openSite(t);
    await site.run(one, 'new');
    await site.set({ test_cache: (await site.page()).text });
    const said = await site.run(two, 'update');
    assert.deepEqual([said.outcome, said.homePage.is], ['unverified', 'unseen']);
    await site.set({ test_cache: '' });
    assert.equal((await site.run(two, 'confirm')).outcome, 'successful');
    assert.equal((await site.ask(two, ['describe'])).deployed.version, '1.1.0');
    // The right version, and still not made for this request.
    await site.set({ test_cache: (await site.page()).text });
    assert.match((await site.run(two, 'update')).homePage.because, /from a cache/);
  });

  test('a Studio that breaks a website beside its theme is taken back', async (t) => {
    const site = await openSite(t, diving({ test_studio_breaks: true }));
    await assert.rejects(site.run(one, 'connect'), /error 500/);
    const held = await site.options();
    assert.deepEqual([held.host_studio, held.stylesheet], [null, 'diving']);
  });

  test('a rollback to a theme that is broken by now goes back to the shell', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect', instead);
    await site.set({ test_broken: 'diving' });
    await refused(site, site.run(one, 'rollback'), /error 500/);
    assert.equal((await site.run(one, 'connect', instead)).result, 'nothing to do');
  });

  test('a lost shell folder comes back with the same order', async (t) => {
    const site = await openSite(t);
    await site.run(one, 'new');
    await rm(join(site.folder, 'themes', SHELL), { recursive: true });
    assert.equal((await site.run(one, 'new')).outcome, 'successful');
    await access(join(site.folder, 'themes', SHELL, 'index.php'));
  });
});

describe('recovery on the server', { concurrency: 4 }, () => {
  test('it is an order like the others', async (t) => {
    const site = await openSite(t, diving());
    assert.equal(WexDeploymentOrderSchema.safeParse(await site.order(one, 'recover')).success, true);
    await refused(site, site.run(one, 'recover'), /noted nothing here to recover from/);
    await site.run(one, 'connect', instead);
    const { target } = await site.order(one, 'recover');
    await refused(site, site.run(one, 'recover', { change: { target: { ...target, address: 'https://example.com' } } }), /for another website/);
  });

  test('a broken shell is left, with the Studio, and WEX can be put there again', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect', instead);
    await site.set({ test_broken: SHELL });
    const said = await site.run(one, 'recover');
    assert.deepEqual([said.outcome, said.result, said.theme, said.studio], ['successful', 'recovered', 'diving', null]);
    await site.set({ test_broken: false });
    assert.equal((await site.run(one, 'connect', instead)).outcome, 'successful');
  });

  test('without the host visitors get their theme, and the Studio follows with the next run', async (t) => {
    const site = await openSite(t, diving());
    const file = join(site.folder, 'recover.json');
    await writeFile(file, JSON.stringify(await site.order(one, 'recover')));
    await site.run(one, 'connect', instead);
    let said = await site.ask(one, ['run', file], { WEX_TEST_LACKS: 'host' });
    assert.deepEqual([said.outcome, said.theme], ['unverified', 'diving']);
    assert.match(said.left, /comes back with the next run/);
    said = await site.ask(one, ['run', file]);
    assert.deepEqual([said.outcome, said.theme, said.studio], ['successful', 'diving', null]);
  });

  test('a theme from before that is gone gives one of WordPress, and a theme that was chosen stays', async (t) => {
    const site = await openSite(t, diving());
    await mkdir(join(site.folder, 'themes/twentytwentyfive'));
    await writeFile(join(site.folder, 'themes/twentytwentyfive/style.css'), '');
    await writeFile(join(site.folder, 'themes/twentytwentyfive/index.php'), '<!DOCTYPE html><html><body>Its own</body></html>');
    await site.run(one, 'connect', instead);
    await rename(join(site.folder, 'themes/diving'), join(site.folder, 'themes/.gone'));
    await refused(site, site.run(one, 'rollback'), /is gone\. Nothing was changed\. Use recover/);
    assert.equal((await site.run(one, 'recover')).theme, 'twentytwentyfive');

    const other = await openSite(t, diving());
    await other.run(one, 'connect', instead);
    await other.set({ stylesheet: 'diving' });
    assert.equal((await other.run(one, 'recover')).theme, 'diving');
  });

  test('a run that was cut off, forwards or back, is finished', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect', instead);
    await assert.rejects(site.run(one, 'rollback', { WEX_TEST_FAILS: 'studio!' }), /SIGKILL/);
    let said = await site.run(one, 'recover');
    assert.deepEqual([said.outcome, said.theme, said.studio], ['successful', 'diving', null]);

    await assert.rejects(site.run(one, 'connect', { ...instead, WEX_TEST_FAILS: 'studio!' }), /SIGKILL/);
    said = await site.run(one, 'recover');
    assert.deepEqual([said.theme, said.studio], ['diving', null]);
    assert.equal((await site.ask(one, ['describe'])).cutOff, false);
  });
});

describe('a package that was changed', { concurrency: 4 }, () => {
  /** Each of these writes a file if any of its PHP is run. */
  const trap = (file) => `<?php file_put_contents(${JSON.stringify(file)}, 'ran');\n`;
  async function stopped(t, name, change, words) {
    const site = await openSite(t);
    const bad = await make(name, {});
    const ran = join(site.folder, 'ran');
    const file = join(site.folder, 'the-order.json');
    await writeFile(file, JSON.stringify(await site.order(one, 'new', { package: bad.digest })));
    await change(bad, trap(ran), file);
    await refused(site, site.ask(bad, ['run', file]), words);
    await assert.rejects(site.ask(bad, ['describe', one.digest]), words);
    await assert.rejects(access(ran), { code: 'ENOENT' });
  }

  test('runs nothing of it, whatever was changed', async (t) => {
    const at = (bad, path) => join(bad.folder, path);
    const files = /The files of this package are not what its manifest says\. Nothing of it was run/;
    await stopped(t, 'code', (bad, code) => writeFile(at(bad, 'host/Deployment.php'), code), files);
    await stopped(t, 'more', (bad, code) => writeFile(at(bad, 'host/Aaa.php'), code), files);
    await stopped(t, 'less', (bad) => unlink(at(bad, 'foundation/record.json')), files);
    await stopped(t, 'data', (bad) => appendFile(at(bad, 'foundation/record.json'), ' '), files);
    await stopped(t, 'link', async (bad) => { await unlink(at(bad, 'host/Host.php')); await symlink(join(one.folder, 'host/Host.php'), at(bad, 'host/Host.php')); }, /something that is not a file: host\/Host\.php/);
    await stopped(t, 'bare', (bad) => unlink(at(bad, 'manifest.json')), /has no manifest/);
  });

  test('a manifest that was made to fit the changed files is not the approved one', async (t) => {
    await stopped(t, 'fitted', async (bad, code) => {
      await writeFile(join(bad.folder, 'host/Deployment.php'), code);
      const manifest = { ...bad.manifest, files: { ...bad.manifest.files, 'host/Deployment.php': sha384(code) } };
      await writeFile(join(bad.folder, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    }, /This is not the approved package\. Nothing of it was run/);
  });

  test('a package cannot bring its own approval, and has no way in of its own', async (t) => {
    const site = await openSite(t);
    const bad = await make('own', {});
    const file = join(bad.folder, 'order.json');
    await writeFile(file, JSON.stringify(await site.order(one, 'new', { package: bad.digest })));
    await refused(site, site.ask(bad, ['run', file]), /The order is in the package/);
    await assert.rejects(site.ask(bad, ['describe', 'sha384-short']), /Say which package is approved/);
    assert.deepEqual(Object.keys(one.files).filter((path) => path.startsWith('host/')), ['host/Deployment.php', 'host/HomePage.php', 'host/Host.php', 'host/KitChoice.php', 'host/KitRecord.php', 'host/MediaPlace.php', 'host/Package.php', 'host/Window.php', 'host/WordPressSite.php']);
    for (const [path, text] of Object.entries(one.files)) if (path.startsWith('host/') || path.startsWith('media/')) assert.doesNotMatch(text, /\b(?:require|include)(?:_once)?\b/, path);
  });

  test('what ends well, badly and not seen has its own number', async (t) => {
    const site = await openSite(t, { options: { test_wall: true } });
    assert.equal((await site.run(one, 'new')).outcome, 'unverified');
    assert.deepEqual(ofHost(await site.options()).stylesheet, SHELL);
    const source = await readFile(new URL('../server/wex-deploy.php', import.meta.url), 'utf8');
    assert.match(source, /exit\(1\)/);
    assert.match(source, /exit\(2\)/);
  });
});
