import { unregisteredInTemplate, WEX_TEMPLATE_CONFIGURATION_SCHEMA, WexTemplateConfigurationSchema, WexTemplateOverviewSchema, WexTemplateReceiptSchema } from '@weerax/schemas';
import { elementRegistration } from './admin-station-element-registration.js';
import { buildElement, createElementFrom, readElement, templateAdapterFor } from './admin-station-template-configuration.js';
import { createTemplateElementId, createTemplateWrapper, isMainWrapper } from './admin-station-template-elements.js';
import { KIT_TEMPLATES, KIT_VERSIONS } from './admin-station-template-kit.js';
import { keepSentColours } from './admin-station-template-sent-colours.js';
import { kitAddressesIn, sentMediaOf } from './admin-station-template-sent-media.js';
import { isEarlierVersion, sameTemplate } from './admin-station-template-versions.js';

/**
 * Reusing what was built (ADR 0049): a Div or a Main wrapper saved as a template of its own, the list of saved templates, and
 * their elements put into another one. It is an independent copy: every element gets a new identity, both when it is
 * saved and when it is used, so nothing is shared. The record, its schema and the host's adapter are those of ADR 0047.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 */

/** The kind of a composition that is no website part of its own. */
export const COMPONENT_KIND = 'component';
/** The kind of a page of the website. */
export const PAGE_KIND = 'page';

/** @param {TemplateElement} element @returns {TemplateElement} */
const renewed = (element) => ({ ...element, id: createTemplateElementId(), children: element.children.map(renewed) });

/** A new template's own identity. @param {string} kind */
export const createTemplateId = (kind) => `${kind}-${createTemplateElementId()}`;

/** A Div or a Main wrapper as a new template. A Div is put in a Main wrapper with nothing chosen, so it keeps its own link and settings.
 * @param {Element} field @param {string} kind @param {string} name @returns {Template} */
export function templateFrom(field, kind, name) {
  const element = renewed(readElement(field));
  const root = isMainWrapper(field) ? element : { id: createTemplateElementId(), type: 'div', settings: {}, children: [element] };
  return WexTemplateConfigurationSchema.parse({ schema: WEX_TEMPLATE_CONFIGURATION_SCHEMA, id: createTemplateId(kind), kind, name, roots: [root] });
}

/** A template of its own that is the same as `template`. @param {Template} template @param {string} name @returns {Template} */
export const copyOfTemplate = (template, name) => ({ ...template, id: createTemplateId(template.kind), name, roots: template.roots.map(renewed) });

/** A template's Main wrappers, to be sections of another one. @param {Document} document @param {Template} template @param {string} label */
export const sectionsFrom = (document, template, label) => template.roots.map((root) => {
  const wrapper = createTemplateWrapper(document, label);
  buildElement(wrapper, renewed(root));
  return wrapper;
});

/** A template's elements, to go inside a Div or a Main wrapper: each of its Main wrappers is a Div there. One with nothing chosen that holds
 * one element only stood around it, so that element goes in alone. @param {Document} document @param {Template} template */
export const elementsFrom = (document, template) => template.roots.map((root) => {
  const [only, ...others] = root.children;
  return createElementFrom(document, renewed(only && !others.length && !Object.keys(root.settings).length ? only : root));
});

/** The saved templates by kind, the most related first: those of the kind that is open, then the others in the order given. A kind with
 * none is left out, and so are pages, which are no part of another template, and a website part's own template (its id is its kind):
 * saving that one makes no template to reuse, only Save as Template, Add New and Duplicate do.
 * @param {readonly Template[]} templates @param {string | null} open the kind that is open
 * @param {ReadonlyArray<readonly [kind: string, title: string]>} kinds */
export const relatedTemplates = (templates, open, kinds) => [...kinds.filter(([kind]) => kind === open), ...kinds.filter(([kind]) => kind !== open)]
  .map(([kind, title]) => ({ title, templates: templates.filter((template) => template.kind === kind && template.id !== kind) }))
  .filter((group) => group.templates.length);

/** The saved templates of one business, as its host has them. What is saved while the page is open is added to them.
 * A template WEX sent is among them until the business has its own under that identity; one of WEX's `versions` before it is not its own (ADR 0052).
 * @param {Element} shell @param {readonly Template[]} [kit] @param {Readonly<Record<string, readonly string[]>>} [versions] */
