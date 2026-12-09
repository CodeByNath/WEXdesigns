import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('Every Header element icon comes from the system icon registry, with no inline SVG', async () => {
  // Every element icon comes from the system icon registry; no inline SVG.
  const elementIcons = await readFile(new URL('../src/admin-station-template-element-icons.js', import.meta.url), 'utf8');
  const { systemIconNames } = await import('../src/admin-station-system-icons.js');
  assert.doesNotMatch(elementIcons, /createElementNS|setAttribute\('d'/);
  for (const name of ['layers', 'columns', 'alignment-left', 'photo', 'star', 'plus', 'trash']) assert.ok(systemIconNames.has(name), name);
});
