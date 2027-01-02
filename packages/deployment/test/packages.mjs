import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { sha384 } from '../../../tooling/scripts/studio-release.mjs';
import { packageFiles, writePackage } from '../scripts/deployment-package.mjs';
import { asMade, EARLIER, makeRelease, RELEASE } from './releases.mjs';

export const sourceSha = 'a'.repeat(40);

/** Version 1, a later one with a later shell and an earlier Studio release, and one that is not a trial. None has a kit. */
export async function openPackages() {
  const folder = await mkdtemp(join(tmpdir(), 'wex-package-'));
  const releaseRoot = join(folder, 'releases');
  for (const releaseId of [RELEASE, EARLIER]) await makeRelease(releaseRoot, releaseId);
  const make = async (name, from) => {
    const files = await packageFiles({ releaseRoot, releaseId: RELEASE, sourceSha, trial: true, version: '1.0.0', choice: null, approvals: [], prove: asMade, ...from });
    await writePackage(join(folder, name), files);
    return { folder: join(folder, name), files, manifest: JSON.parse(files['manifest.json']), digest: sha384(files['manifest.json']) };
  };
  const one = await make('one', {});
  const shell = Object.fromEntries(Object.entries(one.files).flatMap(([path, text]) => (path.startsWith('shell/') ? [[path.slice(6), text.replaceAll('1.0.0', '1.1.0')]] : [])));
  return {
    one, make, releaseRoot,
    two: await make('two', { version: '1.1.0', shell, releaseId: EARLIER }),
    real: await make('real', { trial: false }),
    done: () => rm(folder, { recursive: true, force: true }),
  };
}
