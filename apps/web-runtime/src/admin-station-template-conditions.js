import { templateConditionPlace, WEX_TEMPLATE_CONDITIONS_SCHEMA, WexTemplateConditionsSchema, WexTemplatePlaceItemSchema, WexTemplatePlacesSchema, WexTemplateReceiptSchema } from '@weerax/schemas';
import { templateAdapterFor } from './admin-station-template-configuration.js';
import { KIT_CONDITIONS } from './admin-station-template-kit.js';

/**
 * Where a Header or a Footer is shown (ADR 0053): what the host has stored of it, and the places its website has. A template with nothing stored
 * is asked about at its first Publish. A host without `conditions` is asked for nothing, and the Studio then offers no Display Conditions.
 * @typedef {import('@weerax/schemas').WexTemplateCondition} Condition
 * @typedef {import('@weerax/schemas').WexTemplatePlaces} Places
 * @typedef {import('@weerax/schemas').WexTemplateConditionsAdapter} ConditionsAdapter
 */

/** The kinds that have conditions. */
const CONDITION_KINDS = Object.freeze(['header', 'footer']);
/** What a new condition is, and what a template without any starts with. @type {Condition} */
export const WHOLE_SITE = Object.freeze({ use: 'include', where: 'site' });
export const WHERE_NAMES = Object.freeze({ site: 'Entire site', archive: 'Archives', singular: 'Singular' });

/** @param {unknown} value @returns {value is ConditionsAdapter} */
const isConditionsAdapter = (value) => typeof value === 'object' && value !== null
  && ['list', 'save', 'places'].every((name) => typeof Reflect.get(value, name) === 'function');

/** @param {Element} shell @param {Readonly<Record<string, readonly Condition[]>>} [sent] what WEX sent with a template, to start from */
export function createTemplateConditions(shell, sent = KIT_CONDITIONS) {
  const given = templateAdapterFor(shell)?.conditions;
  const adapter = isConditionsAdapter(given) ? given : null;
  /** @type {Map<string, readonly Condition[]>} */
  const stored = new Map();
  /** @type {Places} */
  let places = { archive: [], singular: [] };
  let loaded = false;
  /** @type {Promise<boolean> | null} */
  let loading = null;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const changed = () => listeners.forEach((listener) => listener());

  /** The sort of place, or none where this website has no such thing. @param {Condition} condition */
  const typeOf = (condition) => (condition.where === 'site' ? undefined
    : places[condition.where].flatMap(({ types }) => types).find(({ code }) => code === condition.type));
  /** @param {Condition} condition */
  const nameOf = (condition) => {
    if (condition.where === 'site') return WHERE_NAMES.site;
    const type = typeOf(condition)?.name ?? condition.type;
    // With its type: a page, and the pages under that page, have the same name.
    return condition.item ? `${type}: ${condition.item.name}` : type;
  };

  return {
    /** @param {string} kind */
    has: (kind) => adapter !== null && CONDITION_KINDS.includes(kind),
    /** Reads what is stored and the places, once; false when they could not be read, and the next call tries again. */
    load() {
      if (!adapter || loaded) return Promise.resolve(loaded);
      loading ??= Promise.resolve().then(() => Promise.all([adapter.list(), adapter.places()])).then(([records, given]) => {
        const read = records.map((record) => WexTemplateConditionsSchema.parse(record));
        places = WexTemplatePlacesSchema.parse(given);
        for (const { template, conditions } of read) stored.set(template, conditions);
        loaded = true;
        changed();
        return true;
      }).catch(() => false).finally(() => { loading = null; });
      return loading;
    },
    places: () => places,
    typeOf,
    /** @param {string} id */
    isSet: (id) => stored.has(id),
    /** What it has, or what to start with. @param {string} id @returns {readonly Condition[]} */
    of: (id) => stored.get(id) ?? sent[id] ?? [WHOLE_SITE],
    /** Its places in words. @param {string} id */
    text(id) {
      const conditions = stored.get(id);
      if (!conditions) return 'Not set';
      const included = conditions.filter(({ use }) => use === 'include').map(nameOf);
      const excluded = conditions.filter(({ use }) => use === 'exclude').map(nameOf);
      if (!included.length) return 'None';
      return included.join(', ') + (excluded.length ? `, except ${excluded.join(', ')}` : '');
    },
    /** The first of these templates that is included in the very same place. @param {Condition} condition @param {readonly string[]} ids */
    sharedWith: (condition, ids) => (condition.use !== 'include' ? undefined : ids.find((id) => stored.get(id)
      ?.some((other) => other.use === 'include' && templateConditionPlace(other) === templateConditionPlace(condition)))),
    /** False when the host did not confirm it. @param {string} id @param {readonly Condition[]} conditions */
    async save(id, conditions) {
      if (!adapter || !loaded) return false;
      try {
        const record = WexTemplateConditionsSchema.parse({ schema: WEX_TEMPLATE_CONDITIONS_SCHEMA, template: id, conditions });
        WexTemplateReceiptSchema.parse(await adapter.save(record));
        stored.set(id, record.conditions);
      } catch {
        return false;
      }
      changed();
      return true;
    },
    /** A deleted template's go with it. @param {string} id */
    forget: (id) => { stored.delete(id); },
    canSearch: typeof adapter?.search === 'function',
    /** Null when the host could not answer. @param {string} type @param {string} words */
    search: (type, words) => Promise.resolve().then(() => adapter?.search?.(type, words) ?? [])
      .then((items) => items.slice(0, 20).map((item) => WexTemplatePlaceItemSchema.parse(item))).catch(() => null),
    /** @param {() => void} listener */
    onChange: (listener) => { listeners.add(listener); },
  };
}

/** @typedef {ReturnType<typeof createTemplateConditions>} TemplateConditions */
