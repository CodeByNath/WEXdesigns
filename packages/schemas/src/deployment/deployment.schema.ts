import { z } from 'zod';

import { WexKitPackageSchema, WexKitSelectionSchema } from './kit.schema.js';
import { WEX_MEDIA_CONTRACT } from '../media/media.schema.js';
import { WEX_WEBSITE_SETTINGS, type WexWebsiteSettingId } from '../settings/website-settings.schema.js';

/**
 * What a website gets when WEX is put on it, and the order that allows it (ADR 0066). The package is made here; the host that it is put on does the work
 * and keeps its own records. The PHP beside it checks the same again, as it cannot use this file.
 */
export const WEX_DEPLOYMENT_SCHEMA = 'wex-deployment@1';
export const WEX_DEPLOYMENT_ORDER_SCHEMA = 'wex-deployment-order@1';
export const WEX_SHELL_CONTRACT = 'wex-shell@1';

/** What a new website starts with (Owner, 1 January 2027). Never applied to one that exists: that one keeps what it has. */
export const WEX_NEW_WEBSITE_SETTINGS = { 'admin-bar': false, 'page-title': false, 'exit-link': true } as const satisfies Record<WexWebsiteSettingId, boolean>;

/** What a host has to do itself before WEX can be put on it. */
export const WEX_DEPLOYMENT_HOST_CONTRACTS = [
  'wex-studio-host@1', 'wex-website@1', 'wex-website-part@1', 'wex-website-foundation@1', WEX_SHELL_CONTRACT, 'wex-studio-connections@1', 'wex-website-settings@1',
] as const;

const DigestSchema = z.string().regex(/^sha384-[A-Za-z0-9+/]{64}$/);
const VersionSchema = z.string().regex(/^(?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d{0,3})){2}$/);
const ContractSchema = z.string().max(120).regex(/^[a-z]+(?:-[a-z]+)*@[1-9]\d*$/);
/** Each part begins with a letter or a digit, so none is `.` or `..`, or hidden. */
const PathSchema = z.string().max(200).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/);

export const WexDeploymentSchema = z.object({
  schema: z.literal(WEX_DEPLOYMENT_SCHEMA),
  version: VersionSchema,
  /** The WEX commit it was made from. */
  sourceSha: z.string().regex(/^[0-9a-f]{40}$/),
  /** Made to try it out. It is refused anywhere but on a local or development website. */
  trial: z.boolean(),
  /** The Studio release it connects, by address and digest; its files are not in the package. */
  studio: z.object({
    contract: z.literal('wex-studio-host@1'),
    releaseId: z.string().regex(/^wex-studio-v1-[0-9a-f]{40}$/),
    manifestUrl: z.url({ protocol: /^https$/ }),
    manifestDigest: DigestSchema,
  }).strict(),
  shell: z.object({
    contract: z.literal(WEX_SHELL_CONTRACT),
    version: VersionSchema,
    /** Its folder on the website has the version in its name, so no version is ever written over another. */
    folder: z.string().regex(/^wex-shell-\d+-\d+-\d+$/),
  }).strict().refine(({ version, folder }) => folder === `wex-shell-${version.replaceAll('.', '-')}`, 'The folder does not name the version.'),
  /** The media library (ADR 0067). A package without one leaves the library of the website as it is. */
  media: z.object({
    contract: z.literal(WEX_MEDIA_CONTRACT),
    version: VersionSchema,
    folder: z.string().regex(/^wex-media-\d+-\d+-\d+$/),
  }).strict().refine(({ version, folder }) => folder === `wex-media-${version.replaceAll('.', '-')}`, 'The folder does not name the version.').optional(),
  /** What was chosen for the business. Packages before 1.2.0 do not say it, and the installer since then refuses one that does not. */
  selection: WexKitSelectionSchema.optional(),
  /** That kit. Its Studio release offers the same one. */
  kit: WexKitPackageSchema.optional(),
  /** For a new website only: what it starts with. */
  starts: z.object({
    foundation: z.object({ record: PathSchema, website: PathSchema }).strict(),
    settings: z.object(Object.fromEntries(WEX_WEBSITE_SETTINGS.map((id) => [id, z.boolean()])) as Record<WexWebsiteSettingId, z.ZodBoolean>).strict(),
  }).strict(),
  needs: z.object({ php: VersionSchema, wordpress: VersionSchema, contracts: z.array(ContractSchema).min(1) }).strict(),
  /** The digest of each file of the package but this one. */
  files: z.record(PathSchema, DigestSchema),
}).strict()
  .refine(({ kit, media }) => !kit?.files.length || media, 'The files of a kit need the media library.')
  .refine(({ kit, selection }) => (selection?.kit?.id === kit?.id) && (selection?.kit?.version === kit?.version), 'The kit is not the one that was chosen.')
  .refine(({ kit, files }) => Object.keys(files).filter((path) => path.startsWith('kit/')).length === (kit ? kit.parts.length + 1 + kit.files.length : 0), 'There are files of a kit that it does not name.')
  .refine(({ kit, files }) => !kit || [...kit.parts, kit.foundation, ...kit.files].every(({ path }) => path in files), 'A part or file of the kit is not in the package.');

/** Written by who may put WEX on that one website, and good for no other. `describe` on the website gives its `target`. */
export const WexDeploymentOrderSchema = z.object({
  schema: z.literal(WEX_DEPLOYMENT_ORDER_SCHEMA),
  /** `new`: an empty website. `connect`: one that exists. `update`: one that has WEX. `rollback`: back to what it had before the last of these.
   * `confirm`: a person looked at one that could not be verified. `recover`: a theme that works, for a website that does not. */
  action: z.enum(['new', 'connect', 'update', 'rollback', 'confirm', 'recover']),
  target: z.object({
    installation: z.string().regex(/^[0-9a-f]{32}$/),
    address: z.url({ protocol: /^https?$/ }),
    environment: z.enum(['local', 'development', 'staging', 'production']),
  }).strict(),
  /** The digest of the package's manifest: for `rollback`, of the package that is taken back. */
  package: DigestSchema,
  /** Only for `connect`: the theme that the shell may take the place of. Null puts the shell beside it and leaves the website as it looks. */
  replaces: z.string().min(1).max(200).nullable(),
  /** Only for a live website: who watches while it is unverified, and until when, at most two hours from the run. Without one it is taken back at once. */
  window: z.object({ supervisor: z.string().max(200).regex(/\S/), until: z.iso.datetime({ precision: 0 }) }).strict().nullable(),
}).strict()
  .refine(({ action, replaces }) => replaces === null || action === 'connect', 'Only connecting names a theme to replace.')
  .refine(({ action, target, window }) => window === null || (target.environment === 'production' && ['new', 'connect', 'update'].includes(action)), 'A window is for putting WEX on a live website.');

export type WexDeployment = z.infer<typeof WexDeploymentSchema>;
export type WexDeploymentOrder = z.infer<typeof WexDeploymentOrderSchema>;
