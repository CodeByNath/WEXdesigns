import { breakPoints } from '../admin-station-break-points.js';

/** @typedef {import('../admin-station-template-responsive.js').TemplateDevice} TemplateDevice */

/** @param {string} name */
const widest = (name) => breakPoints.find(([, device]) => device === name)?.[2] ?? '';

/** When a website is on each device: the Foundation's Break Points, which the template editor shows the same devices at. One is
 * always on, never two. @type {ReadonlyArray<readonly [TemplateDevice, string]>} */
export const WEBSITE_DEVICES = Object.freeze([
  ['desktop', `(width > ${widest('Tablet')})`],
  ['tablet', `(${widest('Mobile')} < width <= ${widest('Tablet')})`],
  ['mobile', `(width <= ${widest('Mobile')})`],
]);

/** Where an element's choice for a device is kept in the page. @param {TemplateDevice} device @param {string} property */
export const websiteAttribute = (device, property) => `data-wex-${device}-${property}`;
