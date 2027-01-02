import {
  unregisteredInTemplate,
  WEX_TEMPLATE_CONFIGURATION_SCHEMA,
  WexTemplateConfigurationSchema,
  WexTemplateLoadResultSchema,
  WexTemplateReceiptSchema,
} from '@weerax/schemas';
import { elementRegistration, registeredElement, registeredProperties } from './admin-station-element-registration.js';
import { createTemplateBodyElement } from './admin-station-template-element-icons.js';
import { createTemplateWrapper, templateElementId, templateElementsIn, templateElementType, templateWrappersIn, TEMPLATE_LABEL } from './admin-station-template-elements.js';
import { templateChangeCount, undoAllTemplateChanges } from './admin-station-template-history.js';
import { settingAttribute } from './admin-station-template-responsive.js';
import { holdsImage, imageValue, storableImage, TEMPLATE_IMAGE } from './admin-station-template-media.js';
import { holdsLink, storableLink, TEMPLATE_LINK } from './admin-station-template-link.js';
import { countsOnDevice, holdsText, TEMPLATE_TEXT, TEMPLATE_TEXT_HOVER } from './admin-station-template-text.js';
import { KIT_TEMPLATES, KIT_VERSIONS } from './admin-station-template-kit.js';
import { keepSentColours } from './admin-station-template-sent-colours.js';
import { kitAddressesIn, sentMediaFrom, sentMediaOf } from './admin-station-template-sent-media.js';
import { isEarlierVersion, sameTemplate } from './admin-station-template-versions.js';
import { lacksPart, publishTemplate, WEBSITE_LACKS } from './admin-station-website-parts.js';

/**
 * Saving a template (`wex-template-configuration@2`, `@weerax/schemas`, ADR 0047). The canvas holds the one state that
 * Layers, the Editor and the body shell work on; reading it into a configuration and building it from one are the only two
 * paths between it and storage. The host supplies the adapter (load, save, publish); WEX stores nothing itself and never
 * takes a template as saved or published before a valid receipt.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 * @typedef {import('@weerax/schemas').WexTemplateAdapter} TemplateAdapter
 * @typedef {import('@weerax/schemas').WexTemplateReceipt} Receipt
 * @typedef {{ ok: true, template: Template, receipt: Receipt | null } | { ok: false, error: string }} PersistResult
 *   `receipt` is null when there was nothing new to write.
 * @typedef {{ saveable: boolean, publishable: boolean, canUndo: boolean, changed: boolean, busy: boolean }} TemplateState
 */

/** The settings of `field` and the attribute each is kept in, for every scope. @param {Element} field */
const settingsOf = (field) => registeredProperties(templateElementType(field)).flatMap((property) =>
  (property.devices === 'all' ? /** @type {const} */ (['all']) : /** @type {const} */ (['desktop', 'tablet', 'mobile']))
    .map((scope) => ({ scope, property, id: property.id, attribute: settingAttribute(property, scope === 'all' ? 'desktop' : scope) })));

/** Its words, or its picture once the host has it. @param {Element} field @returns {TemplateElement['content']} */
function readContent(field) {
  const text = holdsText(field) ? field.getAttribute(TEMPLATE_TEXT) : null;
  const hover = field.getAttribute(TEMPLATE_TEXT_HOVER);
  if (text !== null) return { kind: 'static', text, ...(hover ? { hover } : {}) };
  const image = holdsImage(field) ? storableImage(field) : null;
  return image ? { kind: 'static', image } : undefined;
}

/** An element and all it holds, as it is stored. @param {Element} field @returns {TemplateElement} */
export function readElement(field) {
  /** @type {TemplateElement['settings']} */
  const settings = {};
  for (const { scope, property, id, attribute } of settingsOf(field)) {
    const code = field.getAttribute(attribute);
    // One the element's other choices rule out is not in effect, so it is not stored.
    if (code !== null && (scope === 'all' || countsOnDevice(field, property, scope, code))) (settings[scope] ??= {})[id] = code;
  }
  const content = readContent(field);
  const link = holdsLink(field) ? storableLink(field) : null;
  const label = field.getAttribute(TEMPLATE_LABEL);
  return { id: templateElementId(field), type: templateElementType(field), ...(label ? { label } : {}), ...(content ? { content } : {}), ...(link ? { link } : {}), settings, children: templateElementsIn(field).map(readElement) };
}

/** The template as it stands on the canvas. @param {Element} editor @returns {Template} */
export function readTemplate(editor) {
  const name = editor.getAttribute('data-template-title');
  return WexTemplateConfigurationSchema.parse({
    schema: WEX_TEMPLATE_CONFIGURATION_SCHEMA,
    id: editor.getAttribute('data-template-id'),
    kind: editor.getAttribute('data-template-kind'),
    ...(name ? { name } : {}),
    roots: templateWrappersIn(editor).map(readElement),
  });
}

