import { z } from 'zod';

import { allowedPropertyChoices, parsePropertySize, WEX_ADDED_COLOUR_PREFIX, type WexElementRegistration } from '../registration/element-registration.schema.js';
import type { WexTemplateConditionsAdapter, WexTemplateOverview } from './template-conditions.schema.js';
import type { WexWebsitePart } from '../website/website-version.schema.js';

/**
 * WEX Template configuration v2: one website part as WEX keeps it, its Main wrappers and their elements in order and what was chosen for each. A
 * setting that is absent inherits. It holds registered choices by code, and a size the user typed (`320px`, `50pct`) where one is
 * registered, never a token's value or CSS. The
 * host supplies the storage adapter; WEX owns this record.
 */
export const WEX_TEMPLATE_CONFIGURATION_SCHEMA = 'wex-template-configuration@2';

/** The first version had one Main wrapper, as `root`. It is still read, never written. */
const FIRST_SCHEMA = 'wex-template-configuration@1';

const CodeSchema = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** A registered choice, or `added-` and the id of a colour the business added. */
const ChosenSchema = z.string().max(120).regex(/^[a-z0-9][a-z0-9-]*$/);

/** An element's permanent identity: made once with the element, kept wherever it is moved, never a place or a label. */
export const WexTemplateElementIdSchema = z.string().regex(/^el-[a-z2-7]{16}$/);

/** What a setting was chosen for: one device, or `all` when it cannot differ by device. */
export const WexTemplateSettingScopeSchema = z.enum(['all', 'desktop', 'tablet', 'mobile']);

/** The most characters one Text holds. */
export const WEX_TEMPLATE_TEXT_MAX = 5000;

/** The most characters an Image's description holds. */
export const WEX_TEMPLATE_ALT_MAX = 500;

