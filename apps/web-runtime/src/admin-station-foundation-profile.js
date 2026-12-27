/**
 * The business Foundation profile (`wex-foundation-profile@1`, `@weerax/schemas`): the colours a business
 * changed on top of the WEX root tokens, and the swatches it added. Changing it never edits a token or the Studio. The host supplies a
 * storage adapter (load, save, publish) already scoped to one business; without one, changes last only until
 * reload. Each colour and each added swatch is its own record: it has its own undo steps, and Save and
 * Publish write only that record over what was last confirmed. A step is what the record held before; null
 * is the WEX value of a colour, or no swatch. A `wex-foundation-profile@2` record's settings are not changed here yet: they are
 * kept as they were read and written back with every record, and such a record stays that version (ADR 0050).
 */
import {
  WEX_FOUNDATION_PROFILE_SCHEMA,
  WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA,
  WexFoundationProfileLoadResultSchema,
  WexFoundationProfileReceiptSchema,
  WexFoundationProfileSchema,
} from '@weerax/schemas';

/** @typedef {import('@weerax/schemas').WexFoundationColourName} ColourName */
/** @typedef {import('@weerax/schemas').WexFoundationProfileAdapter} FoundationProfileAdapter */
/** @typedef {import('@weerax/schemas').WexFoundationCustomSwatch} CustomSwatch */
/** @typedef {import('@weerax/schemas').WexFoundationProfile} Profile */
/** @typedef {import('@weerax/schemas').WexFoundationSettings} Settings */
/** @typedef {import('@weerax/schemas').WexFoundationSwatchGroup} SwatchGroup */
/** @typedef {`custom:${string}`} SwatchKey */
/** @typedef {ColourName | SwatchKey} RecordKey */
/** @typedef {string | CustomSwatch} RecordValue A colour's HEX, or an added swatch. */
/** @typedef {'saved' | 'published' | 'unchanged' | 'unsaved' | 'failed'} SaveResult */

/** @param {unknown} value @returns {value is FoundationProfileAdapter} */
export function isFoundationProfileAdapter(value) {
  if (typeof value !== 'object' || value === null) return false;
  return ['load', 'save', 'publish'].every((name) => typeof Reflect.get(value, name) === 'function');
}

/** The record key of an added swatch. @param {string} id @returns {SwatchKey} */
export const swatchKey = (id) => `custom:${id}`;

/** @param {RecordValue | null} a @param {RecordValue | null} b */
const same = (a, b) => (typeof a === 'object' && typeof b === 'object' && a && b
  ? a.group === b.group && a.name === b.name && a.value === b.value
  : a === b);

