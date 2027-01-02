import { z } from 'zod';

/**
 * The media library of one business (ADR 0067), as the Studio has it from the host. An asset is known by its id for good: its name and its folder are
 * only for people. What a template or a record stores is the asset's public address, which has the id in it and stays the same through every
 * renaming and moving, so that a website needs no library to show it.
 */
export const WEX_MEDIA_CONTRACT = 'wex-media@1';

/** Where a template made in the WEX Studio says that a file of WEX's own library is. There is no such website: a business gets the file with its kit, and the address of its own. */
export const WEX_KIT_MEDIA_ADDRESS = 'https://media.wex.invalid';

export const WexMediaIdSchema = z.string().regex(/^md-[a-z2-7]{16}$/);
export const WexMediaFolderIdSchema = z.string().regex(/^mf-[a-z2-7]{16}$/);
export const WexMediaUploadIdSchema = z.string().regex(/^mu-[a-z2-7]{16}$/);
export const WexMediaSpaceSchema = z.string().regex(/^ms-[a-z2-7]{16}$/);
export const WexMediaKindSchema = z.enum(['image', 'video', 'document']);
/** See it; add, change and bin; delete for good. */
export const WexMediaRightSchema = z.enum(['look', 'change', 'delete']);
export const WEX_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'application/pdf'] as const;
export const WEX_MEDIA_LIMITS = { name: 200, alt: 500, note: 2000 } as const;
/** The endings that a file to add may have. The server looks at what is in it. */
export const WEX_MEDIA_ENDINGS = {
  image: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'], video: ['.mp4', '.m4v', '.webm'], document: ['.pdf'],
} as const satisfies Record<z.infer<typeof WexMediaKindSchema>, readonly string[]>;

const WebAddressSchema = z.url({ protocol: /^https?$/ }).max(2048);
const WhenSchema = z.iso.datetime({ precision: 0 });

export const WexMediaAssetSchema = z.object({
  id: WexMediaIdSchema,
  /** Of which business. The same id in another space is another asset. */
  space: WexMediaSpaceSchema,
  name: z.string().min(1).max(WEX_MEDIA_LIMITS.name),
  kind: WexMediaKindSchema,
  type: z.enum(WEX_MEDIA_TYPES),
  size: z.number().int().positive(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  folder: WexMediaFolderIdSchema.nullable(),
  alt: z.string().max(WEX_MEDIA_LIMITS.alt),
  note: z.string().max(WEX_MEDIA_LIMITS.note),
  public: z.boolean(),
  /** A change is sent with it, and refused when someone else made one since. */
  revision: z.number().int().positive(),
  added: WhenSchema,
  changed: WhenSchema,
  /** The host's id of who added it. */
  by: z.string().min(1).max(200),
  /** Since when it is in the Bin. */
  binned: WhenSchema.nullable(),
  /** What a record stores: the address that it has, or will have, for anyone. Nobody gets anything there until it is public. */
  reference: WebAddressSchema,
  /** Where anyone gets it, while it is public. */
  address: WebAddressSchema.nullable(),
  /** Where the very person who asked gets it for a short while, signed in. Never to be stored. */
  preview: WebAddressSchema,
}).refine(({ public: isPublic, address }) => isPublic === (address !== null), 'Only a public asset has an address.');

export const WexMediaFolderSchema = z.object({ id: WexMediaFolderIdSchema, name: z.string().min(1).max(WEX_MEDIA_LIMITS.name), parent: WexMediaFolderIdSchema.nullable() });

export const WexMediaLibrarySchema = z.object({
  contract: z.literal(WEX_MEDIA_CONTRACT),
  may: z.array(WexMediaRightSchema),
  /** Whether the host stores its records the way the library needs (`wex-media-records@1`). Without it no record can have a file of it. */
  stores: z.boolean(),
  /** The most bytes of each kind. */
  most: z.object({ image: z.number().int().positive(), video: z.number().int().positive(), document: z.number().int().positive() }),
  folders: z.array(WexMediaFolderSchema),
  /** The files that came with a kit: what a record stores of each here, by the address that the kit's templates have. */
  kit: z.record(WebAddressSchema, WebAddressSchema).default({}),
});
export const WexMediaPageSchema = z.object({ assets: z.array(WexMediaAssetSchema), total: z.number().int().nonnegative() });
export const WexMediaUploadSchema = z.object({ id: WexMediaUploadIdSchema, size: z.number().int().positive(), received: z.number().int().nonnegative(), part: z.number().int().positive() });

export type WexMediaAsset = z.infer<typeof WexMediaAssetSchema>;
export type WexMediaFolder = z.infer<typeof WexMediaFolderSchema>;
export type WexMediaKind = z.infer<typeof WexMediaKindSchema>;
export type WexMediaRight = z.infer<typeof WexMediaRightSchema>;
export type WexMediaLibrary = z.infer<typeof WexMediaLibrarySchema>;
export type WexMediaPage = z.infer<typeof WexMediaPageSchema>;

/** What to show: `folder` is an id, `top` for what is in none, or nothing for all. */
export interface WexMediaFilter {
  folder?: string;
  kind?: WexMediaKind;
  words?: string;
  sort?: 'new' | 'old' | 'name' | 'size';
  bin?: boolean;
  from?: number;
}

/** What of a browser's File is used. */
export interface WexMediaFile {
  readonly name: string;
  readonly size: number;
  slice(from: number, to: number): unknown;
}

/**
 * The optional `mediaAdapter` of the Studio host options. Without it the Studio has no Media. A host with the WEX media library gives its address
 * instead, and the Studio makes this from it; another place for files, such as a cloud, is another one of these.
 *
 * Each function resolves once it is done, and rejects otherwise, with words for the person.
 */
export interface WexMediaAdapter {
  open(): Promise<WexMediaLibrary>;
  find(filter: WexMediaFilter): Promise<WexMediaPage>;
  get(id: string): Promise<WexMediaAsset>;
  /** `file` is the browser's. Goes on by itself after a connection that was lost for a moment. `signal`, an AbortSignal, stops it, and nothing of it stays. */
  upload(file: WexMediaFile, to: { folder: string | null; signal?: { readonly aborted: boolean }; progress?: (received: number) => void }): Promise<WexMediaAsset>;
  change(id: string, revision: number, words: { name?: string; alt?: string; note?: string; folder?: string | null }): Promise<WexMediaAsset>;
  bin(id: string): Promise<WexMediaAsset>;
  restore(id: string): Promise<WexMediaAsset>;
  /** For good: only from the Bin, and only when nothing uses it. */
  remove(id: string): Promise<void>;
  /** Someone's own decision: anyone can see it from then on. Choosing it does not do this; the host does, when it publishes a record with it. */
  publish(id: string): Promise<WexMediaAsset>;
  unpublish(id: string): Promise<WexMediaAsset>;
  addFolder(name: string, parent: string | null): Promise<WexMediaFolder>;
  changeFolder(id: string, words: { name?: string; parent?: string | null }): Promise<WexMediaFolder>;
  removeFolder(id: string): Promise<void>;
}

/** The asset and the business that a stored address is of, or null for any other address. This is how a kit finds which media a template needs. */
export function wexMediaIn(address: string): { space: string; id: string } | null {
  const found = /\/wex-media\/(ms-[a-z2-7]{16})\/(md-[a-z2-7]{16})\.[a-z0-9]{2,4}$/.exec(address);
  return found?.[1] && found[2] ? { space: found[1], id: found[2] } : null;
}