/** Makes `field` the stored element, with all it holds. @param {Element} field @param {TemplateElement} element */
export function buildElement(field, { id, label, content, link, settings, children }) {
  field.setAttribute('data-field-name', id);
  if (label === undefined) field.removeAttribute(TEMPLATE_LABEL);
  else field.setAttribute(TEMPLATE_LABEL, label);
  if (content && 'text' in content) field.setAttribute(TEMPLATE_TEXT, content.text);
  else field.removeAttribute(TEMPLATE_TEXT);
  if (content && 'text' in content && content.hover) field.setAttribute(TEMPLATE_TEXT_HOVER, content.hover);
  else field.removeAttribute(TEMPLATE_TEXT_HOVER);
  if (content && 'image' in content) field.setAttribute(TEMPLATE_IMAGE, imageValue(content.image));
  else field.removeAttribute(TEMPLATE_IMAGE);
  if (link === undefined) field.removeAttribute(TEMPLATE_LINK);
  else field.setAttribute(TEMPLATE_LINK, link);
  for (const { scope, id: property, attribute } of settingsOf(field)) {
    const code = settings[scope]?.[property];
    if (code === undefined) field.removeAttribute(attribute);
    else field.setAttribute(attribute, code);
  }
  templateElementsIn(field).forEach((child) => child.remove());
  for (const child of children) field.append(createElementFrom(field.ownerDocument, child));
}

/** @param {Document} document @param {TemplateElement} element */
export function createElementFrom(document, element) {
  const field = createTemplateBodyElement(document, element.type, registeredElement(element.type)?.name ?? element.type);
  buildElement(field, element);
  return field;
}

/** Puts a template on the canvas; no step in the change history. @param {Element} editor @param {Template} template */
export function applyTemplate(editor, template) {
  const wrappers = templateWrappersIn(editor);
  template.roots.forEach((root, index) => {
    const wrapper = wrappers[index] ?? createTemplateWrapper(editor.ownerDocument, editor.getAttribute('data-admin-template-name') ?? '');
    buildElement(wrapper, root);
    if (!wrappers[index]) editor.append(wrapper);
  });
  wrappers.slice(template.roots.length).forEach((wrapper) => wrapper.remove());
}

/** The template's name wherever its editor has it: its record, the Header, and the heading of its Main wrappers. Without one it is `called`
 * what its kind is, which is no part of the record. @param {Element} editor @param {string | undefined} given @param {string} [called] */
function nameEditor(editor, given, called = '') {
  if (given) editor.setAttribute('data-template-title', given); else editor.removeAttribute('data-template-title');
  const name = given ?? called;
  editor.setAttribute('data-admin-template-name', name);
  for (const wrapper of templateWrappersIn(editor)) {
    wrapper.setAttribute('data-field-label', name);
    wrapper.setAttribute('aria-label', `${name} shell`);
  }
}

/** @param {unknown} value @returns {value is TemplateAdapter} */
export function isTemplateAdapter(value) {
  if (typeof value !== 'object' || value === null) return false;
  return ['load', 'save', 'publish'].every((name) => typeof Reflect.get(value, name) === 'function');
}

/** One open template and what the host last confirmed of it. `sent` is the one WEX sent under this identity, a draft shown where the host has
 * none, or has one of WEX's `versions` before it and nothing of the business's own, and stored only by Save or Publish (ADR 0052).
 * `keepColours` stores what the template needs before it, false when it could not (ADR 0054).
 * @param {Element} editor @param {TemplateAdapter | null} adapter @param {Template | null} [sent] @param {readonly string[]} [versions]
 * `media` tells which files of what WEX sent are here (ADR 0067); it is asked only for one that has some.
 * @param {(action: 'save' | 'publish', template: Template) => Promise<boolean>} [keepColours]
 * @param {() => Promise<import('./admin-station-template-sent-media.js').SentMedia>} [media] */
