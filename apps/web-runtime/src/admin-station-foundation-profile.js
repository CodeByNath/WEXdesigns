/**
 * The business Foundation profile (`wex-foundation-profile@1`, `@weerax/schemas`): the colours a business
 * changed on top of the WEX root tokens. Changing it never edits a token or the Studio. The host supplies a
 * storage adapter (load, save, publish) already scoped to one business; without one, changes last only until
 * reload. Each colour is its own record: it has its own undo steps, and Save and Publish write only that
 * colour over what was last confirmed. A step is the value the colour had before; null is the WEX value.
 */
import {
  WEX_FOUNDATION_PROFILE_SCHEMA,
  WexFoundationProfileLoadResultSchema,
  WexFoundationProfileReceiptSchema,
  WexFoundationProfileSchema,
} from '@weerax/schemas';

/** @typedef {import('@weerax/schemas').WexFoundationColourName} ColourName */
/** @typedef {import('@weerax/schemas').WexFoundationProfileAdapter} FoundationProfileAdapter */
/** @typedef {'saved' | 'published' | 'unchanged' | 'unsaved' | 'failed'} SaveResult */

/** @param {unknown} value @returns {value is FoundationProfileAdapter} */
export function isFoundationProfileAdapter(value) {
  if (typeof value !== 'object' || value === null) return false;
  return ['load', 'save', 'publish'].every((name) => typeof Reflect.get(value, name) === 'function');
}

/** @param {FoundationProfileAdapter | null} adapter */
export function createFoundationProfileStore(adapter) {
  /** @type {Map<ColourName, string>} */
  const colours = new Map();
  /** @type {Map<ColourName, Array<string | null>>} */
  const steps = new Map();

  /** What the host last confirmed. @type {Map<ColourName, string>} */
  const saved = new Map();
  /** @type {Map<ColourName, string>} */
  const published = new Map();

  /** @param {Map<ColourName, string>} map */
  const record = (map) => WexFoundationProfileSchema.parse({ schema: WEX_FOUNDATION_PROFILE_SCHEMA, colours: Object.fromEntries(map) });
  const profile = () => record(colours);
  /** @param {Map<ColourName, string>} map @param {ColourName} name @param {string | null} next */
  const put = (map, name, next) => { if (next === null) map.delete(name); else map.set(name, next); };
  /** @type {Promise<boolean> | null} */
  let loading = null;
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();

  /** @param {ColourName} name */
  const value = (name) => colours.get(name) ?? null;
  /** Shows a value without recording a step, as while dragging. @param {ColourName} name @param {string | null} next */
  const preview = (name, next) => put(colours, name, next);
  /** Records one step when the value now differs from `before`. @param {ColourName} name @param {string | null} before */
  const commit = (name, before) => { if (value(name) !== before) steps.set(name, [...(steps.get(name) ?? []), before]); };

  /** Reads the business profile once; false when it could not be read. A failed read is retried. */
  function load() {
    if (!adapter) return Promise.resolve(true);
    loading ??= Promise.resolve().then(() => adapter.load()).then((result) => {
      const loaded = WexFoundationProfileLoadResultSchema.parse(result);
      for (const [map, source] of /** @type {const} */ ([[saved, loaded.profile], [published, loaded.published]])) {
        for (const [name, hex] of /** @type {Array<[ColourName, string]>} */ (Object.entries(source?.colours ?? {}))) map.set(name, hex);
      }
      // A colour already changed here keeps the newer value.
      for (const [name, hex] of saved) { if (!steps.has(name)) colours.set(name, hex); }
      return true;
    }).catch(() => { loading = null; return false; });
    return loading;
  }

  /**
   * Writes one colour over what the host last confirmed; other colours' unsaved changes stay unsaved.
   * @param {'save' | 'publish'} action @param {ColourName} name @param {string | null} next
   * @returns {Promise<SaveResult>}
   */
  async function persist(action, name, next) {
    const done = action === 'publish' ? 'published' : 'saved';
    const baseline = action === 'publish' ? published : saved;
    if (!adapter) return next === (baseline.get(name) ?? null) ? 'unchanged' : 'unsaved';
    // Never write over a profile that could not be read.
    if (!await load()) return 'failed';
    if (next === (baseline.get(name) ?? null)) return 'unchanged';
    const draft = new Map(baseline); put(draft, name, next);
    try {
      if (!WexFoundationProfileReceiptSchema.safeParse(await adapter[action](record(draft))).success) return 'failed';
    } catch {
      return 'failed';
    }
    put(baseline, name, next);
    return done;
  }

  /** Writes run one at a time, in the order they were asked for. @param {() => Promise<SaveResult>} write */
  const queued = (write) => {
    const result = queue.then(write);
    queue = result;
    return result;
  };

  return {
    value,
    preview,
    commit,
    profile,
    load,
    canUndo: (/** @type {ColourName} */ name) => Boolean(steps.get(name)?.length),
    /** Differs from what was last saved. @param {ColourName} name */
    isDirty: (name) => value(name) !== (saved.get(name) ?? null),
    /** Differs from what was last published, and a host can publish it. @param {ColourName} name */
    isPublishable: (name) => adapter !== null && value(name) !== (published.get(name) ?? null),
    /** @param {ColourName} name */
    undo(name) {
      const history = steps.get(name);
      if (history?.length) preview(name, history.pop() ?? null);
    },
    /** Back to the WEX value, itself a step that can be undone. @param {ColourName} name */
    reset(name) { const before = value(name); preview(name, null); commit(name, before); },
    /** @param {ColourName} name */
    save(name) { const next = value(name); return queued(() => persist('save', name, next)); },
    /** Saves the colour first, then publishes it. @param {ColourName} name */
    publish(name) {
      const next = value(name);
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
