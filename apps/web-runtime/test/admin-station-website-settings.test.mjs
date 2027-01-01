import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { WEX_WEBSITE_SETTINGS, WexWebsiteSettingsSchema } from '@weerax/schemas';
import { createWebsiteSettingsStore, setWebsiteSettingsAdapter, websiteSettingsFor } from '../src/admin-station-website-settings-state.js';
import { createTestWebsiteSettingsAdapter } from '../studio-host/website-settings-test-adapter.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const [view, state, css, profile] = ['website-settings.js', 'website-settings-state.js', 'website-settings.css', 'profile.js'].map((name) => read(`../src/admin-station-${name}`));
const storage = () => { const held = new Map(); return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } }; };
const opened = async (given, kept = storage()) => { const store = createWebsiteSettingsStore(createTestWebsiteSettingsAdapter(kept, { state: given })); await store.load(); return store; };
const values = (store) => store.rows().map(({ value }) => value);

test('every setting is shown as the website has it, and connecting or reading changes none', async () => {
  const kept = storage();
  const store = await opened('ready', kept);
  await store.load();
  assert.deepEqual(store.rows().map(({ id, name }) => [id, name]), [['admin-bar', 'WordPress admin bar'], ['page-title', 'WordPress page title'], ['exit-link', 'Exit to WordPress']]);
  assert.deepEqual(store.rows().map(({ id }) => id), [...WEX_WEBSITE_SETTINGS]);
  assert.deepEqual(values(store), [true, true, true]);
  assert.equal(kept.held.size, 0);
});

test('a change is saved for the website, one setting at a time, and is there when it is read again', async () => {
  const kept = storage();
  const store = await opened('ready', kept);
  assert.equal(await store.save('admin-bar', false), null);
  assert.equal(await store.save('exit-link', false), null);
  assert.deepEqual(values(store), [false, true, false]);
  assert.deepEqual(values(await opened('ready', kept)), [false, true, false]);
  assert.equal(await store.save('exit-link', true), null);
  assert.equal(store.valueOf('exit-link'), true);
});

test('a change that is not stored is told in the website\'s words, and what is stored is shown', async () => {
  for (const [given, words] of [['refuse', /could not store this/], ['ignore', /did not change this/], ['changed', /changed since you opened them/], ['reader', /Only an administrator/]]) {
    const store = await opened(given);
    assert.match(await store.save('admin-bar', false), words, given);
    assert.deepEqual([store.state().known, values(store)], [true, [true, true, true]], given);
  }
});

test('two Studios: the second change, made on what is no longer true, is refused and shows the first', async () => {
  const kept = storage();
  const [one, two] = [await opened('ready', kept), await opened('ready', kept)];
  assert.equal(await one.save('page-title', false), null);
  assert.match(await two.save('admin-bar', false), /changed since/);
  assert.deepEqual(values(two), [true, false, true]);
  assert.equal(await two.save('admin-bar', false), null);
});

test('without an answer nothing is known, and a change then cannot be taken for saved', async () => {
  const failing = await opened('fail');
  assert.deepEqual([failing.state().known, failing.state().problem, failing.rows()], [false, 'The website gave no answer.', []]);
  assert.match(await failing.save('admin-bar', false), /could not be read/);
  const good = await createTestWebsiteSettingsAdapter(storage()).load();
  let answers = [good];
  const lost = createWebsiteSettingsStore({ load: async () => { const next = answers.shift(); if (!next) throw new Error(); return next; }, save: async () => { throw new Error(); } });
  await lost.load();
  assert.equal(await lost.save('admin-bar', false), 'It is not known whether this was saved.');
  assert.deepEqual([lost.state().known, values(lost)], [false, [true, true, true]]);
  answers = [{ ...good, mayChange: 'yes' }];
  assert.equal(await lost.load(), false);
  assert.equal(lost.state().problem, 'The settings of this website could not be read.');
});

test('what a website cannot do has no value, whether it says so or leaves it out, and one of a later Studio is not shown', async () => {
  assert.deepEqual((await opened('partly')).rows().map(({ value, reason }) => [value, reason]), [[true, null], [null, 'This theme prints its own titles.'], [null, null]]);
  const later = createTestWebsiteSettingsAdapter(storage(), { state: 'later' });
  assert.equal(WexWebsiteSettingsSchema.parse(await later.load()).settings.length, 4);
  assert.deepEqual(values(await opened('later')), [true, true, true]);
  assert.match(view, /if \(value === null\) \{[\s\S]*?Not available on this website\.[\s\S]*?return row;/);
});

test('the account menu follows the website, and is as before without an adapter', () => {
  const [without, other, having] = [{}, {}, {}];
  setWebsiteSettingsAdapter(other, { load() {} });
  setWebsiteSettingsAdapter(having, createTestWebsiteSettingsAdapter(storage()));
  assert.deepEqual([without, other, having].map((shell) => websiteSettingsFor(shell) !== null), [false, false, true]);
  assert.match(profile, /settings\.disabled = !website \|\| \(known && !now\?\.mayChange\);/);
  // The Modal closes with a click outside it, and the click that opens it is one.
  assert.match(profile, /event\.stopPropagation\(\);\s*closeProfile\(\);\s*openWebsiteSettings\(shell, trigger\);/);
  // Only what the website stored takes the way out away: not a failure, nor a setting it does not have.
  assert.match(profile, /if \(website\?\.valueOf\('exit-link'\) === false\) exit\.remove\(\);/);
});

test('WEX names no platform and keeps nothing itself, and the Modal and the switch are the shared ones', () => {
  for (const source of [view, state, read('../src/admin-station-host-state.js'), read('../../../packages/schemas/src/settings/website-settings.schema.ts')]) {
    assert.doesNotMatch(source, /wordpress|wp-admin|innerHTML|\.style\b|setProperty|fetch\(|localStorage|sessionStorage|qsd|scuba/i);
  }
  assert.match(view, /openAdminModalEditor\(shell, \{/);
  assert.match(view, /createPropertyControl\(document, \{ control: 'switch'/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|\d+px|!important/i);
  assert.match(read('../src/admin-station.css'), /@import "\.\/admin-station-website-settings\.css";/);
});
