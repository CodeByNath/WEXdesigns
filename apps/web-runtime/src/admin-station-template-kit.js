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

/** The colours the kit adds to the Foundation, and every version of each WEX has published, by its id (ADR 0054). They change no root colour.
 * @type {readonly import('@weerax/schemas').WexFoundationCustomSwatch[]} */
export const KIT_COLOURS = [];
/** @type {Readonly<Record<string, readonly import('@weerax/schemas').WexFoundationCustomSwatch[]>>} */
export const KIT_COLOUR_VERSIONS = {};
