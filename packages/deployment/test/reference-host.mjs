import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const at = (name) => fileURLToPath(new URL(`reference-host/${name}`, import.meta.url));

/** What is on the server, and not in the package. */
const deploy = fileURLToPath(new URL('../server/wex-deploy.php', import.meta.url));

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

/** A new website in a folder of its own, with a server of its own, both gone after the test. */
export async function openSite(t, { theme = 'twentytwentyfive', options = {}, environment = 'local', env: more = {}, privately } = {}) {
  const folder = await mkdtemp(join(tmpdir(), 'wex-site-'));
  const address = `http://127.0.0.1:${await freePort()}`;
  // Beside the website, as a server should have it.
  const own = await mkdtemp(join(tmpdir(), 'wex-private-'));
  const env = { ...process.env, WEX_TEST_PRIVATE: privately?.(folder) ?? join(own, 'files'), WEX_TEST_SITE: folder, WEX_TEST_ADDRESS: address, WEX_TEST_ENVIRONMENT: environment, ...more };
  // Without its memory of files, as tests change a theme's.
  const server = spawn('php', ['-d', 'opcache.enable=0', '-S', address.slice(7), at('site.php')], { env, cwd: folder, stdio: 'ignore', detached: true });
  // With its workers, where it has some.
  t.after(async () => { process.kill(-server.pid); await rm(folder, { recursive: true, force: true }); await rm(own, { recursive: true, force: true }); });

  await mkdir(join(folder, 'themes', theme), { recursive: true });
  await writeFile(join(folder, 'themes', theme, 'style.css'), `/* Theme Name: ${theme} */`);
  await writeFile(join(folder, 'themes', theme, 'index.php'), `<!DOCTYPE html><html><head><title>x</title></head><body>The ${theme} theme</body></html>`);
  let target;
  const site = {
    folder, address, privately: env.WEX_TEST_PRIVATE,
    /** As the host stores a record of its own. */
    store: async (name, text, more = {}) => { try { const answer = await fetch(`${address}/?store`, { method: 'POST', body: JSON.stringify({ name, text, ...more }) }); return { status: answer.status, ...await answer.json() }; } catch { return { status: 0 }; } },
    options: async () => JSON.parse(await readFile(join(folder, 'options.json'), 'utf8')),
    set: async (more) => writeFile(join(folder, 'options.json'), JSON.stringify({ ...await site.options(), ...more })),
    page: async () => { const answer = await fetch(address); return { status: answer.status, text: await answer.text() }; },
    /** What the installer of a package says. Rejects with its words. */
    async ask(pack, [does, more = pack.digest], env2 = {}) {
      try {
        const running = run('php', [at('run.php'), deploy, does, pack.folder, more], { env: { ...env, ...env2 } });
        if (does === 'run') site.command = running.child;
        const { stdout } = await running;
        return JSON.parse(stdout);
      } catch (error) {
        // 2 is an answer: unverified.
        if (error.code === 2) return JSON.parse(error.stdout);
        throw new Error(error.signal ?? error.stderr.trim(), { cause: error });
      }
    },
    async order(pack, action, change = {}) {
      // The same for every package, as it is the website's.
      target ??= (await site.ask(pack, ['describe'])).target;
      return { schema: 'wex-deployment-order@1', action, target, package: pack.digest, replaces: null, window: null, ...change };
    },
    async run(pack, action, { change, ...env2 } = {}) {
      const file = join(folder, 'order.json');
      await writeFile(file, JSON.stringify(await site.order(pack, action, change)));
      return site.ask(pack, ['run', file], env2);
    },
  };
  await writeFile(join(folder, 'options.json'), JSON.stringify({ stylesheet: theme, ...options }));
  for (let tries = 0; ; tries += 1) {
    try { await fetch(address, { redirect: 'manual' }); break; } catch (error) { if (tries > 100) throw error; await new Promise((done) => { setTimeout(done, 50); }); }
  }
  return site;
}

export const ofHost = ({ stylesheet, host_studio, host_foundation, host_settings }) => ({ stylesheet, host_studio, host_foundation, host_settings });
/** It is refused in these words, and the website is as it was. */
export async function refused(site, work, words) {
  const was = ofHost(await site.options());
  await assert.rejects(work, words);
  assert.deepEqual(ofHost(await site.options()), was);
}
