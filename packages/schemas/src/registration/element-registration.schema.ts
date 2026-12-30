import { z } from 'zod';

/**
 * WEX Element registration v1: what each element is, which properties it has and what may be chosen for them. WEX owns the
 * registration (`@weerax/wex/elements`); every editing surface reads it and none lists properties of its own. It names WEX
 * tokens and never holds their values. A property with nothing chosen inherits, so Default is no registered choice.
 */
export const WEX_ELEMENT_REGISTRATION_SCHEMA = 'wex-element-registration@1';

const CodeSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** Before the id of a colour the business added on its Foundation page (`wex-foundation-profile@1`), as a chosen code. */
export const WEX_ADDED_COLOUR_PREFIX = 'added-';

/** A choice draws its `token`; without one it is None, or the browser's own word. An `icon` stands in for its name on a button. */
export const WexPropertyChoiceSchema = z.object({
  code: CodeSchema.refine((code) => code !== 'default', 'Default is nothing chosen, never a choice.')
    .refine((code) => !code.startsWith(WEX_ADDED_COLOUR_PREFIX), 'An added colour is the business\'s, never registered.'),
  name: z.string().trim().min(1),
  token: z.string().regex(/^--wex-[a-z0-9-]+$/).optional(),
  icon: CodeSchema.optional(),
  /** With this chosen, all that may be chosen for another property, by its id. */
  limits: z.record(CodeSchema, z.array(CodeSchema).min(1)).optional(),
}).strict();

export const WexPropertyFamilySchema = z.enum(['element', 'typography', 'layout', 'spacing', 'colour', 'geometry', 'shadow', 'visibility']);

/** Which shared control edits it. A `size` is typed by the user, in one of the property's `units`, and has no choices. A `preview`
 * shows the chosen icon large and opens the choices when pressed. */
export const WexPropertyControlSchema = z.enum(['dropdown', 'buttons', 'switch', 'size', 'preview']);

/** What a typed size is counted in: pixels, a percentage of the room there is, or degrees. */
export const WexPropertyUnitSchema = z.enum(['px', 'pct', 'deg']);

/** The largest number a typed size may have, by its unit. */
export const WEX_PROPERTY_SIZE_MAX = Object.freeze({ px: 9999, pct: 100, deg: 360 });

/**
 * How it differs by device: `follow`, a smaller device follows the wider one until it has a choice of its own; `separate`,
 * each device is on its own; `all`, one choice for every device.
 */
export const WexPropertyDevicesSchema = z.enum(['follow', 'separate', 'all']);

export const WexPropertyRegistrationSchema = z.object({
  id: CodeSchema,
  family: WexPropertyFamilySchema,
  name: z.string().trim().min(1),
  /** The full name, where `name` needs its section to be understood. */
  label: z.string().trim().min(1).optional(),
  control: WexPropertyControlSchema,
  devices: WexPropertyDevicesSchema,
  /** Whether it also takes the colours the business added, after its own choices. */
  addedColours: z.literal(true).optional(),
  /** The choice, or typed size, it is the same as with nothing chosen, where that sets limits or is shown. */
  base: CodeSchema.optional(),
  /** What a typed size may be counted in, the first one unless another is picked. */
  units: z.array(WexPropertyUnitSchema).min(1).optional(),
  /** Where a typed size's slider ends in pixels, when not at the widest page. More can be typed. */
  slideTo: z.number().int().positive().optional(),
  /** The property it takes the place of while the pointer is over the element. */
  hoverOf: CodeSchema.optional(),
  /** The property, with what is chosen for it, without which this one does nothing: it is then not offered. */
  needs: z.object({ id: CodeSchema, code: CodeSchema }).strict().optional(),
  choices: z.array(WexPropertyChoiceSchema)
    .refine((choices) => new Set(choices.map(({ code }) => code)).size === choices.length, 'Choice codes must be unique.'),
}).strict()
  .refine(({ control, choices, units }) => (control === 'size' ? choices.length === 0 && Boolean(units) : choices.length > 0 && !units),
    'A size has units and no choices; every other property has choices and no units.')
  // Its first choice is on, and is what it has with nothing chosen, unless its base is the other.
  .refine(({ control, choices }) => control !== 'switch' || choices.length === 2, 'A switch has two choices.')
  .refine(({ base, choices, units }) => !base || (units ? units.some((unit) => unit === parsePropertySize(base)?.unit) : choices.some(({ code }) => code === base)),
    'The base is one of its choices, or a size in one of its units.')
  .refine(({ slideTo, control }) => !slideTo || control === 'size', 'Only a size has a slider.')
  .refine(({ control, choices }) => control !== 'preview' || choices.every(({ icon }) => icon), 'A preview shows icons.')
  .refine(({ addedColours, family }) => !addedColours || family === 'colour', 'Only a colour takes added colours.');

