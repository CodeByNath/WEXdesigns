import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

import { elementRegistration } from '../src/registrations/elements.mjs';

const folder = new URL('../src/foundations/', import.meta.url);
const foundation = readdirSync(folder, { recursive: true }).filter((file) => file.endsWith('.css')).map((file) => readFileSync(new URL(file, folder), 'utf8')).join('\n');
const choices = (id) => elementRegistration.properties.find((property) => property.id === id).choices;
/** A length token's pixels. */
const pixels = (token) => {
  const [, size, unit] = new RegExp(`${token}:\\s*([\\d.]+)(rem|px)`).exec(foundation);
  return Number(size) * (unit === 'rem' ? 16 : 1);
};

test('every registered token is a WEX token', () => {
  const tokens = elementRegistration.properties.flatMap((property) => property.choices.flatMap(({ token }) => token ?? []));
  assert.ok(tokens.length > 0);
  for (const token of tokens) assert.ok(foundation.includes(`${token}:`), token);
});

test('every spacing token is offered, and a name that is a size is its token\'s size', () => {
  const spaces = [...foundation.matchAll(/--wex-space-(\d+):/g)].map(([, size]) => size);
  for (const id of ['padding', 'column-gap', 'row-gap']) assert.deepEqual(choices(id).map(({ code }) => code), ['0', ...spaces]);
  for (const id of ['padding', 'radius', 'border', 'width']) {
    for (const { name, token } of choices(id)) if (token) assert.equal(pixels(token), Number(/(\d+)(?:px)?$/.exec(name)[1]), `${id} ${name}`);
  }
  assert.equal(choices('background').length, 18);
});

test('Text has every type, size, line height and weight of the Foundation, and each type only the weights it has', () => {
  const all = (pattern) => [...new Set([...foundation.matchAll(pattern)].map(([, code]) => code))].sort();
  const codes = (id) => choices(id).map(({ code }) => code).sort();
  assert.deepEqual(codes('type'), all(/--wex-type-((?:heading|title|navigation|body)-(?:small|default|large))-font-size:/g));
  assert.deepEqual(codes('size'), all(/--wex-type-size-(\d+):/g));
  assert.deepEqual(codes('line-height'), all(/--wex-type-line-height-(\d+):/g));
  assert.deepEqual(codes('weight'), all(/--wex-type-weight-([a-z]+):/g));
  for (const { code, limits } of choices('type')) {
    assert.deepEqual([...limits.weight].sort(), all(new RegExp(`\\.wex-type-${code}-(light|regular|semibold)\\b`, 'g')), code);
  }
});
