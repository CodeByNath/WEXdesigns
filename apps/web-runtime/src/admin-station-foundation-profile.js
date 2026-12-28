/**
 * The business Foundation profile (`wex-foundation-profile`, `@weerax/schemas`): the colours a business
 * changed on top of the WEX root tokens, the swatches it added, and its settings by registered target (ADR 0050). Changing it never edits a token or the Studio. The host supplies a
 * storage adapter (load, save, publish) already scoped to one business; without one, changes last only until
 * reload. Each colour, each added swatch and each target's settings is its own record: it has its own undo steps, and Save and
 * Publish write only the records asked for over what was last confirmed. A step is what the record held before; null
 * is the WEX value, or no swatch. A profile is written as version 1 until it has settings, and one that was version 2 stays it. Settings
 * this Studio does not know are written back as they were read. A record WEX sent (ADR 0054) is a draft: shown where the business has none of its own,
 * or an earlier one of WEX's untouched, and stored only when it is saved or published, or for a swatch, a template that uses it.
 */
import {
  WEX_FOUNDATION_PROFILE_SCHEMA,
  WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA,
  WexFoundationProfileLoadResultSchema,
  WexFoundationProfileReceiptSchema,
  WexFoundationProfileSchema,
  WEX_WEBSITE_FOUNDATION_SCHEMA,
  WexWebsiteFoundationStateSchema,
} from '@weerax/schemas';
import { KIT_FOUNDATION, KIT_FOUNDATION_VERSIONS } from './admin-station-template-kit.js';
import { foundationForWebsite } from './website/website-version.js';

/** @typedef {import('@weerax/schemas').WexFoundationColourName} ColourName */
/** @typedef {import('@weerax/schemas').WexFoundationProfileAdapter} FoundationProfileAdapter */
/** @typedef {import('@weerax/schemas').WexFoundationCustomSwatch} CustomSwatch */
/** @typedef {import('@weerax/schemas').WexFoundationProfile} Profile */
/** @typedef {import('@weerax/schemas').WexFoundationSettings} Settings */
/** @typedef {import('@weerax/schemas').WexFoundationSwatchGroup} SwatchGroup */
/** @typedef {`custom:${string}`} SwatchKey */
/** @typedef {Settings[string]} TargetSettings The chosen codes of one target, by scope and property. */
/** @typedef {`settings:${string}`} SettingsKey */
/** @typedef {ColourName | SwatchKey | SettingsKey} RecordKey */
/** @typedef {string | CustomSwatch | TargetSettings} RecordValue A colour's HEX, an added swatch, or a target's settings. */
/** @typedef {'saved' | 'published' | 'unchanged' | 'unsaved' | 'failed'} SaveResult */

/** @param {unknown} value @returns {value is FoundationProfileAdapter} */
export function isFoundationProfileAdapter(value) {
  if (typeof value !== 'object' || value === null) return false;
  return ['load', 'save', 'publish'].every((name) => typeof Reflect.get(value, name) === 'function');
}

/** The record key of an added swatch. @param {string} id @returns {SwatchKey} */
export const swatchKey = (id) => `custom:${id}`;

const SETTINGS = 'settings:';

/** The record key of a target's settings. @param {string} target @returns {SettingsKey} */
export const settingsKey = (target) => `${SETTINGS}${target}`;

/** The same text for the same value, whatever order its keys were set in. @param {unknown} value @returns {string} */
const textOf = (value) => (typeof value === 'object' && value !== null
  ? `{${Object.entries(value).map(([key, held]) => `${key}:${textOf(held)}`).sort().join()}}` : JSON.stringify(value));

/** @param {RecordValue | null} a @param {RecordValue | null} b */
const same = (a, b) => textOf(a) === textOf(b);

/** The records of a profile, or of what WEX sent. @param {import('./admin-station-template-kit.js').KitFoundation | null} from @returns {Array<[RecordKey, RecordValue]>} */
const recordsOf = (from) => [
  .../** @type {Array<[ColourName, string]>} */ (Object.entries(from?.colours ?? {})),
  ...(from?.custom ?? []).map((added) => /** @type {[RecordKey, RecordValue]} */ ([swatchKey(added.id), added])),
  ...Object.entries(from?.settings ?? {}).map(([target, chosen]) => /** @type {[RecordKey, RecordValue]} */ ([settingsKey(target), chosen])),
];

/** @param {FoundationProfileAdapter | null} adapter @param {import('./admin-station-template-kit.js').KitFoundation} [kit] what WEX sent
 * @param {import('./admin-station-template-kit.js').KitFoundationVersions} [versions] every version of it */
