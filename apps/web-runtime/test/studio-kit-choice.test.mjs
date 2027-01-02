import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { hydrateReleaseManifest } from '../../../tooling/scripts/studio-release.mjs';
import { proveKit } from '../studio-workspace/kit-proof.mjs';

const runtime = fileURLToPath(new URL('..', import.meta.url));

/** What a build of the Studio has: every script of it, the kit it lists, and whether that is proven to be the one it offers. */
async function build(t, kit) {
  const folder = await mkdtemp(join(tmpdir(), 'wex-studio-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const { WEX_STUDIO_KIT: _, ...env } = process.env;
  execFileSync(join(runtime, 'node_modules/.bin/vite'), ['build', '--config', 'vite.studio-host.config.ts', '--outDir', folder], { cwd: runtime, env: { ...env, ...(kit ? { WEX_STUDIO_KIT: kit } : {}) }, stdio: 'pipe' });
  const scripts = (await readdir(join(folder, 'assets'))).filter((name) => name.endsWith('.js'));
  const listed = JSON.parse(await readFile(join(folder, 'kit.json'), 'utf8'));
  await hydrateReleaseManifest(folder, { releaseId: `wex-studio-v1-${'1'.repeat(40)}`, sourceSha: '1'.repeat(40) });
  await proveKit(folder, listed);
  return { script: (await Promise.all(scripts.map((name) => readFile(join(folder, 'assets', name), 'utf8')))).join('\n'), kit: listed };
}
const elementsIn = (text) => [...new Set(text.match(/\bel-[a-z2-7]{16}\b/g))].sort();

test('a Studio built without a kit offers none and has nothing of one, and as before it has the scuba kit', async (t) => {
  const none = await build(t, 'none');
  assert.deepEqual([none.kit.id, none.kit.parts, none.kit.foundation.contents], ['none', [], { colours: {}, custom: [], settings: {} }]);
  assert.deepEqual(elementsIn(none.script), []);
  // Only the version of having none.
  assert.doesNotMatch(none.script.replace(none.kit.version, ''), /sha256-[0-9a-f]{64}|kits\/scuba/);

  const usual = await build(t);
  assert.equal(usual.kit.id, 'scuba');
  // `proveKit` has found exactly this kit in the script: the deployment package relies on it (`kit-selection.mjs`).
  assert.ok(elementsIn(usual.script).length > 0);
  assert.deepEqual(elementsIn(usual.script), elementsIn(JSON.stringify(usual.kit.parts)));
  for (const { digest } of usual.kit.parts) assert.ok(usual.script.includes(digest));
  // And what is of that kit's own words and colours is only there with it.
  const own = [...usual.kit.foundation.contents.custom.map(({ id }) => id), ...usual.kit.parts.map(({ digest }) => digest)];
  for (const each of own) assert.ok(usual.script.includes(each) && !none.script.includes(each), each);
});

test('a kit that is not there stops the build', async (t) => {
  for (const kit of ['nothing', '../kits/scuba']) await assert.rejects(build(t, kit), /There is no kit/, kit);
});
