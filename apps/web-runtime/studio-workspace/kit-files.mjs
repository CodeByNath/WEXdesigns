// The files of one kit, and the small local server part that reads and writes them for the WEX Studio workspace (ADR 0052).
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { sameTemplate, templateDigest } from '../src/admin-station-template-versions.js';
import { WexFoundationProfileSchema, WexTemplateConditionsSchema, WexTemplateConfigurationSchema, WexTemplateIdSchema, wexMediaIn } from '@weerax/schemas';

export const KIT_PATH = '/__wex-kit';
/** The most one record may be, as the website version of a template (ADR 0051). */
const MAX_BYTES = 1024 * 1024;
const STATES = ['saved', 'published'];

/** Whether these versions of a record of the Foundation have this one. @param {readonly unknown[] | undefined} versions @param {unknown} record */
export const hasVersion = (versions, record) => Boolean(versions?.some((version) => sameTemplate(version, record)));

/** `all` with each of these records that is not in its versions yet. @param {Record<string, unknown[]>} all @param {Array<[string, unknown]>} records */
const withVersions = (all, records) => ({ ...all, ...Object.fromEntries(records.filter(([name, record]) => !hasVersion(all[name], record)).map(([name, record]) => [name, [...all[name] ?? [], record]])) });

/** Each file of a media library that is in a record, wherever it is in it. @param {unknown} record @returns {Array<{ space: string, id: string }>} */
export function mediaIn(record) {
  if (typeof record === 'string') return [wexMediaIn(record) ?? []].flat();
  return typeof record === 'object' && record !== null ? Object.values(record).flatMap(mediaIn) : [];
}

/** A template as a kit sends it (ADR 0067): an Image with a picture of the WEX Studio's own library has none, so a business chooses its own there. No file
 * goes along, and no address that would lead nowhere. Any other template is the same. @template {{ roots: any[] }} T @param {T} template @returns {T} */
export function asSent(template) {
  const sent = ({ content, ...element }) => ({ ...element, ...(content && !(content.image && wexMediaIn(content.image.src)) ? { content } : {}), children: element.children.map(sent) });
  return mediaIn(template).length ? { ...template, roots: template.roots.map(sent) } : template;
}

/** A refused request. */
class Refused extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** The records of one kit, each a file: `templates/<id>.<state>.json` and `foundation.<state>.json`. `versions/<id>.json` has the digest of every
 * version ever published, so that a website still on one of them is known to have changed nothing. It is kept when the template is deleted.
 * `conditions/<id>.json` is where it is shown (ADR 0053). `versions/foundation.colours.json` has every published version of each added colour, and
 * `versions/foundation.defaults.json` of each changed base or system colour and each target's settings (ADR 0054); no template's id has a dot.
 * `store` writes a record that names a file of the media library (`media-server.mjs`); without it there is no such record. @param {string} folder
 * @param {((file: string, text: string, isPublic: boolean) => Promise<void>) | null} [store] */
