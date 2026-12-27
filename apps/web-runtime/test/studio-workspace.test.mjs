import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { createKitFoundationAdapter, createKitTemplateAdapter, KIT_PATH } from '../studio-workspace/kit-adapters.js';
import { createKitFiles, createKitHandler, KIT_PATH as SERVED } from '../studio-workspace/kit-files.mjs';

const template = (id, name) => ({
  schema: 'wex-template-configuration@2', id, kind: 'header', ...(name ? { name } : {}),
  roots: [{ id: 'el-aaaaaaaaaaaaaaaa', type: 'div', settings: {}, children: [] }],
});

/** A workspace server over a folder of its own, and a browser's fetch to it. */
async function workspace(t) {
  const folder = await mkdtemp(join(tmpdir(), 'wex-kit-'));
  const handler = createKitHandler(createKitFiles(folder));
  const server = createServer((request, response) => { request.url = request.url.slice(KIT_PATH.length) || '/'; void handler(request, response); });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  t.after(async () => { server.close(); await rm(folder, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const request = (path, options = {}, headers = {}) => fetch(origin + path, { ...options, headers: { ...options.headers, origin, ...headers } });
  return { folder, request };
}

test('the workspace keeps templates in the kit files, and what is saved is there for the next Studio', async (t) => {
  assert.equal(KIT_PATH, SERVED);
  const { folder, request } = await workspace(t);
  const adapter = createKitTemplateAdapter(request);
  assert.deepEqual(await adapter.load('header'), { template: null, published: null });
  assert.deepEqual(await adapter.list(), []);
  assert.equal((await adapter.save(template('header'))).persisted, true);
  assert.equal((await adapter.save(template('header-el-bbbbbbbbbbbbbbbb', 'Main header'))).persisted, true);
  const again = createKitTemplateAdapter(request);
  assert.deepEqual(await again.load('header'), { template: template('header'), published: null });
  assert.deepEqual((await again.list()).map(({ name }) => name), [undefined, 'Main header']);
  await again.publish(template('header'));
  assert.deepEqual((await readdir(join(folder, 'templates'))).sort(), ['header-el-bbbbbbbbbbbbbbbb.saved.json', 'header.published.json', 'header.saved.json']);
  assert.deepEqual(JSON.parse(await readFile(join(folder, 'templates/header.saved.json'), 'utf8')), template('header'));
  await again.remove('header');
  assert.deepEqual(await again.load('header'), { template: null, published: null });
});

test('the Foundation of the kit is kept too', async (t) => {
  const { request } = await workspace(t);
  const adapter = createKitFoundationAdapter(request);
  assert.deepEqual(await adapter.load(), { profile: null, published: null });
  const profile = { schema: 'wex-foundation-profile@1', colours: {} };
  assert.equal((await adapter.save(profile)).persisted, true);
  assert.deepEqual((await adapter.load()).profile, profile);
});

test('what is not a record, not its own, or not from the Studio is refused and changes nothing', async (t) => {
  const { folder, request } = await workspace(t);
  const adapter = createKitTemplateAdapter(request);
  await adapter.save(template('header'));
  const before = await readFile(join(folder, 'templates/header.saved.json'), 'utf8');
  const put = (path, body, headers) => request(KIT_PATH + path, { method: 'PUT', body, headers: { 'content-type': 'application/json' } }, headers);
  const good = JSON.stringify(template('header'));
  const cases = [
    [put('/templates/header/saved', '{'), 400],
    [put('/templates/header/saved', '{}'), 422],
    [put('/templates/footer/saved', good), 422],
    [put('/templates/header/other', good), 404],
    [put('/templates/..%2Fheader/saved', good), 422],
    [put('/templates/header/saved', good, { origin: 'https://example.test' }), 403],
    [put('/templates/header/saved', good, { 'content-type': 'text/plain' }), 403],
    [put('/templates/header/saved', `"${'a'.repeat(1024 * 1024)}"`), 413],
  ];
  for (const [answer, status] of cases) assert.equal((await answer).status, status);
  assert.deepEqual(await readdir(join(folder, 'templates')), ['header.saved.json']);
  assert.equal(await readFile(join(folder, 'templates/header.saved.json'), 'utf8'), before);
});
