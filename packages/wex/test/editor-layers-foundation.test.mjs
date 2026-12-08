import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

test('Editor Layers adds only references to existing Editor and root tokens', async () => {
  const directory = new URL('../src/foundations/', import.meta.url);
  const source = await readFile(new URL('editor-layers.css', directory), 'utf8');
  const files = (await readdir(directory)).filter((name) => name.endsWith('.css') && name !== 'editor-layers.css');
  const existing = (await Promise.all(files.map((name) => readFile(new URL(name, directory), 'utf8')))).join('\n');
  const names = new Set([...existing.matchAll(/(--wex-[\w-]+)\s*:/g)].map((match) => match[1]));
  const declarations = [...source.matchAll(/(--wex-editor-layers-[\w-]+):\s*([^;]+);/g)];
  assert.ok(declarations.length > 0);
  for (const [, name, value] of declarations) {
    assert.match(value, /^var\(--wex-[\w-]+\)$/, name);
    assert.ok(names.has(value.slice(4, -1)), `${name} references a registered token`);
  }
});