export const WexElementTabSchema = z.enum(['settings', 'advanced']);

const StartSettingsSchema = z.partialRecord(z.enum(['all', 'desktop', 'tablet', 'mobile']), z.record(CodeSchema, CodeSchema));

/**
 * `children` are the elements it may hold directly; with none it holds nothing. `parts` are the ones it always holds, each once and
 * in this order; they are never added, moved or removed on their own. One that does not nest is never inside another of its type, at any
 * depth. `starts` is what a new one has, all of it the user's to change. `content` is what it holds of its own: `text`,
 * words, or `image`, a picture. It is content and never a property. `sections` name properties by id.
 */
export const WexElementDefinitionSchema = z.object({
  type: CodeSchema,
  name: z.string().trim().min(1),
  children: z.array(CodeSchema),
  parts: z.array(CodeSchema).min(1).optional(),
  nests: z.literal(false).optional(),
  starts: z.object({
    settings: StartSettingsSchema.optional(),
    children: z.array(z.object({ type: CodeSchema, settings: StartSettingsSchema }).strict()).optional(),
  }).strict().optional(),
  content: z.enum(['text', 'image']).optional(),
  /** Whether it may go somewhere when it is pressed. */
  link: z.literal(true).optional(),
  sections: z.array(z.object({
    tab: WexElementTabSchema,
    title: z.string().trim().min(1),
    /** Only where it has a meaning: a Header's Main wrapper, or what a Menu holds. Everywhere without it. */
    on: z.enum(['header', 'shrunk', 'menu-entry', 'held']).optional(),
    properties: z.array(CodeSchema).min(1),
  }).strict()),
}).strict();

/**
 * What a business may give defaults of its own on the Foundation page (ADR 0050). It names registered properties by id and has
 * none of its own. `fixed` are choices it always has, by property, whose limits hold: a type's own weights. Its id is kept in the
 * business's profile, so it is never renamed or given to something else.
 */
export const WexFoundationTargetSchema = z.object({
  id: CodeSchema.regex(/^[a-z]/),
  name: z.string().trim().min(1),
  fixed: z.record(CodeSchema, CodeSchema).optional(),
  properties: z.array(CodeSchema.regex(/^[a-z]/)).min(1),
}).strict();