export function createTemplateLibrary(shell, kit = KIT_TEMPLATES, versions = KIT_VERSIONS) {
  const adapter = templateAdapterFor(shell);
  /** @type {Map<string, Template>} */
  const held = new Map();
  /** As WEX sent them, and those of them that can be shown here. One with files has to wait for what the media library says (ADR 0067). */
  const given = new Map((adapter ? kit : []).map((template) => [template.id, template]));
  const sent = new Map([...given].filter(([, template]) => !kitAddressesIn(template).length));
  /** Those that came without their files. @type {Template[]} */
  let withheld = [];
  /** Those the business stored as WEX sent them before. @type {Set<string>} */
  const earlier = new Set();
  /** @param {string} id */
  const shown = (id) => (earlier.has(id) ? sent.get(id) : held.get(id) ?? sent.get(id)) ?? null;
  /** @param {Template} template */
  const hold = (template) => {
    held.set(template.id, template);
    earlier.delete(template.id);
  };
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const changed = () => listeners.forEach((listener) => listener());
  /** What the host tells of each besides its record; null where it tells nothing. @type {Map<string, import('@weerax/schemas').WexTemplateOverview[number]> | null} */
  let facts = null;
  let factsAsked = 0;
  const readFacts = async () => {
    if (typeof adapter?.overview !== 'function') return;
    factsAsked += 1;
    const question = factsAsked;
    const read = await Promise.resolve().then(() => adapter.overview?.()).then((told) => WexTemplateOverviewSchema.parse(told), () => null);
    // A later question has a later answer.
    if (question === factsAsked && read) facts = new Map(read.map((each) => [each.id, each]));
  };
  /** Shown at once, and again with what the host then tells of it. */
  const stored = () => {
    changed();
    void readFacts().then(changed);
  };
  return {
    /** Reads the host's list. One that is not valid, or has what is not registered, is left out. */
    async load() {
      const files = sent.size < given.size ? await sentMediaOf(shell) : null;
      withheld = [];
      for (const [id, template] of files ? given : []) {
        const here = files?.arrived(template);
        if (here) sent.set(id, here); else withheld.push(template);
      }
      const listed = await Promise.resolve().then(() => adapter?.list?.() ?? []).catch(() => []);
      for (const record of Array.isArray(listed) ? listed : []) {
        const { success, data } = WexTemplateConfigurationSchema.safeParse(record);
        if (!success || unregisteredInTemplate(data, elementRegistration).length) continue;
        const before = sent.has(data.id) && await isEarlierVersion(files ? files.asSent(data) : data, given.get(data.id) ?? null, versions[data.id] ?? []);
        // One saved since then is newer than the list.
        if (held.has(data.id)) continue;
        hold(data);
        if (before) earlier.add(data.id);
      }
      stored();
    },
    /** @param {string} [kind] */
    templates: (kind) => [...new Set([...held.keys(), ...sent.keys()])].flatMap((id) => shown(id) ?? []).filter((template) => !kind || template.kind === kind),
    /** What WEX sent and cannot be shown, as files of it are not in this business's media library. */
    withheld: () => withheld,
    /** @param {string} id */
    find: shown,
    /** Whether the business has it, not only WEX. @param {string} id */
    isStored: (id) => held.has(id),
    /** Whether it is published, and by whom and when it was changed; null when the host does not tell. @param {string} id */
    facts: (id) => (facts ? facts.get(id) ?? { id, published: false } : null),
    /** Whether the business's own is another than what WEX sent. @param {string} id */
    differsFromSent(id) {
      const [own, other] = [shown(id), sent.get(id)];
      return Boolean(own && other && !sameTemplate(own, other));
    },
    /** Takes in what an open template was saved as. @param {Template} template */
    keep(template) {
      hold(template);
      stored();
    },
    /** Saves a template that is new, or has a new name; false when the host did not confirm it, and then it is not in the list. @param {Template} template */
    async save(template) {
      if (!adapter || !await keepSentColours(shell, 'save', template)) return false;
      try {
        WexTemplateReceiptSchema.parse(await adapter.save(template));
      } catch {
        return false;
      }
      hold(template);
      stored();
      return true;
    },
    /** Whether the host can delete a stored template. */
    canRemove: typeof adapter?.remove === 'function',
    /** Deletes a stored template, the published one too; false when the host did not confirm it, and then it stays in the list. @param {string} id */
    async remove(id) {
      if (!adapter?.remove) return false;
      try {
        WexTemplateReceiptSchema.parse(await adapter.remove(id));
      } catch {
        return false;
      }
      held.delete(id);
      earlier.delete(id);
      stored();
      return true;
    },
    /** @param {() => void} listener */
    onChange: (listener) => { listeners.add(listener); },
  };
}

/** @typedef {ReturnType<typeof createTemplateLibrary>} TemplateLibrary */
