import { z } from 'zod';

/**
 * WEX Foundation profile v1. A business's own design rules, recorded as changes
 * on top of the WEX root colour tokens for that business's website. It never
 * edits the root tokens or the Studio: a colour that is absent stays the WEX
 * value. The host supplies the storage adapter; WEX owns this record.
 */
export const WEX_FOUNDATION_PROFILE_SCHEMA = 'wex-foundation-profile@1';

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
export const WexFoundationProfileSchema = z.object({
  schema: z.literal(WEX_FOUNDATION_PROFILE_SCHEMA),
  colours: z.partialRecord(WexFoundationColourNameSchema, WexFoundationColourValueSchema),
  custom: z.array(WexFoundationCustomSwatchSchema)
    .refine((swatches) => new Set(swatches.map(({ id }) => id)).size === swatches.length, 'Swatch ids must be unique.')
    .optional(),
}).strict();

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
  publish(profile: WexFoundationProfile): Promise<WexFoundationProfileReceipt>;
}