/** A picture the host stores: a safe web address, never the file itself. `alt` describes it for those who cannot see it. */
export const WexTemplateImageSchema = z.object({
  src: z.string().max(2048).url().refine((value) => /^https:\/\//i.test(value), 'Image URLs must use HTTPS.'),
  alt: z.string().max(WEX_TEMPLATE_ALT_MAX),
}).strict();

/** The most characters a link has. */
export const WEX_TEMPLATE_LINK_MAX = 2048;

/** Where an element goes when it is pressed: a web address, an email address, a telephone number, a page of the same website
 * (`/contact`) or a place on the page (`#prices`). Nothing else, so no link ever runs a script. */
export const WexTemplateLinkSchema = z.string().max(WEX_TEMPLATE_LINK_MAX)
  .regex(/^(?:https?:\/\/[^\s\\/?#]+[^\s\\]*|mailto:[^\s\\@]+@[^\s\\@]+|tel:\+?[\d().-]+|\/(?!\/)[^\s\\]*|#[^\s\\]+)$/i, 'A link is a web, email or telephone address, a page or a place on one.');

/** What an element holds of its own, apart from how it looks: words or a picture. `static` is given in WEX. `hover`: the words there while it is pointed at (ADR 0061). */
export const WexTemplateContentSchema = z.union([
  z.object({ kind: z.literal('static'), text: z.string().min(1).max(WEX_TEMPLATE_TEXT_MAX), hover: z.string().min(1).max(WEX_TEMPLATE_TEXT_MAX).optional() }).strict(),
  z.object({ kind: z.literal('static'), image: WexTemplateImageSchema }).strict(),
]);

export interface WexTemplateElement {
  id: string;
  type: string;
  /** What the user calls it in Layers; absent while it goes by what it is. Never an identity, and never on the website. */
  label?: string | undefined;
  /** Absent while there is none. */
  content?: z.infer<typeof WexTemplateContentSchema> | undefined;
  /** Absent while it goes nowhere. */
  link?: string | undefined;
  /** The chosen codes by property, for each scope that has any. */
  settings: Partial<Record<WexTemplateSettingScope, Record<string, string>>>;
  children: WexTemplateElement[];
}

export const WexTemplateElementSchema: z.ZodType<WexTemplateElement> = z.lazy(() => z.object({
  id: WexTemplateElementIdSchema,
  type: CodeSchema,
  label: WexTemplateNameSchema.optional(),
  content: WexTemplateContentSchema.optional(),
  link: WexTemplateLinkSchema.optional(),
  settings: z.partialRecord(WexTemplateSettingScopeSchema, z.record(CodeSchema, ChosenSchema)),
  children: z.array(WexTemplateElementSchema),
}).strict());

/** Which template: a kind's own has the kind as its id. */
export const WexTemplateIdSchema = CodeSchema;

/** The most characters a template's name has. */
export const WEX_TEMPLATE_NAME_MAX = 80;

/** The name the user gave a template, or a layer. */
export const WexTemplateNameSchema = z.string().trim().min(1).max(WEX_TEMPLATE_NAME_MAX);

/** @internal A record of the first version as one of this version. */
function upgraded(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || !('schema' in value) || value.schema !== FIRST_SCHEMA || !('root' in value) || 'roots' in value) return value;
  const { root, ...rest } = value;
  return { ...rest, schema: WEX_TEMPLATE_CONFIGURATION_SCHEMA, roots: [root] };
}

/** `roots` are the Main wrappers, first to last. `name` is absent for a kind's own template. An id appears once. */
export const WexTemplateConfigurationSchema = z.preprocess(upgraded, z.object({
  schema: z.literal(WEX_TEMPLATE_CONFIGURATION_SCHEMA),
  id: WexTemplateIdSchema,
  kind: CodeSchema,
  name: WexTemplateNameSchema.optional(),
  roots: z.array(WexTemplateElementSchema).min(1),
}).strict().refine(({ roots }) => {
  const ids = roots.flatMap(elementsIn).map(({ id }) => id);
  return new Set(ids).size === ids.length;
}, 'Element ids must be unique.'));

function elementsIn(element: WexTemplateElement): WexTemplateElement[] {
  return [element, ...element.children.flatMap(elementsIn)];
}

/**
 * What in a template the registration does not have: an element, one held where it may not be, a property the element does
 * not have, a choice, one made for the wrong scope or one its others rule out, or content or a link it cannot have (the Main wrapper has none). Empty when it all is registered. An added colour is not looked up: the
 * business may remove one that a template still names.
 */
export function unregisteredInTemplate(configuration: WexTemplateConfiguration, registration: WexElementRegistration): string[] {
  const properties = new Map(registration.properties.map((property) => [property.id, property]));
  const wrappers = new Set(configuration.roots.map(({ id }) => id));
  const wrongWrappers = configuration.roots.filter(({ type }) => type !== 'div').map(({ id, type }) => `${id}: a Main wrapper is ${type}`);
  /** Those that do not nest, inside another of their type. */
  const nested = (element: WexTemplateElement, around: readonly string[]): string[] => [
    ...(around.includes(element.type) ? [`${element.id}: ${element.type} is inside another one`] : []),
    ...element.children.flatMap((child) => nested(child, single.has(element.type) ? [...around, element.type] : around)),
  ];
  const single = new Set(registration.elements.filter(({ nests }) => nests === false).map(({ type }) => type));
  return [...wrongWrappers, ...configuration.roots.flatMap((root) => nested(root, [])), ...configuration.roots.flatMap(elementsIn).flatMap(({ id, type, content, link, settings, children }) => {
    const definition = registration.elements.find((element) => element.type === type);
    if (!definition) return [`${id}: element ${type}`];
    const own = new Set(definition.sections.flatMap((section) => section.properties));
    const parts = definition.parts && definition.parts.join() !== children.map((child) => child.type).join() ? [`${id}: ${type} has other parts`] : [];
    const held = definition.parts ? parts : children.filter((child) => !definition.children.includes(child.type)).map((child) => `${id}: ${type} holds ${child.type}`);
    const holds = content && ('text' in content ? 'text' : 'image');
    const wrongContent = holds && definition.content !== holds ? [`${id}: ${type} holds ${holds}`] : [];
    const wrongLink = link !== undefined && (!definition.link || wrappers.has(id)) ? [`${id}: ${type} has a link`] : [];
    // On a device, what it has there or follows from a wider one.
    const onDevice = (scope: string) => (property: string) => {
      const scopes = ['mobile', 'tablet', 'desktop'] as const;
      const from = scopes.findIndex((each) => each === scope);
      return from < 0 ? settings.all?.[property] ?? null : scopes.slice(from).map((each) => settings[each]?.[property]).find(Boolean) ?? null;
    };
    const chosen = Object.entries(settings).flatMap(([scope, choices]) => Object.entries(choices).flatMap(([name, code]) => {
      const property = own.has(name) ? properties.get(name) : undefined;
      const known = allowedPropertyChoices(registration, type, name, onDevice(scope)).some((choice) => choice.code === code)
        || (property?.addedColours && code.startsWith(WEX_ADDED_COLOUR_PREFIX))
        || (own.has(name) && property?.units?.some((unit) => unit === parsePropertySize(code)?.unit));
      const allowed = property && known && (property.devices === 'all') === (scope === 'all');
      return allowed ? [] : [`${id}: ${scope} ${name} ${code}`];
    }));
    return [...held, ...wrongContent, ...wrongLink, ...chosen];
  })];
}

/** WEX treats a template as saved or published only after receiving a valid receipt. */
export const WexTemplateReceiptSchema = z.object({
  persisted: z.literal(true),
  revision: z.number().int().nonnegative(),
}).strict();

/** What `load` returns: the saved and the published template, each null when none exists yet. */
export const WexTemplateLoadResultSchema = z.object({
  template: WexTemplateConfigurationSchema.nullable(),
  published: WexTemplateConfigurationSchema.nullable(),
}).strict();

export type WexTemplateSettingScope = z.infer<typeof WexTemplateSettingScopeSchema>;
export type WexTemplateConfiguration = z.infer<typeof WexTemplateConfigurationSchema>;
export type WexTemplateReceipt = z.infer<typeof WexTemplateReceiptSchema>;
export type WexTemplateLoadResult = z.infer<typeof WexTemplateLoadResultSchema>;

/**
 * The host-supplied storage adapter, already scoped by the host to one business. `save` keeps a working copy; `publish` makes
 * the template the live one. Each resolves with a receipt only once persistence succeeded, and rejects otherwise. `list` gives
 * every stored template, as it was last saved; a host without it stores templates that the Editor cannot show in a list. `remove`
 * deletes a template, both what was saved and what was published; without it the Studio offers no Delete.
 */
export interface WexTemplateAdapter {
  load(id: string): Promise<WexTemplateLoadResult>;
  save(template: WexTemplateConfiguration): Promise<WexTemplateReceipt>;
  /** With `website()`, `website` comes along: the template's exact JSON text and its website version, stored with it or not at all (ADR 0051). */
  publish(template: WexTemplateConfiguration, website?: { record: string; part: WexWebsitePart }): Promise<WexTemplateReceipt>;
  /** Which published templates have a website version, and of which contract. A host without it is sent none. */
  website?(): Promise<Array<{ id: string; contract: string }>>;
  /** What of a website version it writes besides what the first ones had: `menus` (ADR 0055), and `scroll`: it loads the website's script (ADR 0057). It is never sent what is not named here. */
  websiteDraws?: ReadonlyArray<string>;
  list?(): Promise<WexTemplateConfiguration[]>;
  remove?(id: string): Promise<WexTemplateReceipt>;
  /** Which stored templates are published, and by whom and when they were last changed. A host without it shows none of that. */
  overview?(): Promise<WexTemplateOverview>;
  /** Where templates are shown (ADR 0053). */
  conditions?: WexTemplateConditionsAdapter;
}
