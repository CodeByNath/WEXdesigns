// Fixture and test only: a template adapter over a Storage-like object. Not part of the Studio build.
const KEY = 'wex-fixture-template';
/** The ids of what was stored, as a store of this kind cannot be searched. */
const LIST = `${KEY}s`;

/** @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {{ fail?: boolean }} [options] */
export function createTestTemplateAdapter(storage, { fail = false } = {}) {
  let revision = 0;
  /** @param {string} key */
  const read = (key) => { const stored = storage.getItem(key); return stored ? JSON.parse(stored) : null; };
  /** @param {string} key @param {unknown} template */
  const write = (key, template) => {
    if (fail) throw new Error('Fixture storage rejected the save.');
    storage.setItem(key, JSON.stringify(template));
    const { id } = /** @type {{ id: string }} */ (template);
    storage.setItem(LIST, JSON.stringify([...new Set([...read(LIST) ?? [], id])]));
    revision += 1;
    return { persisted: /** @type {const} */ (true), revision };
  };
  return {
    /** @param {string} id */
    async load(id) { return { template: read(`${KEY}-${id}`), published: read(`${KEY}-${id}-published`) }; },
    /** @param {{ id: string }} template */
    async save(template) { return write(`${KEY}-${template.id}`, template); },
    async list() { return /** @type {string[]} */ (read(LIST) ?? []).flatMap((id) => read(`${KEY}-${id}`) ?? read(`${KEY}-${id}-published`) ?? []); },
    /** @param {string} id */
    async remove(id) {
      if (fail) throw new Error('Fixture storage rejected the delete.');
      for (const key of [`${KEY}-${id}`, `${KEY}-${id}-published`]) storage.setItem(key, 'null');
      storage.setItem(LIST, JSON.stringify((read(LIST) ?? []).filter((/** @type {string} */ stored) => stored !== id)));
      revision += 1;
      return { persisted: /** @type {const} */ (true), revision };
    },
    /** @param {{ id: string }} template */
    async publish(template) { return write(`${KEY}-${template.id}-published`, template); },
  };
}