export function createTemplateStore(editor, adapter, sent = null, versions = [], keepColours = async () => true, media = async () => sentMediaFrom({})) {
  const needsFiles = sent !== null && kitAddressesIn(sent).length > 0;
  /** What WEX sent, as it can be shown here; null while its files are not. */
  let here = needsFiles ? null : sent;
  /** As it opens with nothing stored. */
  const blank = readTemplate(editor);
  const called = editor.getAttribute('data-admin-template-name') ?? '';
  /** @type {Template | null} */
  let saved = null;
  /** @type {Template | null} */
  let published = null;
  /** What WEX sent, once it is what is shown. @type {Template | null} */
  let draft = null;
  let loaded = !adapter;
  let busy = false;
  /** What is published is not on the website as this Studio makes it, so it may be published again unchanged (ADR 0051). */
  let republish = false;
  /** @type {Promise<boolean> | null} */
  let loading = null;
  /** What Discard goes back to. */
  const kept = () => saved ?? draft ?? published ?? blank;
  /** @param {Template} template */
  const show = (template) => {
    applyTemplate(editor, template);
    nameEditor(editor, template.name, called);
  };

  /**
   * Reads the stored template once and shows it; false when it could not be read, and the next call tries again. A template
   * changed here in the meantime is left as it is: `loaded` then stays false, so nothing is written over the stored one.
   */
  function load() {
    if (loaded || !adapter) return Promise.resolve(true);
    loading ??= Promise.resolve().then(() => Promise.all([adapter.load(blank.id), lacksPart(adapter, blank.id), needsFiles ? media() : null])).then(async ([result, lacks, files]) => {
      const stored = WexTemplateLoadResultSchema.parse(result);
      for (const template of [stored.template, stored.published]) {
        if (!template) continue;
        if (template.id !== blank.id || template.kind !== blank.kind) throw new Error('The host returned another template.');
        const unknown = unregisteredInTemplate(template, elementRegistration);
        if (unknown.length) throw new Error(`The template has what is not registered: ${unknown.join('; ')}`);
      }
      const own = stored.template ?? stored.published;
      if (files && sent) here = files.arrived(sent);
      const newer = own !== null && here !== null && await isEarlierVersion(files ? files.asSent(own) : own, sent, versions);
      if (own && templateChangeCount(editor) > 0) return false;
      saved = newer ? null : stored.template;
      published = stored.published;
      republish = lacks && published !== null;
      // Changed here already, it stays as it is: there is nothing stored to protect.
      if ((!own || newer) && here && templateChangeCount(editor) === 0) draft = here;
      const opened = draft ?? own;
      if (opened) show(opened);
      loaded = true;
      return true;
    }).catch(() => false).finally(() => { loading = null; });
    return loading;
  }

  /** @param {'save' | 'publish'} action @param {Template} template @returns {Promise<Receipt | null>} */
  async function write(action, template) {
    const before = action === 'save' ? saved : published;
    if (!adapter || (before && sameTemplate(before, template) && !(action === 'publish' && republish))) return null;
    const receipt = WexTemplateReceiptSchema.parse(await (action === 'save' ? adapter.save(template) : publishTemplate(adapter, template)));
    if (action === 'save') saved = template; else { published = template; republish = false; }
    return receipt;
  }

  return {
    load,
    /** @returns {TemplateState} */
    state() {
      const now = readTemplate(editor);
      return {
        saveable: !sameTemplate(now, kept()), publishable: republish || !sameTemplate(now, published ?? blank),
        canUndo: templateChangeCount(editor) > 0, changed: !sameTemplate(now, kept()), busy,
      };
    },
    /**
     * Save, or Publish, which saves first. On a failure every change and step stays. What is changed while it runs is not
     * in it, and stays unsaved. @param {'save' | 'publish'} action @returns {Promise<PersistResult>}
     */
    async persist(action) {
      if (!adapter) return { ok: false, error: 'adapter-unavailable' };
      if (busy) return { ok: false, error: 'busy' };
      busy = true;
      try {
        // Never write over a template that could not be read, or that is not the one shown.
        if (!await load()) return { ok: false, error: 'not-loaded' };
        const template = readTemplate(editor);
        if (!await keepColours(action, template)) return { ok: false, error: 'persistence-failed' };
        const receipt = await write('save', template);
        return { ok: true, template, receipt: action === 'publish' ? await write('publish', template) : receipt };
      } catch (cause) {
        return { ok: false, error: cause instanceof Error && cause.message in WEBSITE_LACKS ? cause.message : 'persistence-failed' };
      } finally {
        busy = false;
      }
    },
    /** Takes in a name the template was given and stored with elsewhere, its card; what else is changed here stays unsaved. @param {string} name */
    rename(name) {
      nameEditor(editor, name);
      if (saved ?? draft) saved = { .../** @type {Template} */ (saved ?? draft), name };
    },
    /** Shows what WEX sent in place of the business's own, as a change not saved yet: Discard goes back. */
    takeSent() {
      if (!loaded || busy || !here) return;
      undoAllTemplateChanges(editor);
      show(here);
    },
    /** Back to what was last saved; with nothing saved, to how it opened. */
    discard() {
      undoAllTemplateChanges(editor);
      if (!sameTemplate(readTemplate(editor), kept())) show(kept());
    },
  };
}

/** @typedef {ReturnType<typeof createTemplateStore>} TemplateStore */

/** @type {WeakMap<Element, TemplateAdapter>} */
const adapters = new WeakMap();
/** @type {WeakMap<Element, TemplateStore>} */
const stores = new WeakMap();

/** Registers the host's adapter for one mounted Admin shell; anything else is ignored. @param {Element} shell @param {unknown} adapter */
export function setTemplateAdapter(shell, adapter) {
  if (isTemplateAdapter(adapter)) adapters.set(shell, adapter);
}

/** Starts a template's store, once its canvas is built. @param {Element} shell @param {Element} editor */
export function openTemplateStore(shell, editor) {
  if (!templateWrappersIn(editor).length) return null;
  const id = editor.getAttribute('data-template-id') ?? '';
  const store = createTemplateStore(editor, adapters.get(shell) ?? null, KIT_TEMPLATES.find((template) => template.id === id) ?? null, KIT_VERSIONS[id],
    (action, template) => keepSentColours(shell, action, template), () => sentMediaOf(shell));
  stores.set(editor, store);
  return store;
}

/** The host's adapter for one mounted Admin shell. @param {Element} shell */
export const templateAdapterFor = (shell) => adapters.get(shell) ?? null;

/** @param {Element | null} editor */
export const templateStoreFor = (editor) => (editor && stores.get(editor)) || null;
