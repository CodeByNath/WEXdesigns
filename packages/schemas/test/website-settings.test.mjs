import assert from 'node:assert/strict';
import test from 'node:test';

import { WEX_WEBSITE_SETTINGS, WexWebsiteSettingsSchema } from '../dist/index.js';

const on = { id: 'admin-bar', value: true, reason: null };
const takes = (change = {}, ...settings) => WexWebsiteSettingsSchema.safeParse({ platform: 'WordPress', mayChange: true, revision: '1', settings, ...change }).success;

test('a website says what is on, what it cannot do and why, and may know settings of a later Studio', () => {
  assert.deepEqual(WEX_WEBSITE_SETTINGS, ['admin-bar', 'page-title', 'exit-link']);
  assert.equal(takes(), true);
  assert.equal(takes({}, on, { id: 'page-title', value: null, reason: 'This theme prints its own.' }, { id: 'exit-link', value: null, reason: null }), true);
  assert.equal(takes({}, on, { id: 'of-a-later-studio', value: false, reason: null }), true);
});

test('what is not clear is refused', () => {
  assert.equal(takes({}, on, on), false);
  assert.equal(takes({}, { ...on, value: 'on' }), false);
  assert.equal(takes({}, { ...on, reason: 'On, but not really.' }), false);
  assert.equal(takes({}, { ...on, secret: 'key' }), false);
  for (const change of [{ revision: '' }, { platform: ' ' }, { mayChange: undefined }]) assert.equal(takes(change, on), false);
});
