import assert from 'node:assert/strict';
import test from 'node:test';

import { WexConnectionsSchema } from '../dist/index.js';

const about = Object.fromEntries(['provider', 'purpose', 'resources', 'runs', 'permissions', 'ifApproved', 'ifDeclined'].map((part) => [part, `Words of ${part}.`]));
const one = { id: 'scroll', name: 'Moving Header', about, status: 'ask', reason: null, decision: null, offer: 'offer-1' };
const unknown = { id: null, name: 'other.js', about: null, status: 'unavailable', reason: 'Not known here.', decision: null, offer: null };
const takes = (...connections) => WexConnectionsSchema.safeParse({ mayDecide: true, connections }).success;

test('what a host has is taken, with who decided and one it does not know', () => {
  assert.equal(takes(), true);
  assert.equal(takes(one, unknown), true);
  assert.equal(takes({ ...one, status: 'active', decision: { is: 'approved', by: null, at: '2026-12-31T00:00:00+00:00' } }), true);
});

test('nobody is asked to approve what is not told in full, or without the offer that was shown', () => {
  for (const part of Object.keys(about)) {
    const { [part]: _left, ...rest } = about;
    assert.equal(takes({ ...one, about: rest }), false, part);
    assert.equal(takes({ ...one, about: { ...about, [part]: ' ' } }), false, part);
  }
  for (const lacking of [{ about: null }, { offer: null }, { id: null }]) assert.equal(takes({ ...one, ...lacking }), false);
  assert.equal(takes({ ...one, status: 'maybe' }), false);
  assert.equal(takes({ ...one, credential: 'key' }), false);
  assert.equal(takes(one, one), false);
});
