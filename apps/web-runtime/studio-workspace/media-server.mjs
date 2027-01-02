// The media library of the WEX Studio on this computer (ADR 0067). It is the PHP that a website gets, run by PHP's own server, so that there is one library and
// not two. Its files are in the kit's `.media`, which is not in git: the repository is public, and the pictures are not all WEX's to give away.
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { request as ask } from 'node:http';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { WEX_KIT_MEDIA_ADDRESS } from '@weerax/schemas';

export const MEDIA_PATH = '/__wex-media';
/** Where a template says that such a file is. There is no such website: on this computer the Studio shows it from the kit's own folder. */
export const MEDIA_ADDRESS = WEX_KIT_MEDIA_ADDRESS;
const TYPES = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf' };

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

/**
 * Answers what comes to `MEDIA_PATH`. PHP is started with the first question and ends with `stop`.
 * @param {string} kit its folder @param {{ php?: string }} [options]
 */
export function createMediaServer(kit, { php = 'php' } = {}) {
  /** @type {Promise<{ port: number } | null> | null} */
  let running = null;
  /** @type {import('node:child_process').ChildProcess | undefined} */
  let child;
  const key = randomBytes(32).toString('hex');
  const start = async () => {
    const port = await freePort();
    child = spawn(php, ['-d', 'display_errors=0', '-S', `127.0.0.1:${port}`, fileURLToPath(new URL('media-router.php', import.meta.url))], {
      env: { ...process.env, WEX_KIT: kit, WEX_MEDIA_ADDRESS: MEDIA_ADDRESS, WEX_MEDIA_KEY: key }, stdio: 'ignore',
    });
    const ended = new Promise((resolve) => { child.once('error', () => resolve(true)); child.once('exit', () => { running = null; resolve(true); }); });
    for (let tries = 0; tries < 100; tries += 1) {
      const isThere = await new Promise((resolve) => { ask({ port, host: '127.0.0.1', path: '/', method: 'HEAD' }, (answer) => { answer.resume(); resolve(true); }).on('error', () => resolve(false)).end(); });
      if (isThere) return { port };
      if (await Promise.race([ended, new Promise((resolve) => { setTimeout(resolve, 50, false); })])) return null;
    }
    child.kill();
    return null;
  };

  /** @param {import('node:http').IncomingMessage} request @param {import('node:http').ServerResponse} response */
  async function handler(request, response) {
    const refuse = (status, error) => { response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); response.end(JSON.stringify({ error })); };
    const { host = '' } = request.headers;
    if (!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)) return refuse(403, 'Local only.');
    const { pathname, search } = new URL(request.url ?? '/', 'http://local');
    const shown = /^\/public(\/wex-media\/ms-[a-z2-7]{16}\/md-[a-z2-7]{16}\.([a-z0-9]+))$/.exec(pathname);
    if (shown) {
      const file = join(kit, '.media/public', shown[1]);
      const size = await stat(file).then((found) => found.size, () => null);
      if (size === null) return refuse(404, 'This is no longer there.');
      response.writeHead(200, { 'content-type': TYPES[shown[2]] ?? 'application/octet-stream', 'content-length': size, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' });
      return createReadStream(file).on('error', () => response.destroy()).pipe(response);
    }
    running ??= start();
    const at = await running;
    if (!at) { running = null; return refuse(503, 'The media library needs PHP 8.2 or later on this computer.'); }
    const on = ask({ host: '127.0.0.1', port: at.port, method: request.method, path: `/${search}`, headers: request.headers }, (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    });
    on.on('error', () => { if (response.headersSent) response.destroy(); else refuse(502, 'The media library gave no answer.'); });
    response.on('close', () => on.destroy());
    request.pipe(on);
  }
  /** Writes a record of the kit that names a file of the library, while nobody can take that file away. Rejects with why not, and then nothing was written.
   * @param {string} file @param {string} text @param {boolean} isPublic */
  async function store(file, text, isPublic) {
    running ??= start();
    const at = await running;
    if (!at) { running = null; throw Object.assign(new Error('The media library needs PHP 8.2 or later on this computer.'), { status: 503 }); }
    const answer = await fetch(`http://127.0.0.1:${at.port}/store`, { method: 'POST', headers: { 'x-wex-key': key }, body: JSON.stringify({ file, text, isPublic }) });
    if (!answer.ok) throw Object.assign(new Error((await answer.json().catch(() => null))?.error ?? 'The record could not be stored.'), { status: answer.status });
  }
  return { handler, store, stopNow: () => { child?.kill(); }, stop: async () => { await running; child?.kill(); } };
}
