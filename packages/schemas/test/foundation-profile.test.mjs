import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  unregisteredInFoundation,
  WEX_FOUNDATION_PROFILE_SCHEMA,
  WexFoundationProfileLoadResultSchema,
  WexFoundationProfileReceiptSchema,
  WexFoundationProfileSchema,
} from '../dist/index.js';

const profile = (colours) => ({ schema: WEX_FOUNDATION_PROFILE_SCHEMA, colours });

test('a Foundation profile records only the changed root colours', () => {
  assert.equal(WexFoundationProfileSchema.safeParse(profile({})).success, true);
  assert.deepEqual(WexFoundationProfileSchema.parse(profile({ accent: '#754bf0' })).colours, { accent: '#754bf0' });
  for (const colours of [{ brand: '#754bf0' }, { accent: '754bf0' }, { accent: '#754BF0' }, { accent: '#fff' }, { accent: 'red' }]) {
    assert.equal(WexFoundationProfileSchema.safeParse(profile(colours)).success, false);
  }
  assert.equal(WexFoundationProfileSchema.safeParse({ ...profile({}), tokens: {} }).success, false);
});

test('a Foundation profile records the swatches a business added, each with a unique id', () => {
  const swatch = { id: 'a1', group: 'base', name: 'Brand', value: '#754bf0' };
  const withCustom = (custom) => WexFoundationProfileSchema.safeParse({ ...profile({}), custom }).success;
  assert.equal(withCustom([swatch, { ...swatch, id: 'b2', group: 'system' }]), true);
  for (const bad of [{ ...swatch, name: ' ' }, { ...swatch, group: 'other' }, { ...swatch, value: '754bf0' }, { ...swatch, id: 'A 1' }, { ...swatch, extra: 1 }]) {
    assert.equal(withCustom([bad]), false);
  }
  assert.equal(withCustom([swatch, swatch]), false);
});

test('a save needs a valid receipt; load returns the saved and published profiles or null', () => {
  assert.equal(WexFoundationProfileReceiptSchema.safeParse({ persisted: true, revision: 1 }).success, true);
  assert.equal(WexFoundationProfileReceiptSchema.safeParse({ persisted: false, revision: 1 }).success, false);
  assert.equal(WexFoundationProfileLoadResultSchema.safeParse({ profile: null, published: null }).success, true);
  assert.equal(WexFoundationProfileLoadResultSchema.safeParse({ profile: null }).success, false);
  assert.equal(WexFoundationProfileLoadResultSchema.safeParse({}).success, false);
});

const fixtures = JSON.parse(await readFile(new URL('../../../docs/integration/foundation-profile-fixtures.json', import.meta.url), 'utf8'));

test('both versions are read as the fixtures given to a host say, and come back as they were', () => {
  for (const { name, accepted, record } of fixtures.records) {
    const result = WexFoundationProfileSchema.safeParse(record);
    assert.equal(result.success, accepted, name);
    if (accepted) assert.deepEqual(result.data, record, name);
  }
});

test('settings the registration does not have are named, not refused', () => {
  const property = (id, codes, more = {}) => ({ id, devices: 'follow', choices: codes.map((code) => ({ code, name: code })), ...more });
  const registration = {
    properties: [property('weight', ['light', 'bold']), property('tag', ['nav'], { devices: 'all' }),
      { ...property('type', []), choices: [{ code: 'title', name: 'Title', limits: { weight: ['light'] } }] }],
    foundation: [{ id: 'title', name: 'Title', fixed: { type: 'title' }, properties: ['weight', 'tag'] }],
  };
  const unregistered = (settings) => unregisteredInFoundation({ schema: 'wex-foundation-profile@2', colours: {}, settings }, registration);
  assert.deepEqual(unregistered({ title: { desktop: { weight: 'light' }, all: { tag: 'nav' } } }), []);
  assert.deepEqual(unregistered({ title: { mobile: { weight: 'bold' } } }), ['title: mobile weight bold']);
  assert.deepEqual(unregistered({ title: { desktop: { tag: 'nav', type: 'title' } } }), ['title: desktop tag nav', 'title: desktop type title']);
  assert.deepEqual(unregistered({ other: { desktop: { weight: 'light' } } }), ['target other']);
  assert.deepEqual(unregisteredInFoundation(profile({}), registration), []);
});
