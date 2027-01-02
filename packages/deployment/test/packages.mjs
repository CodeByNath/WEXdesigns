import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { packageFiles, writePackage } from '../scripts/deployment-package.mjs';

export const pointer = JSON.parse(await readFile(new URL('../../../apps/web-runtime/public/studio-releases/staging-pointer.json', import.meta.url), 'utf8'));
export const sourceSha = 'a'.repeat(40);

/** Version 1, a later one with a later shell and an earlier Studio release, and one that is not a trial. */
export async function openPackages() {
  const folder = await mkdtemp(join(tmpdir(), 'wex-package-'));
  const make = async (name, from) => {
    const files = await packageFiles({ releaseId: pointer.releaseId, sourceSha, trial: true, version: '1.0.0', ...from });
    await writePackage(join(folder, name), files);
    return { folder: join(folder, name), files, manifest: JSON.parse(files['manifest.json']), digest: sha384(files['manifest.json']) };
  };
  const one = await make('one', {});
  const shell = Object.fromEntries(Object.entries(one.files).flatMap(([path, text]) => (path.startsWith('shell/') ? [[path.slice(6), text.replaceAll('1.0.0', '1.1.0')]] : [])));
  return {
    one, make,
    two: await make('two', { version: '1.1.0', shell, releaseId: pointer.previous.releaseId }),
    real: await make('real', { trial: false }),
    done: () => rm(folder, { recursive: true, force: true }),
  };
}