/** @param {FoundationProfileAdapter | null} adapter */
export function createFoundationProfileStore(adapter) {
  /** @type {Map<RecordKey, RecordValue>} */
  const records = new Map();
  /** @type {Map<RecordKey, Array<RecordValue | null>>} */
  const steps = new Map();

  /** What the host last confirmed. @type {Map<RecordKey, RecordValue>} */
  const saved = new Map();
  /** @type {Map<RecordKey, RecordValue>} */
  const published = new Map();

  /** What was read with each and is written back as it was. @type {Map<Map<RecordKey, RecordValue>, Pick<Profile, 'schema'> & { settings?: Settings }>} */
  const kept = new Map();

  /** @param {Map<RecordKey, RecordValue>} map @param {Map<RecordKey, RecordValue>} baseline what the host confirmed that it is written over */
  const record = (map, baseline) => {
    const entries = [...map];
    const custom = entries.flatMap(([, held]) => (typeof held === 'string' ? [] : [held]));
    return WexFoundationProfileSchema.parse({
      schema: WEX_FOUNDATION_PROFILE_SCHEMA,
      ...kept.get(baseline),
      colours: Object.fromEntries(entries.filter(([, held]) => typeof held === 'string')),
      ...(custom.length ? { custom } : {}),
    });
  };
  const profile = () => record(records, saved);
  /** @param {Map<RecordKey, RecordValue>} map @param {RecordKey} name @param {RecordValue | null} next */
  const put = (map, name, next) => { if (next === null) map.delete(name); else map.set(name, next); };
  /** @type {Promise<boolean> | null} */
  let loading = null;
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();

  /** @param {RecordKey} name */
  const held = (name) => records.get(name) ?? null;
  /** The business HEX of a root colour. @param {ColourName} name */
  const value = (name) => /** @type {string | null} */ (held(name));
  /** @param {SwatchKey} name */
  const swatch = (name) => /** @type {CustomSwatch | null} */ (held(name));
  /** Shows a value without recording a step, as while dragging. @param {RecordKey} name @param {RecordValue | null} next */
  const preview = (name, next) => put(records, name, next);
  /** Records one step when the record now differs from `before`. @param {RecordKey} name @param {RecordValue | null} before */
  const commit = (name, before) => { if (!same(held(name), before)) steps.set(name, [...(steps.get(name) ?? []), before]); };

  /** Reads the business profile once; false when it could not be read. A failed read is retried. */
  function load() {
    if (!adapter) return Promise.resolve(true);
    loading ??= Promise.resolve().then(() => adapter.load()).then((result) => {
      const loaded = WexFoundationProfileLoadResultSchema.parse(result);
      for (const [map, source] of /** @type {const} */ ([[saved, loaded.profile], [published, loaded.published]])) {
        for (const [name, hex] of /** @type {Array<[ColourName, string]>} */ (Object.entries(source?.colours ?? {}))) map.set(name, hex);
        for (const added of source?.custom ?? []) map.set(swatchKey(added.id), added);
        if (source?.schema === WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA) kept.set(map, { schema: source.schema, ...(source.settings ? { settings: source.settings } : {}) });
      }
      // A record already changed here keeps the newer value.
      for (const [name, stored] of saved) { if (!steps.has(name)) records.set(name, stored); }
      return true;
    }).catch(() => { loading = null; return false; });
    return loading;
  }

  /**
   * Writes one record over what the host last confirmed; other records' unsaved changes stay unsaved.
   * @param {'save' | 'publish'} action @param {RecordKey} name @param {RecordValue | null} next
   * @returns {Promise<SaveResult>}
   */
  async function persist(action, name, next) {
    const done = action === 'publish' ? 'published' : 'saved';
    const baseline = action === 'publish' ? published : saved;
    if (!adapter) return same(next, baseline.get(name) ?? null) ? 'unchanged' : 'unsaved';
    // Never write over a profile that could not be read.
    if (!await load()) return 'failed';
    if (same(next, baseline.get(name) ?? null)) return 'unchanged';
    const draft = new Map(baseline); put(draft, name, next);
    try {
      if (!WexFoundationProfileReceiptSchema.safeParse(await adapter[action](record(draft, baseline))).success) return 'failed';
    } catch {
      return 'failed';
    }
    put(baseline, name, next);
    return done;
  }

  /** Writes run one at a time, in the order they were asked for. @template T @param {() => Promise<T>} write */
  const queued = (write) => {
    const result = queue.then(write);
    queue = result;
    return result;
  };

  return {
    value,
    swatch,
    /** The added swatches of one module, in the order they were added. @param {SwatchGroup} group */
    swatches: (group) => [...records.values()].flatMap((added) => (typeof added !== 'string' && added.group === group ? [added] : [])),
    preview,
    commit,
    profile,
    load,
    canUndo: (/** @type {RecordKey} */ name) => Boolean(steps.get(name)?.length),
    /** Is still there after a reload; without a host every record lasts as long as the page. @param {RecordKey} name */
    isKept: (name) => adapter === null || saved.has(name),
    /** Differs from what was last saved. @param {RecordKey} name */
    isDirty: (name) => !same(held(name), saved.get(name) ?? null),
    /** Differs from what was last published, and a host can publish it. @param {RecordKey} name */
    isPublishable: (name) => adapter !== null && !same(held(name), published.get(name) ?? null),
    /** @param {RecordKey} name */
    undo(name) {
      const history = steps.get(name);
      if (history?.length) preview(name, history.pop() ?? null);
    },
    /** Back to what was last saved; with nothing saved, the WEX value, or no swatch. @param {RecordKey} name */
    discard(name) {
      preview(name, saved.get(name) ?? null);
      steps.delete(name);
    },
    /**
     * Removes an added swatch for good: from the published profile first, then the saved one, then the page.
     * A write the host rejects leaves the swatch in place.
     * @param {SwatchKey} name @returns {Promise<boolean>} Whether it was removed.
     */
    remove(name) {
      return queued(async () => {
        for (const [action, baseline] of /** @type {const} */ ([['publish', published], ['save', saved]])) {
          if (baseline.has(name) && await persist(action, name, null) === 'failed') return false;
        }
        records.delete(name);
        steps.delete(name);
        return true;
      });
    },
    /** Back to the WEX value, itself a step that can be undone. @param {ColourName} name */
    reset(name) { const before = held(name); preview(name, null); commit(name, before); },
    /** @param {RecordKey} name */
    save(name) { const next = held(name); return queued(() => persist('save', name, next)); },
    /** Saves the record first, then publishes it. @param {RecordKey} name */
    publish(name) {
      const next = held(name);
      return queued(async () => {
        const stored = await persist('save', name, next);
        return stored === 'failed' ? stored : persist('publish', name, next);
      });
    },
  };
}

/** @typedef {ReturnType<typeof createFoundationProfileStore>} FoundationProfileStore */

/** @type {WeakMap<Element, FoundationProfileStore>} */
const stores = new WeakMap();

/** Registers the host's adapter for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} adapter */
export function setFoundationProfileAdapter(shell, adapter) {
  stores.set(shell, createFoundationProfileStore(isFoundationProfileAdapter(adapter) ? adapter : null));
}

/** The profile of one mounted Admin shell, kept while the Foundation page is left and reopened. @param {Element} shell */
export function foundationProfileStoreFor(shell) {
  let store = stores.get(shell);
  if (!store) { store = createFoundationProfileStore(null); stores.set(shell, store); }
  return store;
}
