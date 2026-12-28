/** @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template */

/**
 * The templates WEX sends with a Studio release (ADR 0052), as they were published in the WEX Studio. Empty here: a build puts in those of
 * the kit (`studio-workspace/kit-plugin.mjs`), checked. They are drafts to a business: shown where it has saved nothing under
 * that identity, and stored only when it saves or publishes one.
 * @type {readonly Template[]}
 */
export const KIT_TEMPLATES = [];

/** The digests of every version of them WEX has published, by template. @type {Readonly<Record<string, readonly string[]>>} */
export const KIT_VERSIONS = {};

/** Where WEX suggests to show them, by template (ADR 0053). @type {Readonly<Record<string, readonly import('@weerax/schemas').WexTemplateCondition[]>>} */
export const KIT_CONDITIONS = {};

/**
 * What the kit's Foundation has: the base and system colours it changed, the colours it added, and its type, padding and gap settings (ADR 0054).
 * @typedef {{ colours?: import('@weerax/schemas').WexFoundationProfile['colours'], custom?: readonly import('@weerax/schemas').WexFoundationCustomSwatch[],
 *   settings?: import('@weerax/schemas').WexFoundationSettings }} KitFoundation
 */
/** @type {KitFoundation} */
export const KIT_FOUNDATION = {};

/**
 * Every version of each that WEX has published. A changed colour or a setting that is here and not in the kit is back at the WEX value there.
 * @typedef {{ colours?: Readonly<Record<string, readonly string[]>>, custom?: Readonly<Record<string, readonly import('@weerax/schemas').WexFoundationCustomSwatch[]>>,
 *   settings?: Readonly<Record<string, ReadonlyArray<import('@weerax/schemas').WexFoundationSettings[string]>>> }} KitFoundationVersions
 */
/** @type {KitFoundationVersions} */
export const KIT_FOUNDATION_VERSIONS = {};
