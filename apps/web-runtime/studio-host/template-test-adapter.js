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
    revision += 1;
    return { persisted: /** @type {const} */ (true), revision };
  };
  return {
    /** @param {string} id */
    async load(id) { return { template: read(`${KEY}-${id}`), published: read(`${KEY}-${id}-published`) }; },
    /** @param {{ id: string }} template */
    async save(template) { return write(template.id, { [`${KEY}-${template.id}`]: JSON.stringify(template) }); },
    async list() { return listed().flatMap((id) => read(`${KEY}-${id}`) ?? read(`${KEY}-${id}-published`) ?? []); },
    /** @param {string} id */
    async remove(id) {
      if (fail) throw new Error('Fixture storage rejected the delete.');
      for (const key of [`${KEY}-${id}`, `${KEY}-${id}-published`, `${KEY}-${id}-website`]) storage.setItem(key, 'null');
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
