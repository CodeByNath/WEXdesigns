import { WEX_WEBSITE_PART_SCHEMA, WexWebsitePartListSchema } from '@weerax/schemas';
import { businessLogo } from './business-logo.js';
import { needsApproval } from './admin-station-studio-connections-state.js';
import { hasFullMenu, scrolls } from './website/render-template.js';
import { templateForWebsite } from './website/website-version.js';

/**
 * The website versions a host has of its published templates (ADR 0051). A host that has `website` is sent one with every Publish;
 * any other is asked for nothing and published to as before.
 * @typedef {import('@weerax/schemas').WexTemplateAdapter} TemplateAdapter
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 */

/** The contract of each part, by template, as the host last said or confirmed. @type {WeakMap<TemplateAdapter, Promise<Map<string, string>>>} */
const known = new WeakMap();

/** Read once for all templates; one that could not be read is asked for again. @param {TemplateAdapter} adapter */
function partsOf(adapter) {
  const held = known.get(adapter);
  if (held) return held;
  const asked = Promise.resolve().then(() => adapter.website?.()).then((list) => new Map(WexWebsitePartListSchema.parse(list).map(({ id, contract }) => [id, contract])));
  known.set(adapter, asked);
  asked.catch(() => known.delete(adapter));
  return asked;
}

const takesParts = (/** @type {TemplateAdapter} */ adapter) => typeof adapter.website === 'function';

/** Whether a published template has to be published again to be on the website as this Studio makes it. Not known is no.
 * @param {TemplateAdapter} adapter @param {string} id */
export async function lacksPart(adapter, id) {
  if (!takesParts(adapter)) return false;
  try {
    return (await partsOf(adapter)).get(id) !== WEX_WEBSITE_PART_SCHEMA;
  } catch {
    return false;
  }
}

/** Why a template with a menu is not published where the host cannot write one out yet (ADR 0055). */
export const WEBSITE_LACKS_MENUS = 'website-lacks-menus';

/** @param {Pick<import('@weerax/schemas').WexTemplateElement, 'type' | 'children'>} element @returns {boolean} */
const hasMenu = ({ type, children }) => type === 'menu' || type === 'dropdown' || children.some(hasMenu);

/** The same for a Header that moves while the page is scrolled: the host has to load the website's script (ADR 0057). */
export const WEBSITE_LACKS_SCROLL = 'website-lacks-scroll';

/** And for a full screen menu, whose tabs are that script's (ADR 0058). */
export const WEBSITE_LACKS_FULL_MENU = 'website-lacks-full-menu';

/** What Publish says when this website cannot show a template yet. @type {Readonly<Record<string, string>>} */
export const WEBSITE_LACKS = Object.freeze({
  [WEBSITE_LACKS_MENUS]: 'Saved, but not published. This website cannot show menus yet. It has to be updated first.',
  [WEBSITE_LACKS_SCROLL]: 'Saved, but not published. This website cannot show a Header that stays on screen yet. It has to be updated first.',
  [WEBSITE_LACKS_FULL_MENU]: 'Saved, but not published. This website cannot show a full screen menu yet. It has to be updated first.',
});

/** The same, where an administrator's approval is all that is missing (ADR 0064). */
const NEEDS_APPROVAL = Object.freeze({
  [WEBSITE_LACKS_SCROLL]: 'Saved, but not published. A Header that stays on screen first needs an administrator\'s approval, under Tools, Connections.',
  [WEBSITE_LACKS_FULL_MENU]: 'Saved, but not published. A full screen menu first needs an administrator\'s approval, under Tools, Connections.',
});
/** @param {string} error @param {Element | null} shell @returns {string | undefined} nothing for any other error */
export const websiteLacks = (error, shell) => (needsApproval(shell, 'scroll') ? Reflect.get(NEEDS_APPROVAL, error) : undefined) ?? WEBSITE_LACKS[error];

/** Publishes the template, with its website version where the host takes one. @param {TemplateAdapter} adapter @param {Template} template */
export async function publishTemplate(adapter, template) {
  if (!takesParts(adapter)) return adapter.publish(template);
  if (template.roots.some(hasMenu) && !adapter.websiteDraws?.includes('menus')) throw new Error(WEBSITE_LACKS_MENUS);
  if (template.roots.some((root) => scrolls(root).length) && !adapter.websiteDraws?.includes('scroll')) throw new Error(WEBSITE_LACKS_SCROLL);
  if (template.roots.some(hasFullMenu) && !adapter.websiteDraws?.includes('scroll')) throw new Error(WEBSITE_LACKS_FULL_MENU);
  return adapter.publish(template, await templateForWebsite(template, businessLogo()));
}
