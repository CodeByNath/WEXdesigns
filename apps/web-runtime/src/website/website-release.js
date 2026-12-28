import { WEX_WEBSITE_FOUNDATION_SCHEMA, WEX_WEBSITE_PART_SCHEMA, WexWebsiteReleaseSchema } from '@weerax/schemas';
import { WEBSITE_DEVICES } from './website-devices.js';

/** `website.json`: what a Studio release has for websites (ADR 0051). @param {string[]} styles in the order they go into the page
 * @param {string[]} [scripts] */
export const websiteRelease = (styles, scripts = []) => WexWebsiteReleaseSchema.parse({
  contract: 'wex-website@1',
  parts: [WEX_WEBSITE_PART_SCHEMA],
  foundations: [WEX_WEBSITE_FOUNDATION_SCHEMA],
  styles,
  scripts,
  devices: Object.fromEntries(WEBSITE_DEVICES),
});
