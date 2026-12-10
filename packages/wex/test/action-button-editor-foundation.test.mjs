import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

test('Action Button Editor mode references only existing tokens and brings no visual values', async () => {
  const directory = new URL('../src/foundations/', import.meta.url);
  const source = await readFile(new URL('action-button-editor.css', directory), 'utf8');
  const index = await readFile(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(index, /@import "\.\/foundations\/action-button-editor\.css";/);
  const files = (await readdir(directory, { recursive: true })).filter((name) => name.endsWith('.css') && name !== 'action-button-editor.css');
  const existing = (await Promise.all(files.map((name) => readFile(new URL(name, directory), 'utf8')))).join('\n');
  const names = new Set([...existing.matchAll(/(--wex-[\w-]+)\s*:/g)].map((match) => match[1]));
  const declarations = [...source.matchAll(/(--wex-action-button-editor-[\w-]+):\s*([^;]+);/g)];
  assert.equal(declarations.length, 4);
  for (const [, name, value] of declarations) {
    assert.match(value, /^var\(--wex-[\w-]+\)$/, name);
    assert.ok(names.has(value.slice(4, -1)), `${name} references a registered token`);
  }
  assert.doesNotMatch(source.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgb\(|hsl\(|\d+(?:px|rem)/i);
  // Stacked is a square that fills its column, never a fixed side.
  assert.match(source, /\.wex-action-button-editor--stacked \{[^}]*inline-size: 100%;\s*aspect-ratio: 1;/);
  assert.doesNotMatch(source, /stacked-size/);
  for (const selector of ['', '--stacked', '--stretched']) assert.ok(source.includes(`.wex-action-button-editor${selector} {`), selector);
});
