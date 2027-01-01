/** The findings of the second review, 1 January 2027: errors beside the theme, empty pages that nothing excuses, and how long one may stay unverified. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { WexDeploymentOrderSchema } from '@weerax/schemas';
import { openPackages } from './packages.mjs';
import { ofHost, openSite, refused } from './reference-host.mjs';

let one; let two; let real; let done;
before(async () => { ({ one, two, real, done } = await openPackages()); });
after(() => done());

const SHELL = 'wex-shell-1-0-0';
const header = { html: '<header>Dive with us</header>', css: '' };
const diving = (options = {}) => ({ theme: 'diving', options: { host_header: header, ...options } });
const instead = { change: { replaces: 'diving' } };
const blank = '<!DOCTYPE html><html><head><title>x</title></head><body></body></html>';
const themeOf = (site, name) => join(site.folder, 'themes', name, 'index.php');

describe('beside the theme that stays', { concurrency: 4 }, () => {
  test('an error is never a success, also when it was there before', async (t) => {
    for (const [what, words] of [['broken', /error 500/], ['empty', /answers with nothing/], ['printed', /error of the website's own code/]]) {
      const site = await openSite(t, diving({ [`test_${what}`]: true }));
      await assert.rejects(site.run(one, 'connect'), words, what);
      const held = await site.options();
      assert.deepEqual([held.stylesheet, held.host_studio, held.host_header], ['diving', null, header], what);
      const here = await site.ask(one, ['describe']);
      assert.deepEqual([here.deployed, here.waiting, here.cutOff], [null, null, false], what);
      await site.set({ [`test_${what}`]: false });
      assert.equal((await site.run(one, 'connect')).outcome, 'successful', what);
    }
  });

  test('an update with an error puts the Studio back', async (t) => {
    const site = await openSite(t, diving());
    await site.run(one, 'connect');
    await site.set({ test_broken: true });
    await refused(site, site.run(two, 'update'), /error 500/);
    assert.equal((await site.ask(one, ['describe'])).deployed.version, '1.0.0');
  });

  test('a page that cannot be seen waits for a person, and can be taken back', async (t) => {
    const site = await openSite(t, diving({ test_wall: true }));
    let said = await site.run(one, 'connect');
    assert.deepEqual([said.outcome, said.result, said.theme], ['unverified', 'waiting', 'diving']);
    assert.equal((await site.ask(one, ['describe'])).deployed, null);
    said = await site.run(one, 'rollback');
    assert.deepEqual([said.theme, said.studio], ['diving', null]);
    await site.run(one, 'connect');
    await site.set({ test_wall: false, test_broken: true });
    await assert.rejects(site.run(one, 'confirm'), /error 500/);
    assert.equal((await site.options()).host_studio, null);
    await site.set({ test_wall: true, test_broken: false });
    await site.run(one, 'connect');
    assert.equal((await site.run(one, 'confirm')).outcome, 'successful');
  });

  test('a cache may hide an error, so its page proves nothing', async (t) => {
    const site = await openSite(t, diving());
    await site.set({ test_cache: (await site.page()).text });
    const said = await site.run(one, 'connect');
    assert.deepEqual([said.outcome, said.homePage.is], ['unverified', 'unseen']);
    assert.equal((await site.run(one, 'rollback')).outcome, 'unverified');
  });

  test('a theme that never writes a whole document waits for a person; one that did is cut short', async (t) => {
    const site = await openSite(t, diving());
    const whole = '<!DOCTYPE html><html><body>Diving</body></html>';
    await writeFile(themeOf(site, 'diving'), '<!DOCTYPE html><title>x</title><p>Diving');
    assert.equal((await site.run(one, 'connect')).outcome, 'unverified');
    await site.run(one, 'confirm');
    await writeFile(themeOf(site, 'diving'), `<?php echo get_option('host_studio')['releaseId'] === '${one.manifest.studio.releaseId}' ? '${whole}' : 'Cut';`);
    await refused(site, site.run(two, 'update'), /not a whole document/);
  });
});

describe('an empty page after an update', { concurrency: 4 }, () => {
  /** Nothing is published any more, and `was` is what was in front of it with the theme from before. */
  async function emptied(t, was, shows = true) {
    const site = await openSite(t, diving());
    await site.run(one, 'connect', shows ? instead : {});
    await site.set({ ...was(shows ? SHELL : 'diving'), host_header: null });
    return site;
  }

  test('what could not be seen before excuses nothing', async (t) => {
    for (const was of [(name) => ({ test_wall: name }), (name) => ({ test_moved: name })]) {
      const site = await emptied(t, was);
      const said = await site.run(two, 'update');
      assert.deepEqual([said.outcome, said.result, said.theme], ['unverified', 'waiting', 'wex-shell-1-1-0']);
      assert.match(said.homePage.because, /empty, and what was on it before could not be seen/);
      assert.equal((await site.ask(two, ['describe'])).deployed.version, '1.0.0');
      assert.equal((await site.run(two, 'update')).outcome, 'unverified');
      assert.equal((await site.run(two, 'rollback')).theme, SHELL);
    }
  });

  test('nor does one that was broken: that goes back', async (t) => {
    const site = await emptied(t, (name) => ({ test_broken: name }));
    await refused(site, site.run(two, 'update'), /is empty.*did not work before either/);
  });

  test('beside the theme neither', async (t) => {
    const site = await emptied(t, () => ({}), false);
    await site.set({ test_cache: blank.replace('<body>', '<body>Diving') });
    assert.equal((await site.run(two, 'update')).outcome, 'unverified');
    await site.run(two, 'rollback');
    await site.set({ test_cache: '' });
    await writeFile(themeOf(site, 'diving'), `<?php echo get_option('host_studio')['releaseId'] === '${one.manifest.studio.releaseId}' ? '${blank.replace('<body>', '<body>Diving')}' : '${blank}';`);
    await refused(site, site.run(two, 'update'), /is empty, and was not before/);
  });

  test('one that was seen to be empty may stay so', async (t) => {
    const site = await openSite(t);
    await site.run(one, 'new');
    assert.equal((await site.run(two, 'update')).outcome, 'successful');
    assert.equal((await site.run(two, 'update')).outcome, 'successful');
  });
});

