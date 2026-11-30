import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { hexToHsv, hsvToHex, inkFor, parseHex } from '../src/admin-station-colour-math.js';
import { createTestFoundationProfileAdapter } from '../studio-host/foundation-profile-test-adapter.js';

// The store imports the schema package by name, which resolves to its build.
const { createFoundationProfileStore } = await import('../src/admin-station-foundation-profile.js');

const memory = () => { const items = new Map(); return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) }; };

/** One finished change, as the picker records it. */
const change = (store, name, value) => { const before = store.value(name); store.preview(name, value); store.commit(name, before); };

test('colour conversions read short and long HEX and round trip', () => {
  assert.equal(parseHex(' 754BF0 '), '#754bf0');
  assert.equal(parseHex('#fff'), '#ffffff');
  for (const value of ['', '#12', 'red', '#1234567']) assert.equal(parseHex(value), null);
  for (const hex of ['#000000', '#ffffff', '#0f62fe', '#f1c21b', '#24a148', '#da1e28', '#754bf0']) assert.equal(hsvToHex(hexToHsv(hex)), hex);
  assert.equal(inkFor('#ffffff'), 'black');
  assert.equal(inkFor('#f1c21b'), 'black');
  assert.equal(inkFor('#000000'), 'white');
  assert.equal(inkFor('#0f62fe'), 'white');
});

test('each colour has its own undo steps, and reset returns the WEX value', () => {
  const store = createFoundationProfileStore(null);
  change(store, 'accent', '#111111');
  change(store, 'accent', '#222222');
  change(store, 'black', '#333333');
  store.undo('accent');
  assert.equal(store.value('accent'), '#111111');
  assert.equal(store.value('black'), '#333333');
  store.reset('accent');
  assert.equal(store.value('accent'), null);
  assert.deepEqual(store.profile().colours, { black: '#333333' });
  store.undo('accent');
  assert.equal(store.value('accent'), '#111111');
  store.undo('accent');
  assert.equal(store.value('accent'), null);
  assert.equal(store.canUndo('accent'), false);
});

test('without a host adapter nothing is reported as saved or publishable', async () => {
  const store = createFoundationProfileStore(null);
  assert.equal(await store.save('accent'), 'unchanged');
  change(store, 'accent', '#754bf0');
  assert.equal(store.isDirty('accent'), true);
  assert.equal(store.isPublishable('accent'), false);
  assert.equal(await store.save('accent'), 'unsaved');
  assert.equal(await store.publish('accent'), 'unsaved');
});

const stored = (storage, key) => JSON.parse(storage.getItem(key)).colours;

test('save and publish write one colour record, and a new session reads them back', async () => {
  const storage = memory();
  const store = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  assert.equal(await store.save('accent'), 'unchanged');
  change(store, 'accent', '#754bf0');
  change(store, 'black', '#111111');
  assert.equal(await store.save('accent'), 'saved');
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile'), { accent: '#754bf0' });
  assert.equal(store.isDirty('accent'), false);
  assert.equal(store.isDirty('black'), true);
  assert.equal(store.isPublishable('accent'), true);
  assert.equal(await store.publish('accent'), 'published');
  assert.equal(store.isPublishable('accent'), false);
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile-published'), { accent: '#754bf0' });

  const next = createFoundationProfileStore(createTestFoundationProfileAdapter(storage));
  await next.load();
  assert.deepEqual(next.profile(), { schema: 'wex-foundation-profile@1', colours: { accent: '#754bf0' } });
  assert.equal(next.isPublishable('accent'), false);
  next.reset('accent');
  assert.equal(next.isDirty('accent'), true);
  assert.equal(await next.publish('accent'), 'published');
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile'), {});
  assert.deepEqual(stored(storage, 'wex-fixture-foundation-profile-published'), {});
});

test('a rejected write fails, and a profile that cannot be read is never overwritten', async () => {
  const rejecting = createFoundationProfileStore(createTestFoundationProfileAdapter(memory(), { fail: true }));
  change(rejecting, 'accent', '#754bf0');
  assert.equal(await rejecting.save('accent'), 'failed');
  assert.equal(await rejecting.publish('accent'), 'failed');
  assert.equal(rejecting.isDirty('accent'), true);
  let writes = 0;
  const write = async () => { writes += 1; return { persisted: true, revision: 1 }; };
  const unreadable = createFoundationProfileStore({ load: async () => { throw new Error('offline'); }, save: write, publish: write });
  change(unreadable, 'accent', '#754bf0');
  assert.equal(await unreadable.publish('accent'), 'failed');
  assert.equal(writes, 0);
});

test('the picker uses no inline CSS, and the profile never writes a token', async () => {
  const sources = await Promise.all([
    'admin-station-colour-picker.js', 'admin-station-colour-editor.js', 'admin-station-modal-editor.js', 'admin-station-colour-math.js', 'admin-station-foundation-profile.js', 'admin-station-foundation.js',
  ].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));
  sources.forEach((source) => assert.doesNotMatch(source, /\.style\b|setProperty|setAttribute\('style'|innerHTML|adoptedStyleSheets|localStorage/));
  const css = await readFile(new URL('../src/admin-station-colour-picker.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|--wex-[a-z-]+:/i);
});
