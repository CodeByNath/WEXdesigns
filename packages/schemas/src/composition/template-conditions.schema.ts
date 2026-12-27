import { z } from 'zod';

import { WexTemplateIdSchema } from './template-configuration.schema.js';
import type { WexTemplateReceipt } from './template-configuration.schema.js';

/**
 * Where a template is shown (ADR 0053): which places of the website it is included in, and which it is excluded from. It is a record of its own
 * beside the template, so choosing places is no change to the template. WEX owns the record; the host has the places, stores it and applies it.
 */
export const WEX_TEMPLATE_CONDITIONS_SCHEMA = 'wex-template-conditions@1';

/** The most conditions one template has. */
export const WEX_TEMPLATE_CONDITIONS_MAX = 50;

/** A sort of place the host names, such as `page` or `front-page`. */
const PlaceTypeSchema = z.string().max(120).regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/);

/** One page or post: the host's own id for it, and its name when it was chosen, only to be shown. */
export const WexTemplatePlaceItemSchema = z.object({ id: z.string().min(1).max(120), name: z.string().min(1).max(300) }).strict();

const UseSchema = z.enum(['include', 'exclude']);

export const WexTemplateConditionSchema = z.union([
  z.object({ use: UseSchema, where: z.literal('site') }).strict(),
  /** Without `item` it is every one of its type. */
  z.object({ use: UseSchema, where: z.enum(['archive', 'singular']), type: PlaceTypeSchema, item: WexTemplatePlaceItemSchema.optional() }).strict(),
]);

/** The place alone: two conditions with the same one are about the same place. */
export const templateConditionPlace = (condition: WexTemplateCondition): string => (condition.where === 'site' ? 'site'
  : JSON.stringify([condition.where, condition.type, condition.item?.id ?? null]));

export const WexTemplateConditionsSchema = z.object({
  schema: z.literal(WEX_TEMPLATE_CONDITIONS_SCHEMA),
  template: WexTemplateIdSchema,
  conditions: z.array(WexTemplateConditionSchema).max(WEX_TEMPLATE_CONDITIONS_MAX)
    .refine((conditions) => new Set(conditions.map(templateConditionPlace)).size === conditions.length, 'A place is there twice.'),
}).strict();

const PlaceGroupsSchema = z.array(z.object({
  /** Null for those that stand under no heading. */
  title: z.string().min(1).max(120).nullable(),
  /** `items`: one of its pages or posts can be chosen too. */
  types: z.array(z.object({ code: PlaceTypeSchema, name: z.string().min(1).max(120), items: z.boolean() }).strict()).min(1).max(200),
}).strict()).max(100);

/** The places a website has. */
export const WexTemplatePlacesSchema = z.object({ archive: PlaceGroupsSchema, singular: PlaceGroupsSchema }).strict();

/** What is known of a stored template besides its record. */
export const WexTemplateOverviewSchema = z.array(z.object({
  id: WexTemplateIdSchema,
  published: z.boolean(),
  /** When it was last saved or published. */
  updated: z.string().datetime({ offset: true }).optional(),
  author: z.string().min(1).max(200).optional(),
}).strict());

export type WexTemplateCondition = z.infer<typeof WexTemplateConditionSchema>;
export type WexTemplateConditions = z.infer<typeof WexTemplateConditionsSchema>;
export type WexTemplatePlaceItem = z.infer<typeof WexTemplatePlaceItemSchema>;
export type WexTemplatePlaces = z.infer<typeof WexTemplatePlacesSchema>;
export type WexTemplateOverview = z.infer<typeof WexTemplateOverviewSchema>;

/** The optional `conditions` of a template adapter. Without it the Studio offers no Display Conditions. */
export interface WexTemplateConditionsAdapter {
  /** Every stored record. */
  list(): Promise<WexTemplateConditions[]>;
  /** Resolves only once it is stored. It is in effect at once for a published template. */
  save(record: WexTemplateConditions): Promise<WexTemplateReceipt>;
  places(): Promise<WexTemplatePlaces>;
  /** The pages or posts of one type with these words in their name, at most 20. */
  search?(type: string, words: string): Promise<WexTemplatePlaceItem[]>;
}
