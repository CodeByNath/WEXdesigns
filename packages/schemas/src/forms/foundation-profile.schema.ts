import { z } from 'zod';

import { parsePropertySize, WEX_ADDED_COLOUR_PREFIX, type WexElementRegistration } from '../registration/element-registration.schema.js';
import type { WexWebsiteFoundation } from '../website/website-version.schema.js';

/**
 * WEX Foundation profile. A business's own design rules, recorded as changes
 * on top of the WEX root colour tokens for that business's website. It never
 * edits the root tokens or the Studio: a colour that is absent stays the WEX
 * value. The host supplies the storage adapter; WEX owns this record. The first version holds colours only.
 */
export const WEX_FOUNDATION_PROFILE_SCHEMA = 'wex-foundation-profile@1';

/** The second version (ADR 0050) adds `settings`. A newly registered property or target needs no further version. */
export const WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA = 'wex-foundation-profile@2';

/** The root colours a profile may change; each maps to `--wex-color-<name>`. */
export const WexFoundationColourNameSchema = z.enum([
  'accent', 'accent-dark', 'accent-light',
  'black', 'dark', 'dark-grey',
  'white', 'light', 'light-grey',
  'yellow', 'yellow-dark', 'yellow-light',
  'green', 'green-dark', 'green-light',
  'red', 'red-dark', 'red-light',
]);

/** A six-digit lowercase hex colour, such as `#0f62fe`. */
export const WexFoundationColourValueSchema = z.string().regex(/^#[0-9a-f]{6}$/);

/** Which module a business's own swatch belongs to: Base colours or System colours. */
export const WexFoundationSwatchGroupSchema = z.enum(['base', 'system']);

/** A swatch the business added, with its own name and colour. It maps to no root token. */
export const WexFoundationCustomSwatchSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  group: WexFoundationSwatchGroupSchema,
  name: z.string().trim().min(1),
  value: WexFoundationColourValueSchema,
}).strict();

/** Only the changed colours and the added swatches are recorded; `custom` is absent when there are none. */
const colourFields = {
  colours: z.partialRecord(WexFoundationColourNameSchema, WexFoundationColourValueSchema),
  custom: z.array(WexFoundationCustomSwatchSchema)
    .refine((swatches) => new Set(swatches.map(({ id }) => id)).size === swatches.length, 'Swatch ids must be unique.')
    .optional(),
};

/** The most entries one level of `settings` has. */
export const WEX_FOUNDATION_SETTINGS_MAX = 64;

/** A key of `settings`. It begins with a letter, so no host reads an object with such keys as a list. */
const KeySchema = z.string().max(120).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);

/** A registered choice, a typed size, or `added-` and the id of a colour the business added. */
const ChosenSchema = z.string().max(120).regex(/^[a-z0-9][a-z0-9-]*$/);

/** What a setting was chosen for: one device, or `all` when it cannot differ by device. */
export const WexFoundationSettingScopeSchema = z.enum(['all', 'desktop', 'tablet', 'mobile']);

const withEntries = (held: object) => Object.keys(held).length > 0 && Object.keys(held).length <= WEX_FOUNDATION_SETTINGS_MAX;

/**
 * The chosen codes by target, scope and property, only where the business changed one. No level is ever empty: what is back at
 * the WEX value is left out. This checks the shape alone; `unregisteredInFoundation` says what the registration does not have.
 */
export const WexFoundationSettingsSchema = z.record(KeySchema,
  z.partialRecord(WexFoundationSettingScopeSchema,
    z.record(KeySchema, ChosenSchema).refine(withEntries, 'A scope has 1 to 64 properties.'),
  ).refine(withEntries, 'A target has a scope.'),
).refine(withEntries, 'Settings have 1 to 64 targets.');

