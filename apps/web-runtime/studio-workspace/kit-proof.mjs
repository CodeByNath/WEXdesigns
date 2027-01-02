// What the Studio of a release really offers, read from its own script (ADR 0052). `kit.json` beside it only says so, and could say something else.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parseSync } from 'vite';

import { hasVersion } from './kit-files.mjs';
import { KIT_IN_SCRIPT, kitRelease } from './kit-release.mjs';

/** @param {any} node @param {(node: any) => void} see */
function walk(node, see) {
  if (Array.isArray(node)) { for (const each of node) walk(each, see); return; }
  if (typeof node !== 'object' || node === null) return;
  if (typeof node.type === 'string') see(node);
  for (const each of Object.values(node)) walk(each, see);
}

/** A text that is written out in a script, or null. @param {any} node @returns {string | null} */
const textOf = (node) => (node?.type === 'Literal' && typeof node.value === 'string' ? node.value
  : node?.type === 'TemplateLiteral' && !node.expressions.length ? node.quasis[0].value.cooked : null);

/** Every `JSON.parse` of a kit in a script, and the script without them. @param {string} path @param {string} script */
function kitsIn(path, script) {
  const { program, errors } = parseSync(path, script, { sourceType: 'module' });
  if (errors.length) throw new Error(`${path} of this release cannot be read`);
  /** @type {Array<{ text: string, start: number, end: number }>} */
  const found = [];
  walk(program, (node) => {
    const text = node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && node.callee.object.name === 'JSON' && node.callee.property.name === 'parse'
      && node.arguments.length === 1 ? textOf(node.arguments[0]) : null;
    if (text?.startsWith(KIT_IN_SCRIPT)) found.push({ text, start: node.start, end: node.end });
  });
  const rest = found.reduceRight((left, { start, end }) => left.slice(0, start) + left.slice(end), script);
  return { found: found.map(({ text }) => text), rest };
}

/** @param {unknown} value */
const namesIn = (value) => JSON.stringify(Object.keys(value ?? {}).sort());

/** Whether its versions are those of what it offers, and its places those of its templates. @param {import('@weerax/schemas').WexKitRelease} kit @param {import('./kit-release.mjs').KitContents} has */
function whyNotWhole(kit, { versions, conditions, foundation, foundationVersions: of }) {
  if (namesIn(versions) !== namesIn(Object.fromEntries(kit.parts.map(({ id }) => [id, 0]))) || kit.parts.some(({ id, digest }) => !versions[id]?.includes(digest))) return 'the versions of its templates are not theirs';
  if (Object.keys(conditions).some((id) => !kit.parts.some((part) => part.id === id))) return 'it says where to show a template that it does not have';
  const added = Object.fromEntries(foundation.custom.map((/** @type {{ id: string }} */ colour) => [colour.id, colour]));
  const without = [[of.colours, foundation.colours], [of.custom, added], [of.settings, foundation.settings]].some(([all, records]) => Object.entries(records).some(([name, record]) => !hasVersion(all?.[name], record)));
  if (without || namesIn(of.custom) !== namesIn(added)) return 'the versions of its Foundation are not those of what it has';
  const nothing = !kit.parts.length && [added, foundation.colours, foundation.settings].every((records) => !Object.keys(records).length);
  return nothing && Object.keys({ ...of.colours, ...of.settings }).length ? 'it has colours or settings of a kit, and lists none' : null;
}

/**
 * The kit that the script of a release has, whole, or an error when that is not exactly the one that `kit.json` lists.
 * @param {string} folder @param {import('@weerax/schemas').WexKitRelease} listed
 */
export async function proveKit(folder, listed) {
  const { entry, files } = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'));
  const scripts = await Promise.all(Object.keys(files).filter((path) => /\.[cm]?js$/.test(path)).map(async (path) => ({ path, ...kitsIn(path, await readFile(join(folder, path), 'utf8')) })));
  const [text, another] = scripts.flatMap(({ found }) => found);
  if (text === undefined || !scripts.find(({ path }) => path === entry)?.found.length) throw new Error('this Studio release cannot prove which kit its Studio offers: use one that was made after 3 January 2027');
  if (another !== undefined) throw new Error('this Studio has more than one kit built in');
  for (const { path, rest } of scripts) if (/\bel-[a-z2-7]{16}\b|sha256-[0-9a-f]{64}/.test(rest)) throw new Error(`${path} of this Studio has templates built in beside its kit`);

  const { wexKit, ...has } = JSON.parse(text);
  // Its digests are made again from what is there, and never taken from it.
  const real = await kitRelease(wexKit.id, has.templates, has.foundation);
  if (JSON.stringify(real) !== JSON.stringify(listed) || wexKit.version !== real.version) throw new Error('the kit that this Studio has built in is not the one that its release lists');
  const why = whyNotWhole(real, has);
  if (why) throw new Error(`the kit that this Studio has built in is not whole: ${why}`);
}
