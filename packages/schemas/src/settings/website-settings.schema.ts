import { z } from 'zod';

/**
 * What a website lets its administrators switch on and off in the Studio about the platform it runs on (ADR 0065). They are settings of the
 * website, not of a person. WEX has the settings there are and what each means; the host keeps the values, says who may change them, and does
 * what they say. WEX knows no platform: the host names its own.
 */
export const WEX_WEBSITE_SETTINGS = ['admin-bar', 'page-title', 'exit-link'] as const;

export const WexWebsiteSettingSchema = z.object({
  /** One of `WEX_WEBSITE_SETTINGS`. Another is allowed, for a later Studio, and is not shown. */
  id: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  /** What is stored and in effect now: true is on. Null where this website cannot do it. */
  value: z.boolean().nullable(),
  /** Why it cannot, in the host's words. */
  reason: z.string().trim().min(1).max(500).nullable(),
}).strict()
  .refine(({ value, reason }) => value === null || reason === null, 'Only one that is not available has a reason.');

export const WexWebsiteSettingsSchema = z.object({
  /** The platform's name as people know it. */
  platform: z.string().trim().min(1).max(60),
  /** Whether the person signed in may change them. The host checks it again with each change. */
  mayChange: z.boolean(),
  /** Names exactly this state. A change is sent with it, and the host refuses one made on an older state. */
  revision: z.string().min(1).max(500),
  /** One that is left out is not available either. */
  settings: z.array(WexWebsiteSettingSchema).max(100)
    .refine((all) => new Set(all.map(({ id }) => id)).size === all.length, 'A setting is there twice.'),
}).strict();

export type WexWebsiteSettingId = (typeof WEX_WEBSITE_SETTINGS)[number];
export type WexWebsiteSetting = z.infer<typeof WexWebsiteSettingSchema>;
export type WexWebsiteSettings = z.infer<typeof WexWebsiteSettingsSchema>;

/** The optional `websiteSettingsAdapter` of the Studio host options. Without it the Studio has no website settings. */
export interface WexWebsiteSettingsAdapter {
  /** What is true now, for anyone who may open the Studio. Reading changes nothing. */
  load(): Promise<WexWebsiteSettings>;
  /** Resolves with what is true once it is stored, and rejects otherwise, with words for the person. */
  save(id: WexWebsiteSettingId, value: boolean, revision: string): Promise<WexWebsiteSettings>;
}
