import { z } from 'zod';

import { WEX_KIT_MEDIA_ADDRESS, WEX_MEDIA_LIMITS, WEX_MEDIA_TYPES, wexMediaIn } from '../media/media.schema.js';

/**
 * A kit on its way from the WEX Studio to a business (ADR 0052). Its identities never change: the kit by its id, a part by its template id, a file by its id
 * in the WEX Studio's library, and a version of each by the digest of its contents. What is the same has the same digest, so nothing is counted.
 */
export const WEX_KIT_CONTRACT = 'wex-kit@1';

const KitIdSchema = z.string().max(60).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const KitDigestSchema = z.string().regex(/^sha256-[0-9a-f]{64}$/);
/** A file as the templates name it. */
const KitAddressSchema = z.string().max(200).refine((address) => address.startsWith(`${WEX_KIT_MEDIA_ADDRESS}/`) && wexMediaIn(address) !== null, 'Not a file of the WEX Studio.');
const PartSchema = z.object({
  id: z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  kind: z.string().min(1).max(120),
  digest: KitDigestSchema,
  /** Every file it cannot be shown without, so that it can also be taken by itself. */
  media: z.array(KitAddressSchema),
});
const once = (parts: ReadonlyArray<{ id: string }>) => new Set(parts.map(({ id }) => id)).size === parts.length;

/** `kit.json` of a Studio release: the published kit that is in it, whole. `version` is the digest of its parts and Foundation together. */
export const WexKitReleaseSchema = z.object({
  contract: z.literal(WEX_KIT_CONTRACT),
  id: KitIdSchema,
  version: KitDigestSchema,
  parts: z.array(PartSchema.extend({ template: z.record(z.string(), z.unknown()) }).strict()).refine(once, 'A part is there twice.'),
  foundation: z.object({ digest: KitDigestSchema, contents: z.record(z.string(), z.unknown()) }).strict(),
}).strict();

/** Which kit was chosen for the business that a package is for, or that none was. `installation` is set where it is for that one website only. */
export const WexKitSelectionSchema = z.object({
  kit: z.object({ id: KitIdSchema, version: KitDigestSchema }).strict().nullable(),
  installation: z.string().regex(/^[0-9a-f]{32}$/).nullable(),
}).strict().refine(({ kit, installation }) => kit || installation === null, 'Without a kit it is for no website in particular.');

/** The same kit in a package, its contents as files. */
export const WexKitPackageSchema = z.object({
  contract: z.literal(WEX_KIT_CONTRACT),
  id: KitIdSchema,
  version: KitDigestSchema,
  parts: z.array(PartSchema.extend({ path: z.string().regex(/^kit\/parts\/[a-z0-9-]+\.json$/) }).strict()).min(1).refine(once, 'A part is there twice.'),
  foundation: z.object({ digest: KitDigestSchema, path: z.literal('kit/foundation.json') }).strict(),
  /** What the parts show from the WEX Studio's own library, each with the word that WEX may give it away. They are only ever in a package, never published. */
  files: z.array(z.object({
    address: KitAddressSchema,
    path: z.string().regex(/^kit\/files\/md-[a-z2-7]{16}$/),
    type: z.enum(WEX_MEDIA_TYPES),
    size: z.number().int().positive(),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    name: z.string().min(1).max(WEX_MEDIA_LIMITS.name),
    alt: z.string().max(WEX_MEDIA_LIMITS.alt),
    /** What allows a business to have and show it, in words. */
    terms: z.string().max(1000).regex(/\S/),
  }).strict()),
}).strict().refine(({ parts, files }) => {
  const needed = new Set(parts.flatMap(({ media }) => media));
  return needed.size === files.length && files.every(({ address }) => needed.has(address));
}, 'The files are not those that the parts need.');

export type WexKitRelease = z.infer<typeof WexKitReleaseSchema>;
export type WexKitPackage = z.infer<typeof WexKitPackageSchema>;