describe('how long one may stay unverified', { concurrency: 4 }, () => {
  const live = (options = {}, more = {}) => ({ ...diving({ test_wall: true, ...options }), environment: 'production', ...more });
  const until = (seconds) => new Date(Date.now() + seconds * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  const watched = (seconds, more = {}) => ({ change: { replaces: 'diving', window: { supervisor: 'The Owner', until: until(seconds) }, ...more } });
  /** From the file, as a busy computer could take longer to ask than the window lasts. */
  const waits = async (site) => {
    for (let tries = 0; !(await readFile(join(site.folder, 'options.json'), 'utf8')).includes('waiting'); tries += 1) { assert.ok(tries < 600, 'it never waited'); await sleep(50); }
  };
  /** Starts one, and comes back when it waits. */
  async function watching(site, seconds) {
    const ended = site.run(real, 'connect', watched(seconds)).then((said) => ({ said }), (error) => ({ error }));
    while (!site.command) await sleep(10);
    const { command } = site;
    await waits(site);
    return { ended, command };
  }
  const isBack = async (site) => {
    const held = await site.options();
    assert.deepEqual([held.stylesheet, held.host_studio, held.host_header], ['diving', null, header]);
    const here = await site.ask(real, ['describe']);
    assert.deepEqual([here.deployed, here.waiting, here.cutOff, here.isOverdue], [null, null, false, false]);
  };

  test('on staging until a person decides', async (t) => {
    const site = await openSite(t, live({}, { environment: 'staging' }));
    assert.equal((await site.run(real, 'connect', instead)).outcome, 'unverified');
    const here = await site.ask(real, ['describe']);
    assert.deepEqual([here.waiting.version, here.until, here.isOverdue], ['1.0.0', null, false]);
  });

  test('on a live website not at all, unless someone watches; what is seen to be right needs nobody', async (t) => {
    const site = await openSite(t, live());
    for (const more of [instead, {}]) {
      await assert.rejects(site.run(real, 'connect', more), /while someone watches.*theme and Studio from before/);
      await isBack(site);
    }
    await site.set({ test_wall: false });
    assert.equal((await site.run(real, 'connect', instead)).outcome, 'successful');
  });

  test('not where the website did not work before', async (t) => {
    const site = await openSite(t, { ...diving({ test_broken: 'diving', test_wall: SHELL }) });
    await assert.rejects(site.run(one, 'connect', instead), /nothing to go back to/);
    assert.equal((await site.options()).stylesheet, 'diving');
  });

  test('a window is for a live website, for putting WEX there, and short', async (t) => {
    const site = await openSite(t, live());
    assert.equal(WexDeploymentOrderSchema.safeParse(await site.order(real, 'connect', watched(60).change)).success, true);
    for (const window of [{ supervisor: 'The Owner' }, { supervisor: ' ', until: until(60) }, { supervisor: 'The Owner', until: 'tomorrow' }, { supervisor: 'The Owner', until: until(60), more: 1 }, true]) {
      await refused(site, site.run(real, 'connect', watched(60, { window })), /names who watches and until when/);
      assert.equal(WexDeploymentOrderSchema.safeParse(await site.order(real, 'connect', { window })).success, false);
    }
    await refused(site, site.run(real, 'confirm', watched(60, { replaces: null })), /A window is for putting WEX/);
    await refused(site, site.run(real, 'connect', watched(-5)), /window of this order ended/);
    await refused(site, site.run(real, 'connect', watched(7300)), /more than two hours/);
    const other = await openSite(t, live({}, { environment: 'staging' }));
    await refused(other, other.run(real, 'connect', watched(60)), /A window is for putting WEX on a live website/);
  });

  test('confirmed while it is watched, it is done', async (t) => {
    const site = await openSite(t, live());
    const { ended } = await watching(site, 60);
    assert.equal((await site.run(real, 'confirm')).outcome, 'successful');
    const { said } = await ended;
    assert.deepEqual([said.outcome, said.result, said.theme], ['successful', 'done', SHELL]);
    assert.equal((await site.ask(real, ['describe'])).deployed.seenBy, 'person');
  });

  test('rolled back while it is watched, it is gone', async (t) => {
    const site = await openSite(t, live());
    const { ended } = await watching(site, 60);
    await site.run(real, 'rollback');
    assert.match((await ended).error.message, /taken back by another order/);
    await isBack(site);
  });

  test('when the time is over it is taken back by itself', async (t) => {
    const site = await openSite(t, live());
    const { ended } = await watching(site, 6);
    assert.match((await ended).error.message, /Nobody confirmed it in time\. The website has its theme and Studio from before/);
    await isBack(site);
  });

  test('another order that is under way when the time is over does not keep it there', async (t) => {
    const site = await openSite(t, live());
    const { ended } = await watching(site, 6);
    const other = spawn('php', ['-r', '$file = fopen($argv[1], "c"); flock($file, LOCK_EX); echo "held"; sleep(9);', join(site.folder, 'lock')]);
    await once(other.stdout, 'data');
    assert.match((await ended).error.message, /Nobody confirmed it in time/);
    assert.notEqual(other.exitCode ?? other.signalCode, null, 'it did not wait for the other');
    await isBack(site);
  });

  test('when the command is stopped or its connection closes it is taken back', async (t) => {
    for (const signal of ['SIGHUP', 'SIGINT', 'SIGTERM']) {
      const site = await openSite(t, live());
      const { ended, command } = await watching(site, 60);
      command.kill(signal);
      assert.match((await ended).error.message, /The command was stopped before anyone confirmed it/, signal);
      await isBack(site);
    }
  });

  test('when the server itself stopped, the next run after the time takes it back, and puts nothing there again', async (t) => {
    const site = await openSite(t, live());
    const order = await site.order(real, 'connect', watched(6).change);
    const file = join(site.folder, 'the-same.json');
    await writeFile(file, JSON.stringify(order));
    const ended = site.ask(real, ['run', file]).catch((error) => error);
    await waits(site);
    site.command.kill('SIGKILL');
    await ended;
    // Nobody can make it longer.
    await refused(site, site.run(real, 'connect', instead), /on a live website\. Confirm it or roll it back/);
    while (Date.now() < Date.parse(order.window.until)) await sleep(200);
    assert.equal((await site.ask(real, ['describe'])).isOverdue, true);
    await assert.rejects(site.ask(real, ['run', file]), /nobody confirmed it in time/);
    await isBack(site);
    await refused(site, site.ask(real, ['run', file]), /window of this order ended/);
    await isBack(site);
  });

  test('one from before the website went live is overdue at once, and too late to confirm', async (t) => {
    const site = await openSite(t, live());
    const { target } = await site.order(real, 'connect');
    const then = { target: { ...target, environment: 'staging' } };
    assert.equal((await site.run(real, 'connect', { change: { ...then, replaces: 'diving' }, WEX_TEST_ENVIRONMENT: 'staging' })).outcome, 'unverified');
    await assert.rejects(site.run(real, 'confirm'), /nobody confirmed it in time/);
    await isBack(site);
  });

  test('taking it back keeps what the business has, also after its theme was chosen again', async (t) => {
    const settings = { 'admin-bar': true, 'page-title': true, 'exit-link': true };
    const site = await openSite(t, live({ host_settings: settings, host_foundation: { record: 'its own', website: 'its own' } }));
    const was = ofHost(await site.options());
    const { ended } = await watching(site, 6);
    await site.set({ stylesheet: 'diving' });
    await ended;
    assert.deepEqual({ ...ofHost(await site.options()), host_studio: undefined }, was);
    await rm(join(site.folder, 'themes', SHELL), { recursive: true });
    await isBack(site);
  });
});
