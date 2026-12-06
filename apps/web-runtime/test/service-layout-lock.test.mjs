import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// Service layout lock (Owner-directed, 6 December 2026): the service Drawer and every file it uses stay exactly as
// released. Any change to a locked file fails here. Only the Owner may unlock a file, by updating
// `service-layout.lock.json` in the same commit.
const root = new URL('../../../', import.meta.url);
const lock = JSON.parse(await readFile(new URL('./service-layout.lock.json', import.meta.url), 'utf8'));

test('the service layout files are unchanged (Owner lock)', async () => {
  const changed = [];
  for (const [file, digest] of Object.entries(lock.files)) {
    const actual = createHash('sha256').update(await readFile(new URL(file, root))).digest('hex');
    if (actual !== digest) changed.push(file);
  }
  assert.deepEqual(changed, [], `Locked service files changed: ${changed.join(', ')}`);
});