export function createKitFiles(folder, store = null) {
  const templates = join(folder, 'templates');
  let revision = 0;
  const idOf = (id) => {
    if (!WexTemplateIdSchema.safeParse(id).success) throw new Refused(400, 'Not a template id.');
    return id;
  };
  const stateOf = (state) => {
    if (!STATES.includes(state)) throw new Refused(404, 'Saved or published only.');
    return state;
  };
  const file = (id, state) => join(templates, `${idOf(id)}.${stateOf(state)}.json`);
  const foundation = (state) => join(folder, `foundation.${stateOf(state)}.json`);
  const history = (id) => join(folder, 'versions', `${idOf(id)}.json`);
  const colourHistory = join(folder, 'versions', 'foundation.colours.json');
  const defaultHistory = join(folder, 'versions', 'foundation.defaults.json');
  const shownIn = join(folder, 'conditions');
  const place = (id) => join(shownIn, `${idOf(id)}.json`);
  const missing = (error) => { if (error.code !== 'ENOENT') throw error; return null; };
  const read = (path) => readFile(path, 'utf8').then(JSON.parse, missing);
  /** Whole or not at all: written beside the file, then put in its place. */
  const write = async (path, record) => {
    await mkdir(join(path, '..'), { recursive: true });
    revision += 1;
    const text = `${JSON.stringify(record, null, 2)}\n`;
    if (mediaIn(record).length) {
      if (!store) throw new Refused(503, 'There is no media library here.');
      await store(path, text, path.endsWith('.published.json')).catch((error) => { throw new Refused(error.status ?? 500, error.message); });
    } else {
      const beside = `${path}.${process.pid}-${revision}.tmp`;
      await writeFile(beside, text);
      await rename(beside, path);
    }
    return { persisted: true, revision };
  };
  const checked = (schema, record) => {
    const { success, data } = schema.safeParse(record);
    if (!success) throw new Refused(422, 'Not a valid record.');
    return data;
  };
  return {
    load: async (id) => ({ saved: await read(file(id, 'saved')), published: await read(file(id, 'published')) }),
    list: async () => {
      const names = await readdir(templates).catch(missing) ?? [];
      const ids = [...new Set(names.flatMap((name) => /^(.+)\.(?:saved|published)\.json$/.exec(name)?.[1] ?? []))].sort();
      return Promise.all(ids.map(async (id) => await read(file(id, 'saved')) ?? read(file(id, 'published'))));
    },
    /** What is published, each checked again, as a file may have been changed by hand. */
    published: async () => {
      const names = (await readdir(templates).catch(missing) ?? []).filter((name) => name.endsWith('.published.json')).sort();
      return Promise.all(names.map(async (name) => {
        const template = checked(WexTemplateConfigurationSchema, await read(join(templates, name)));
        if (`${template.id}.published.json` !== name) throw new Refused(422, `${name} holds another template.`);
        return template;
      }));
    },
    conditions: async () => {
      const names = (await readdir(shownIn).catch(missing) ?? []).filter((name) => name.endsWith('.json')).sort();
      return Promise.all(names.map(async (name) => {
        const record = checked(WexTemplateConditionsSchema, await read(join(shownIn, name)));
        if (`${record.template}.json` !== name) throw new Refused(422, `${name} holds another template's.`);
        return record;
      }));
    },
    writeConditions: async (id, given) => {
      const record = checked(WexTemplateConditionsSchema, given);
      if (record.template !== id) throw new Refused(422, 'The record is of another template.');
      return write(place(id), record);
    },
    /** Whether each is published, and when its files were last written. */
    overview: async () => {
      const names = await readdir(templates).catch(missing) ?? [];
      const ids = [...new Set(names.flatMap((name) => /^(.+)\.(?:saved|published)\.json$/.exec(name)?.[1] ?? []))].sort();
      return Promise.all(ids.map(async (id) => {
        const states = STATES.filter((state) => names.includes(`${id}.${state}.json`));
        const times = await Promise.all(states.map(async (state) => (await stat(file(id, state))).mtimeMs));
        return { id, published: states.includes('published'), updated: new Date(Math.max(...times)).toISOString() };
      }));
    },
    versions: async (id) => await read(history(id)) ?? [],
    write: async (id, state, record) => {
      const template = checked(WexTemplateConfigurationSchema, record);
      if (template.id !== id) throw new Refused(422, 'The record is another template.');
      const receipt = await write(file(id, state), template);
      if (state === 'published') {
        const versions = await read(history(id)) ?? [];
        const digest = await templateDigest(asSent(template));
        if (!versions.includes(digest)) await write(history(id), [...versions, digest]);
      }
      return receipt;
    },
    remove: async (id) => {
      await Promise.all(STATES.map((state) => rm(file(id, state), { force: true })));
      await rm(place(id), { force: true });
      revision += 1;
      return { persisted: true, revision };
    },
    loadFoundation: async () => ({ saved: await read(foundation('saved')), published: await read(foundation('published')) }),
    publishedFoundation: async () => {
      const record = await read(foundation('published'));
      return record && checked(WexFoundationProfileSchema, record);
    },
    foundationVersions: async () => ({ colours: {}, settings: {}, ...await read(defaultHistory), custom: await read(colourHistory) ?? {} }),
    writeFoundation: async (state, record) => {
      const profile = checked(WexFoundationProfileSchema, record);
      if (state === 'published') {
        const { colours, custom, settings } = { settings: {}, custom: [], ...profile };
        if (custom.length) await write(colourHistory, withVersions(await read(colourHistory) ?? {}, custom.map((added) => [added.id, added])));
        if (Object.keys(colours).length || Object.keys(settings).length) {
          const all = await read(defaultHistory) ?? { colours: {}, settings: {} };
          await write(defaultHistory, { colours: withVersions(all.colours, Object.entries(colours)), settings: withVersions(all.settings, Object.entries(settings)) });
        }
      }
      return write(foundation(state), profile);
    },
  };
}

async function bodyOf(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > MAX_BYTES) throw new Refused(413, 'Too large.');
    parts.push(part);
  }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new Refused(400, 'Not JSON.'); }
}

/** Answers one request. Another website open in the browser may not write: a write is JSON, from this very address.
 * @param {ReturnType<typeof createKitFiles>} files */
export const createKitHandler = (files) => async (request, response) => {
  const send = (status, value) => {
    response.statusCode = status;
    response.setHeader('content-type', 'application/json');
    response.setHeader('cache-control', 'no-store');
    response.end(JSON.stringify(value));
  };
  try {
    const { method, headers } = request;
    if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(headers.host ?? '')) throw new Refused(403, 'Local only.');
    if (method !== 'GET' && (headers.origin !== `http://${headers.host}` || !headers['content-type']?.startsWith('application/json'))) throw new Refused(403, 'Not from the Studio.');
    const [, kind, ...rest] = new URL(request.url, 'http://local').pathname.split('/');
    const route = `${method} ${kind} ${rest.length}`;
    if (route === 'GET templates 0') return send(200, await files.list());
    if (route === 'GET templates 1') return send(200, await files.load(rest[0]));
    if (route === 'PUT templates 2') return send(200, await files.write(rest[0], rest[1], await bodyOf(request)));
    if (route === 'DELETE templates 1') return send(200, await files.remove(rest[0]));
    if (route === 'GET overview 0') return send(200, await files.overview());
    if (route === 'GET conditions 0') return send(200, await files.conditions());
    if (route === 'PUT conditions 1') return send(200, await files.writeConditions(rest[0], await bodyOf(request)));
    if (route === 'GET foundation 0') return send(200, await files.loadFoundation());
    if (route === 'PUT foundation 1') return send(200, await files.writeFoundation(rest[0], await bodyOf(request)));
    throw new Refused(404, 'Nothing here.');
  } catch (error) {
    return send(error instanceof Refused ? error.status : 500, { error: error instanceof Refused ? error.message : 'The kit files could not be read or written.' });
  }
};