export function createFoundationProfileStore(adapter, kit = KIT_FOUNDATION, versions = KIT_FOUNDATION_VERSIONS) {
  /** @type {Map<string, readonly RecordValue[]>} */
  const earlier = new Map();
  for (const [name, held] of Object.entries(versions.colours ?? {})) earlier.set(name, held);
  for (const [id, held] of Object.entries(versions.custom ?? {})) earlier.set(swatchKey(id), held);
  for (const [target, held] of Object.entries(versions.settings ?? {})) earlier.set(settingsKey(target), held);
  /** Null for a colour or setting WEX sent before and has put back to the WEX value since. @type {Map<RecordKey, RecordValue | null>} */
  const sent = new Map(adapter ? [
    ...[...Object.keys(versions.colours ?? {}), ...Object.keys(versions.settings ?? {}).map(settingsKey)]
      .map((name) => /** @type {[RecordKey, null]} */ ([name, null])),
    ...recordsOf(kit),
  ] : []);
  /** Those of them that are shown and not stored yet. @type {Map<RecordKey, RecordValue | null>} */
  const drafts = new Map();
  /** Whether it is one WEX sent before, and nothing of the business's own. @param {RecordKey} name @param {RecordValue} own */
  const isEarlier = (name, own) => sent.has(name) && !same(own, sent.get(name) ?? null) && Boolean(earlier.get(name)?.some((version) => same(own, version)));
  /** @type {Map<RecordKey, RecordValue>} */
  const records = new Map();
  /** What each record held before its changes, and which change of the page it was. @type {Map<RecordKey, Array<{ before: RecordValue | null, at: number }>>} */
  const steps = new Map();
  let changes = 0;

  /** What the host last confirmed. @type {Map<RecordKey, RecordValue>} */
  const saved = new Map();
  /** @type {Map<RecordKey, RecordValue>} */
  const published = new Map();

  /** Those that are version 2 where they are kept: the host refuses an older version over one. @type {Set<Map<RecordKey, RecordValue>>} */
  const second = new Set();

  /** What is published is not on the website as this Studio makes it, so it may be published again unchanged (ADR 0051). */
  let republish = false;

  /** @param {Map<RecordKey, RecordValue>} map @param {Map<RecordKey, RecordValue>} baseline what the host confirmed that it is written over */
  const record = (map, baseline) => {
    const colours = /** @type {Record<string, RecordValue>} */ ({});
    const custom = /** @type {RecordValue[]} */ ([]);
    const settings = /** @type {Record<string, RecordValue>} */ ({});
    for (const [name, held] of map) {
      if (name.startsWith(SETTINGS)) settings[name.slice(SETTINGS.length)] = held;
      else if (typeof held === 'string') colours[name] = held;
      else custom.push(held);
    }
    const set = Object.keys(settings).length > 0;
    return WexFoundationProfileSchema.parse({
      schema: set || second.has(baseline) ? WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA : WEX_FOUNDATION_PROFILE_SCHEMA,
      colours,
      ...(custom.length ? { custom } : {}),
      ...(set ? { settings } : {}),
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
  /** What a target's settings are, null for none. @param {string} target */
  const settings = (target) => /** @type {TargetSettings | null} */ (held(settingsKey(target)));
  /** Shows a value without recording a step, as while dragging. @param {RecordKey} name @param {RecordValue | null} next */
  const preview = (name, next) => put(records, name, next);
  /** Records one step when the record now differs from `before`. @param {RecordKey} name @param {RecordValue | null} before
   * @param {number} [at] */
  const commit = (name, before, at = (changes += 1)) => { if (!same(held(name), before)) steps.set(name, [...(steps.get(name) ?? []), { before, at }]); };

  /** Whether the host takes a website version and has none, or an older one. Not known is no. @param {FoundationProfileAdapter} from */
  const lacksWebsite = async (from) => {
    if (typeof from.website !== 'function') return false;
    try {
      return WexWebsiteFoundationStateSchema.parse(await from.website())?.contract !== WEX_WEBSITE_FOUNDATION_SCHEMA;
    } catch {
      return false;
    }
  };

  /** Publishes the profile, with its website version where the host takes one. @param {FoundationProfileAdapter} to @param {Profile} written */
  const publishProfile = async (to, written) => (typeof to.website === 'function' ? to.publish(written, await foundationForWebsite(written)) : to.publish(written));

  /** Reads the business profile once; false when it could not be read. A failed read is retried. */
  function load() {
    if (!adapter) return Promise.resolve(true);
    loading ??= Promise.resolve().then(() => Promise.all([adapter.load(), lacksWebsite(adapter)])).then(([result, lacks]) => {
      const loaded = WexFoundationProfileLoadResultSchema.parse(result);
      republish = lacks && loaded.published !== null;
      for (const [map, source] of /** @type {const} */ ([[saved, loaded.profile], [published, loaded.published]])) {
        for (const [name, stored] of recordsOf(source)) map.set(name, stored);
        if (source?.schema === WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA) second.add(map);
      }
      // A record already changed here keeps the newer value.
      for (const [name, stored] of saved) { if (!steps.has(name)) records.set(name, stored); }
      for (const [name, given] of sent) {
        const own = saved.get(name) ?? published.get(name);
        if (own ? !isEarlier(name, own) : given === null) continue;
        drafts.set(name, given);
        if (!steps.has(name)) put(records, name, given);
      }
      return true;
    }).catch(() => { loading = null; return false; });
    return loading;
  }

  /**
   * Writes the records, in one write, over what the host last confirmed; other records' unsaved changes stay unsaved.
   * @param {'save' | 'publish'} action @param {Array<[RecordKey, RecordValue | null]>} asked
   * @returns {Promise<SaveResult>}
   */
  async function persist(action, asked) {
    const done = action === 'publish' ? 'published' : 'saved';
    const baseline = action === 'publish' ? published : saved;
    const differing = () => asked.filter(([name, next]) => !same(next, baseline.get(name) ?? null));
    if (!adapter) return differing().length ? 'unsaved' : 'unchanged';
    // Never write over a profile that could not be read.
    if (!await load()) return 'failed';
    const changed = differing();
    const again = action === 'publish' && republish;
    if (!changed.length && !again) return 'unchanged';
    const draft = new Map(baseline);
    for (const [name, next] of changed) put(draft, name, next);
    const written = record(draft, baseline);
    try {
      if (!WexFoundationProfileReceiptSchema.safeParse(await (action === 'save' ? adapter.save(written) : publishProfile(adapter, written))).success) return 'failed';
    } catch {
      return 'failed';
    }
    for (const [name, next] of changed) { put(baseline, name, next); if (action === 'save') drafts.delete(name); }
    if (written.schema === WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA) second.add(baseline);
    if (action === 'publish') republish = false;
    return done;
  }

  /** Writes run one at a time, in the order they were asked for. @template T @param {() => Promise<T>} write */
  const queued = (write) => {
    const result = queue.then(write);
    queue = result;
    return result;
  };

  /** @param {RecordKey[]} names @returns {Array<[RecordKey, RecordValue | null]>} */
  const current = (names) => names.map((name) => [name, held(name)]);

  return {
    value,
    swatch,
    settings,
    /** The added swatches of one module, in the order they were added. @param {SwatchGroup} group */
    swatches: (group) => [...records.values()].flatMap((added) => (typeof added !== 'string' && 'group' in added && added.group === group ? [/** @type {CustomSwatch} */ (added)] : [])),
    preview,
    commit,
    profile,
    load,
    canUndo: (/** @type {RecordKey} */ name) => Boolean(steps.get(name)?.length),
    /** Which change of the page its last step was, 0 for none: of several records, the highest is the last one changed.
     * @param {RecordKey} name */
    lastStep: (name) => steps.get(name)?.at(-1)?.at ?? 0,
    /** Is still there after a reload; without a host every record lasts as long as the page. @param {RecordKey} name */
    isKept: (name) => adapter === null || saved.has(name) || drafts.has(name),
    /** Differs from what was last saved. @param {RecordKey} name */
    isDirty: (name) => !same(held(name), saved.get(name) ?? null),
    /** Differs from what was last published, and a host can publish it. @param {RecordKey} name */
    isPublishable: (name) => adapter !== null && (republish || !same(held(name), published.get(name) ?? null)),
    /** @param {RecordKey} name */
    undo(name) {
      const history = steps.get(name);
      if (history?.length) preview(name, history.pop()?.before ?? null);
    },
    /** Back to what was last saved, or sent; with neither, the WEX value, or no swatch. @param {RecordKey} name */
    discard(name) {
      preview(name, (drafts.has(name) ? drafts : saved).get(name) ?? null);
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
          if (baseline.has(name) && await persist(action, [[name, null]]) === 'failed') return false;
        }
        records.delete(name);
        steps.delete(name);
        return true;
      });
    },
    /** Back to the WEX value, itself a step that can be undone; several records together are one. @param {RecordKey[]} names */
    reset(...names) {
      changes += 1;
      for (const name of names) { const before = held(name); preview(name, null); commit(name, before, changes); }
    },
    /** Stores those of the records that WEX sent and the business does not have yet; `publish` publishes them too. What the business changed in
     * one stays unsaved, and what is its own is left alone. False when the host did not confirm it.
     * @param {'save' | 'publish'} action @param {RecordKey[]} names @returns {Promise<boolean>} */
    async takeIn(action, names) {
      const given = names.filter((name) => sent.has(name));
      if (!given.length) return true;
      return queued(async () => {
        if (!await load()) return false;
        /** @param {'save' | 'publish'} step @param {Map<RecordKey, RecordValue | null>} from @param {RecordKey[]} which */
        const write = async (step, from, which) => !which.length || await persist(step, which.map((name) => [name, from.get(name) ?? null])) !== 'failed';
        if (!await write('save', drafts, given.filter((name) => drafts.has(name)))) return false;
        return action === 'save' || write('publish', saved, given.filter((name) => {
          const [own, live] = [saved.get(name), published.get(name)];
          return own && (!live || (isEarlier(name, live) && same(own, sent.get(name) ?? null)));
        }));
      });
    },
    /** @param {RecordKey[]} names */
    save(...names) { const asked = current(names); return queued(() => persist('save', asked)); },
    /** Saves the records first, then publishes them. @param {RecordKey[]} names */
    publish(...names) {
      const asked = current(names);
      return queued(async () => {
        const stored = await persist('save', asked);
        return stored === 'failed' ? stored : persist('publish', asked);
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
