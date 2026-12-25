import { z } from 'zod';

import { WEX_ADDED_COLOUR_PREFIX, type WexElementRegistration } from '../registration/element-registration.schema.js';

/**
 * WEX Template configuration v1: one website part as WEX keeps it, its elements in order and what was chosen for each. A
 * setting that is absent inherits. It holds registered choices by code, never a visual value, a token's value or CSS. The
 * host supplies the storage adapter; WEX owns this record.
 */
export const WEX_TEMPLATE_CONFIGURATION_SCHEMA = 'wex-template-configuration@1';

const CodeSchema = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** A registered choice, or `added-` and the id of a colour the business added. */
const ChosenSchema = z.string().max(120).regex(/^[a-z0-9][a-z0-9-]*$/);

/** An element's permanent identity: made once with the element, kept wherever it is moved, never a place or a label. */
export const WexTemplateElementIdSchema = z.string().regex(/^el-[a-z2-7]{16}$/);

/** What a setting was chosen for: one device, or `all` when it cannot differ by device. */
export const WexTemplateSettingScopeSchema = z.enum(['all', 'desktop', 'tablet', 'mobile']);

export interface WexTemplateElement {
  id: string;
  type: string;
  /** The chosen codes by property, for each scope that has any. */
  settings: Partial<Record<WexTemplateSettingScope, Record<string, string>>>;
  children: WexTemplateElement[];
}

export const WexTemplateElementSchema: z.ZodType<WexTemplateElement> = z.lazy(() => z.object({
  id: WexTemplateElementIdSchema,
  type: CodeSchema,
  settings: z.partialRecord(WexTemplateSettingScopeSchema, z.record(CodeSchema, ChosenSchema)),
  children: z.array(WexTemplateElementSchema),
}).strict());

/** Which template: a kind's own has the kind as its id. */
export const WexTemplateIdSchema = CodeSchema;

/** `root` is the Main wrapper. An id appears once. */
export const WexTemplateConfigurationSchema = z.object({
  schema: z.literal(WEX_TEMPLATE_CONFIGURATION_SCHEMA),
  id: WexTemplateIdSchema,
  kind: CodeSchema,
  root: WexTemplateElementSchema,
}).strict().refine(({ root }) => {
  const ids = elementsIn(root).map(({ id }) => id);
  return new Set(ids).size === ids.length;
}, 'Element ids must be unique.');

function elementsIn(element: WexTemplateElement): WexTemplateElement[] {
  return [element, ...element.children.flatMap(elementsIn)];
}

/**
 * What in a template the registration does not have: an element, one held where it may not be, a property the element does
 * not have, a choice, or one made for the wrong scope. Empty when it all is registered. An added colour is not looked up: the
 * business may remove one that a template still names.
 */
export function unregisteredInTemplate(configuration: WexTemplateConfiguration, registration: WexElementRegistration): string[] {
  const properties = new Map(registration.properties.map((property) => [property.id, property]));
  return elementsIn(configuration.root).flatMap(({ id, type, settings, children }) => {
    const definition = registration.elements.find((element) => element.type === type);
    if (!definition) return [`${id}: element ${type}`];
    const own = new Set(definition.sections.flatMap((section) => section.properties));
    const held = children.filter((child) => !definition.children.includes(child.type)).map((child) => `${id}: ${type} holds ${child.type}`);
    const chosen = Object.entries(settings).flatMap(([scope, choices]) => Object.entries(choices).flatMap(([name, code]) => {
      const property = own.has(name) ? properties.get(name) : undefined;
      const known = property?.choices.some((choice) => choice.code === code)
        || (property?.addedColours && code.startsWith(WEX_ADDED_COLOUR_PREFIX));
      const allowed = property && known && (property.devices === 'all') === (scope === 'all');
      return allowed ? [] : [`${id}: ${scope} ${name} ${code}`];
    }));
    return [...held, ...chosen];
  });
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
 * the template the live one. Each resolves with a receipt only once persistence succeeded, and rejects otherwise.
 */
export interface WexTemplateAdapter {
  load(id: string): Promise<WexTemplateLoadResult>;
  save(template: WexTemplateConfiguration): Promise<WexTemplateReceipt>;
  publish(template: WexTemplateConfiguration): Promise<WexTemplateReceipt>;
}
