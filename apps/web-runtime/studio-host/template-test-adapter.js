// Fixture and test only: a template adapter over a Storage-like object. Not part of the Studio build.
import { checkPublish } from './website-version-test-check.js';

const KEY = 'wex-fixture-template';
/** The ids of what was stored, as a store of this kind cannot be searched. */
const LIST = `${KEY}s`;

/** @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {{ fail?: boolean, website?: boolean }} [options] `website`: takes website versions */
export function createTestTemplateAdapter(storage, { fail = false, website = false } = {}) {
  let revision = 0;
  /** @param {string} key */
  const read = (key) => { const stored = storage.getItem(key); return stored ? JSON.parse(stored) : null; };
  const listed = () => /** @type {string[]} */ (read(LIST) ?? []);
  /** Stores the texts together, or none. @param {string} id @param {Record<string, string>} texts */
  const write = (id, texts) => {
    if (fail) throw new Error('Fixture storage rejected the save.');
    for (const [key, text] of Object.entries(texts)) storage.setItem(key, text);
    storage.setItem(LIST, JSON.stringify([...new Set([...listed(), id])]));
    storage.setItem(`${KEY}-times`, JSON.stringify({ ...read(`${KEY}-times`), [id]: new Date().toISOString() }));
    revision += 1;
    return { persisted: /** @type {const} */ (true), revision };
  };
  const CONDITIONS = `${KEY}-conditions`;
  const TIMES = `${KEY}-times`;
  /** @type {Array<{ code: string, name: string, items: boolean }>} */
  const types = [{ code: 'page', name: 'Pages', items: true }, { code: 'page-child', name: 'Direct child of', items: true }];
  const pages = ['Home', 'About us', 'Contact', 'Dive courses', 'Dive sites'].map((name, at) => ({ id: String(at + 1), name }));
  return {
    async overview() {
      return listed().filter((id) => read(`${KEY}-${id}`) ?? read(`${KEY}-${id}-published`))
        .map((id) => ({ id, published: read(`${KEY}-${id}-published`) !== null, updated: (read(TIMES) ?? {})[id] ?? '2026-12-27T00:00:00Z', author: 'Fixture' }));
    },
    conditions: {
      async list() { return Object.values(read(CONDITIONS) ?? {}); },
      /** @param {{ template: string }} record */
      async save(record) {
        if (fail) throw new Error('Fixture storage rejected the save.');
        storage.setItem(CONDITIONS, JSON.stringify({ ...read(CONDITIONS), [record.template]: record }));
        revision += 1;
        return { persisted: /** @type {const} */ (true), revision };
      },
      async places() {
        return {
          archive: [{ title: null, types: [{ code: 'all', name: 'All archives', items: false }, { code: 'search', name: 'Search results', items: false }] }],
          singular: [{ title: null, types: [{ code: 'all', name: 'All singular', items: false }, { code: 'front-page', name: 'Front page', items: false }] },
            { title: 'Page', types }, { title: 'Services', types: [{ code: 'service', name: 'Services', items: true }] }],
        };
      },
      /** @param {string} type @param {string} words */
      async search(type, words) { return type === 'service' ? [] : pages.filter(({ name }) => name.toLowerCase().includes(words.toLowerCase())); },
    },
    /** @param {string} id */
    async load(id) { return { template: read(`${KEY}-${id}`), published: read(`${KEY}-${id}-published`) }; },
    /** @param {{ id: string }} template */
    async save(template) { return write(template.id, { [`${KEY}-${template.id}`]: JSON.stringify(template) }); },
    async list() { return listed().flatMap((id) => read(`${KEY}-${id}`) ?? read(`${KEY}-${id}-published`) ?? []); },
    /** @param {string} id */
    async remove(id) {
      if (fail) throw new Error('Fixture storage rejected the delete.');
      for (const key of [`${KEY}-${id}`, `${KEY}-${id}-published`, `${KEY}-${id}-website`]) storage.setItem(key, 'null');
      const { [id]: _gone, ...kept } = read(CONDITIONS) ?? {};
      storage.setItem(CONDITIONS, JSON.stringify(kept));
      storage.setItem(LIST, JSON.stringify(listed().filter((stored) => stored !== id)));
      revision += 1;
      return { persisted: /** @type {const} */ (true), revision };
    },
    /** @param {{ id: string }} template @param {{ record: string, part: unknown }} [version] */
    async publish(template, version) {
      const [record, part] = [`${KEY}-${template.id}-published`, `${KEY}-${template.id}-website`];
      if (!website) return write(template.id, { [record]: JSON.stringify(template) });
      const checked = await checkPublish('part', template, version, read(part) !== null);
      return write(template.id, { [record]: checked.record, [part]: checked.version ?? 'null' });
    },
    ...(website ? { async website() { return listed().flatMap((id) => { const part = read(`${KEY}-${id}-website`); return part ? [{ id, contract: part.schema }] : []; }); } } : {}),
  };
}

/** What a website reads: the published part of a template, or null. @param {Pick<Storage, 'getItem'>} storage @param {string} id */
export const publishedTestPart = (storage, id) => JSON.parse(storage.getItem(`${KEY}-${id}-website`) ?? 'null');