/** Either version. A record is written as the first while it has no settings and was not read as the second. */
export const WexFoundationProfileSchema = z.discriminatedUnion('schema', [
  z.object({ schema: z.literal(WEX_FOUNDATION_PROFILE_SCHEMA), ...colourFields }).strict(),
  z.object({ schema: z.literal(WEX_FOUNDATION_PROFILE_SETTINGS_SCHEMA), ...colourFields, settings: WexFoundationSettingsSchema.optional() }).strict(),
]);

/**
 * What in a profile's settings the registration does not have: a target, a property the target does not have, a choice, one its
 * fixed choices rule out, or one for the wrong scope. These draw nothing and are never dropped: a newer Studio may have written them.
 */
export function unregisteredInFoundation(profile: WexFoundationProfile, registration: WexElementRegistration): string[] {
  const settings = 'settings' in profile ? profile.settings ?? {} : {};
  return Object.entries(settings).flatMap(([id, scopes]) => {
    const target = registration.foundation?.find((each) => each.id === id);
    if (!target) return [`target ${id}`];
    const limits = Object.entries(target.fixed ?? {}).flatMap(([name, code]) => {
      const limit = registration.properties.find((each) => each.id === name)?.choices.find((each) => each.code === code)?.limits;
      return limit ? [limit] : [];
    });
    return Object.entries(scopes).flatMap(([scope, choices]) => Object.entries(choices ?? {}).flatMap(([name, code]) => {
      const property = target.properties.includes(name) ? registration.properties.find((each) => each.id === name) : undefined;
      const known = property && (property.choices.some((choice) => choice.code === code)
        || (property.addedColours && code.startsWith(WEX_ADDED_COLOUR_PREFIX))
        || property.units?.some((unit) => unit === parsePropertySize(code)?.unit));
      const allowed = known && (property.devices === 'all') === (scope === 'all') && limits.every((limit) => limit[name]?.includes(code) ?? true);
      return allowed ? [] : [`${id}: ${scope} ${name} ${code}`];
    }));
  });
}

/** WEX treats a profile as saved only after receiving a valid receipt. */
export const WexFoundationProfileReceiptSchema = z.object({
  persisted: z.literal(true),
  revision: z.number().int().nonnegative(),
}).strict();

/** What `load` returns: the business's saved and published profiles, each null when none exists yet. */
export const WexFoundationProfileLoadResultSchema = z.object({
  profile: WexFoundationProfileSchema.nullable(),
  published: WexFoundationProfileSchema.nullable(),
}).strict();

export type WexFoundationColourName = z.infer<typeof WexFoundationColourNameSchema>;
export type WexFoundationSwatchGroup = z.infer<typeof WexFoundationSwatchGroupSchema>;
export type WexFoundationCustomSwatch = z.infer<typeof WexFoundationCustomSwatchSchema>;
export type WexFoundationSettings = z.infer<typeof WexFoundationSettingsSchema>;
export type WexFoundationProfile = z.infer<typeof WexFoundationProfileSchema>;
export type WexFoundationProfileReceipt = z.infer<typeof WexFoundationProfileReceiptSchema>;
export type WexFoundationProfileLoadResult = z.infer<typeof WexFoundationProfileLoadResultSchema>;

/**
 * The host-supplied storage adapter, already scoped by the host to one business.
 * `save` and `publish` resolve with a receipt only once persistence succeeded,
 * and reject otherwise.
 */
export interface WexFoundationProfileAdapter {
  load(): Promise<WexFoundationProfileLoadResult>;
  save(profile: WexFoundationProfile): Promise<WexFoundationProfileReceipt>;
  /** With `website()`, `website` comes along: the profile's exact JSON text and its website version, stored with it or not at all (ADR 0051). */
  publish(profile: WexFoundationProfile, website?: { record: string; foundation: WexWebsiteFoundation }): Promise<WexFoundationProfileReceipt>;
  /** The contract of the published profile's website version, null for none. A host without it is sent none. */
  website?(): Promise<{ contract: string } | null>;
}