export const WexElementRegistrationSchema = z.object({
  schema: z.literal(WEX_ELEMENT_REGISTRATION_SCHEMA),
  properties: z.array(WexPropertyRegistrationSchema),
  elements: z.array(WexElementDefinitionSchema).min(1),
  foundation: z.array(WexFoundationTargetSchema).optional(),
}).strict().superRefine(({ properties, elements, foundation = [] }, context) => {
  const ids = new Set(properties.map(({ id }) => id));
  const types = new Set(elements.map(({ type }) => type));
  const codes = new Map(properties.map(({ id, choices }) => [id, new Set(choices.map(({ code }) => code))]));
  const fail = (message: string) => context.addIssue({ code: 'custom', message });
  if (ids.size !== properties.length) fail('A property is registered once.');
  if (types.size !== elements.length) fail('An element is registered once.');
  for (const { id, needs } of properties) if (needs && (needs.id === id || !codes.get(needs.id)?.has(needs.code))) fail(`${id} needs what is not registered: ${needs.id} ${needs.code}.`);
  for (const { id, choices } of properties) for (const { limits = {} } of choices) for (const [other, allowed] of Object.entries(limits)) {
    if (other === id || !allowed.every((code) => codes.get(other)?.has(code))) fail(`${id} limits ${other} to what is not registered.`);
  }
  if (new Set(foundation.map(({ id }) => id)).size !== foundation.length) fail('A Foundation target is registered once.');
  for (const { id, fixed = {}, properties: own } of foundation) {
    if (new Set(own).size !== own.length) fail(`${id} has a property twice.`);
    for (const each of own) if (!ids.has(each) || each in fixed) fail(`${id} has a property that is unregistered or fixed: ${each}.`);
    for (const [each, code] of Object.entries(fixed)) if (!codes.get(each)?.has(code)) fail(`${id} is fixed to what is not registered: ${each} ${code}.`);
  }
  const partTypes = new Set(elements.flatMap(({ parts = [] }) => parts));
  const own = new Map(elements.map(({ type, sections }) => [type, new Set(sections.flatMap((section) => section.properties))]));
  for (const { type, children, parts = [], starts } of elements) {
    if (parts.length && children.length) fail(`${type} has parts and holds others.`);
    if (new Set(parts).size !== parts.length) fail(`${type} has a part twice.`);
    for (const part of parts) if (!types.has(part)) fail(`${type} has an unregistered part: ${part}.`);
    for (const child of children) if (partTypes.has(child)) fail(`${type} holds a part of another element: ${child}.`);
    for (const child of starts?.children ?? []) if (!children.includes(child.type)) fail(`${type} starts with what it may not hold: ${child.type}.`);
    for (const started of [{ type, settings: starts?.settings ?? {} }, ...starts?.children ?? []]) {
      for (const [scope, chosen] of Object.entries(started.settings)) for (const [id, code] of Object.entries(chosen)) {
        const property = properties.find((each) => each.id === id);
        const known = property?.control === 'size' ? property.units?.some((unit) => unit === parsePropertySize(code)?.unit) : codes.get(id)?.has(code);
        if (!own.get(started.type)?.has(id) || !known || (property?.devices === 'all') !== (scope === 'all')) fail(`${type} starts with what is not registered: ${id} ${code}.`);
      }
    }
  }
  for (const { type, children, sections } of elements) {
    const used = sections.flatMap((section) => section.properties);
    if (new Set(used).size !== used.length) fail(`${type} has a property twice.`);
    for (const id of used) if (!ids.has(id)) fail(`${type} has an unregistered property: ${id}.`);
    for (const { id, needs } of properties) if (needs && used.includes(id) && !used.includes(needs.id)) fail(`${type} has ${id} without ${needs.id}.`);
    for (const { id, hoverOf } of properties) if (hoverOf && used.includes(id) && !used.includes(hoverOf)) fail(`${type} has ${id} without ${hoverOf}.`);
    for (const child of children) if (!types.has(child)) fail(`${type} holds an unregistered element: ${child}.`);
  }
});

export type WexPropertyUnit = z.infer<typeof WexPropertyUnitSchema>;
export type WexPropertyChoice = z.infer<typeof WexPropertyChoiceSchema>;
export type WexPropertyRegistration = z.infer<typeof WexPropertyRegistrationSchema>;
export type WexElementTab = z.infer<typeof WexElementTabSchema>;
export type WexElementDefinition = z.infer<typeof WexElementDefinitionSchema>;
export type WexFoundationTarget = z.infer<typeof WexFoundationTargetSchema>;
export type WexElementRegistration = z.infer<typeof WexElementRegistrationSchema>;

/** A typed size as it is kept, `320px`, `50pct` or `45deg`, or null when it is no whole number from 1 to its unit's largest. */
export function parsePropertySize(code: string | null): { amount: number; unit: WexPropertyUnit } | null {
  const [, digits, unit] = /^([1-9]\d{0,3})(px|pct|deg)$/.exec(code ?? '') ?? [];
  const known = WexPropertyUnitSchema.safeParse(unit);
  if (!known.success || Number(digits) > WEX_PROPERTY_SIZE_MAX[known.data]) return null;
  return { amount: Number(digits), unit: known.data };
}

/**
 * What may be chosen for a property of an element while its others are what `chosen` says, null for nothing: the property's
 * choices, less those another property's choice rules out.
 */
export function allowedPropertyChoices(
  registration: WexElementRegistration, type: string, property: string, chosen: (id: string) => string | null,
): WexPropertyChoice[] {
  const own = new Set(registration.elements.find((element) => element.type === type)?.sections.flatMap((section) => section.properties));
  const limits = registration.properties.filter(({ id }) => own.has(id)).flatMap(({ id, base, choices }) => {
    const limit = choices.find(({ code }) => code === (chosen(id) ?? base))?.limits?.[property];
    return limit ? [limit] : [];
  });
  const registered = own.has(property) ? registration.properties.find(({ id }) => id === property)?.choices ?? [] : [];
  return registered.filter(({ code }) => limits.every((limit) => limit.includes(code)));
}
