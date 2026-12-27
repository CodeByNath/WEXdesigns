import { allowedPropertyChoices, parsePropertySize, unregisteredInTemplate, WEX_ADDED_COLOUR_PREFIX, WexFoundationProfileSchema, WexTemplateConfigurationSchema } from '@weerax/schemas';
import { inkFor } from '../admin-station-colour-math.js';
import { elementRegistration, registeredProperties } from '../admin-station-element-registration.js';
import { foundationValues } from '../admin-station-foundation-values.js';
import { systemIconNode } from '../admin-station-system-icons.js';
import { TEMPLATE_ADDED_COLOURS } from '../admin-station-template-colours.js';
import { WEBSITE_DEVICES, websiteAttribute } from './website-devices.js';
import { writeWebsiteFoundation, writeWebsitePart } from './write-website.js';

/**
 * A saved template as part of a web page (ADR 0048), as data that is then written as HTML and CSS (ADR 0051), made without a browser.
 * It decides nothing about how an element looks. It says what was chosen, as attributes, and `wex-website.generated.css`, made from
 * the editor's own rules, draws that. Its own values are only what no rule can hold: typed sizes, and which added colour an element has.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 * @typedef {import('../admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 * @typedef {import('@weerax/schemas').WexWebsiteNode} Node
 * @typedef {Pick<import('@weerax/schemas').WexWebsitePart, 'root' | 'values'>} Part
 * @typedef {Pick<import('@weerax/schemas').WexWebsiteFoundation, 'values' | 'inks'>} Foundation
 */

/** The widest device first; each follows the one before it. */
const DEVICES = WEBSITE_DEVICES.map(([device]) => device);

/** What a property comes to on a device, as the editor shows it: its own, or a wider device's, unless its type rules it out.
 * @param {TemplateElement} element @param {import('@weerax/schemas').WexPropertyRegistration} property @param {TemplateDevice} device */
function valueOn({ type, settings }, property, device) {
  /** @param {string} id */
  const followed = (id) => DEVICES.slice(0, DEVICES.indexOf(device) + 1).reverse().map((each) => settings[each]?.[id]).find(Boolean) ?? null;
  if (property.devices === 'separate') return settings[device]?.[property.id] ?? null;
  const value = followed(property.id);
  const ruledOut = property.choices.some(({ code }) => code === value)
    && !allowedPropertyChoices(elementRegistration, type, property.id, followed).some(({ code }) => code === value);
  return ruledOut ? null : value;
}

/** The page's own value for a choice that has no rule: a typed size, or an added colour. @param {string} property @param {string} value
 * @returns {[name: string, value: string] | null} */
function handedOver(property, value) {
  const size = parsePropertySize(value);
  if (size) return [`--wex-template-${property}`, `${size.amount}${size.unit === 'pct' ? '%' : size.unit}`];
  const added = TEMPLATE_ADDED_COLOURS.find(([id]) => id === property);
  if (!added || !value.startsWith(WEX_ADDED_COLOUR_PREFIX)) return null;
  return [added[1].replace('--wex-admin-template-', '--wex-template-'), `var(--wex-business-${value})`];
}

/** An empty Text or Image has only the editor's stand-in, which is never content. @param {TemplateElement} element */
const isEmpty = ({ type, content }) => (type === 'text' || type === 'image') && !content;

/** What a Menu's place in the bar is; the rest of its settings are how its entries stand, in a row or behind the button. */
const MENU_PLACE = new Set(['align-self', 'flex-size', 'order', 'visibility']);

/** Whether it is a Menu or holds one: it cannot be a link then, as a link has no button in it. @param {TemplateElement} element @returns {boolean} */
const hasMenu = ({ type, children }) => type === 'menu' || children.some(hasMenu);

/** @param {string} tag @param {Record<string, string | true>} attributes @param {Node[]} [children] @returns {Exclude<Node, string>} */
const node = (tag, attributes, children = []) => ({ tag, attributes, children });

/**
 * The template as a page part. Throws for a template that is not valid, or has what is not registered.
 * @param {unknown} configuration @returns {Part}
 */
export function drawTemplate(configuration) {
  const template = WexTemplateConfigurationSchema.parse(configuration);
  const unknown = unregisteredInTemplate(template, elementRegistration);
  if (unknown.length) throw new Error(`The template has what is not registered: ${unknown.join('; ')}`);
  /** @type {Map<TemplateDevice, Part['values']>} */
  const values = new Map(DEVICES.map((device) => [device, []]));

  /** What opens something, twice: the button of a panel, and `details` for a browser that cannot place one (ADR 0055).
   * @param {string} panel @param {Record<string, string | true>} attributes @param {Node[]} inside @param {Record<string, string>} [named] */
  const opener = (panel, attributes, inside, named = {}) => [
    node('button', { type: 'button', popovertarget: panel, ...named, ...attributes }, inside),
    node('details', { 'data-wex-opener': true }, [node('summary', { ...named, ...attributes }, inside)]),
  ];

  /** @param {TemplateElement} element @param {boolean} linked whether an element around it has a link, or opens a panel
   * @param {boolean} [phrase] whether it is in a button, which holds no boxes @returns {Node[]} */
  const draw = (element, linked, phrase = false) => {
    if (isEmpty(element)) return [];
    const { id, type, content, link, settings, children } = element;
    // A page cannot have one link in another, so the outer one counts.
    const href = linked || hasMenu(element) ? undefined : link;
    const tag = settings.all?.tag;
    const name = href !== undefined ? 'a' : phrase ? 'span' : !tag || tag === 'a' ? 'div' : tag;
    /** @type {Record<string, string | true>} */
    const attributes = template.roots.includes(element) ? { 'data-wex-template': template.id } : { 'data-wex-element': true, 'data-wex-type': type };
    attributes['data-wex-id'] = id;
    if (href !== undefined) attributes.href = href;
    if (content) attributes['text' in content ? 'data-wex-text' : 'data-wex-image'] = true;
    for (const device of DEVICES) {
      /** @type {Record<string, string>} */
      const set = {};
      for (const property of registeredProperties(type)) {
        if (property.devices === 'all') continue;
        const value = valueOn(element, property, device);
        if (value === null) continue;
        attributes[websiteAttribute(device, property.id)] = value;
        const handed = handedOver(property.id, value);
        if (handed) set[handed[0]] = handed[1];
      }
      if (Object.keys(set).length) values.get(device)?.push({ device, element: id, set });
    }
    const inside = content && 'text' in content ? [node('span', { 'data-wex-words': true }, [content.text])]
      : content ? [node('img', { 'data-wex-picture': true, src: content.image.src, alt: content.image.alt })]
        : type === 'icon' ? [node('span', { 'data-wex-icon': true }, [systemIconNode(settings.all?.icon ?? 'star')])]
          : children.flatMap((child) => draw(child, linked || href !== undefined || type === 'dropdown-entry', type === 'dropdown-entry'));
    if (type === 'dropdown') {
      // Its entry opens its panel.
      const panel = `wex-${children[1]?.id}`;
      const [entry, held] = /** @type {Array<Exclude<Node, string>>} */ (inside);
      if (!entry || !held) return [];
      return [node(name, attributes, [...opener(panel, entry.attributes, entry.children), node('div', { popover: true, id: panel, ...held.attributes }, held.children)])];
    }
    if (type === 'menu') {
      const all = Object.entries(attributes);
      const placed = (/** @type {string} */ attribute) => DEVICES.some((device) => [...MENU_PLACE].some((property) => attribute === websiteAttribute(device, property)));
      const shownAs = (/** @type {string} */ attribute) => DEVICES.some((device) => attribute === websiteAttribute(device, 'menu-as'));
      const button = (/** @type {string} */ attribute) => DEVICES.some((device) => attribute === websiteAttribute(device, 'icon-color'));
      const icon = node('span', { 'data-wex-element': true, 'data-wex-type': 'icon', 'data-wex-id': id, ...Object.fromEntries(all.filter(([each]) => button(each))) },
        [node('span', { 'data-wex-icon': true }, [systemIconNode('bars-3')])]);
      const panel = `wex-${id}`;
      return [node('nav', { 'data-wex-element': true, 'data-wex-menu': true, 'data-wex-id': id, ...Object.fromEntries(all.filter(([each]) => placed(each) || shownAs(each))) }, [
        ...opener(panel, { 'data-wex-menu-button': true }, [icon], { 'aria-label': 'Menu' }),
        node('div', { popover: true, id: panel, ...Object.fromEntries(all.filter(([each]) => !placed(each) && !button(each))) }, inside),
      ])];
    }
    return [node(name, attributes, inside)];
  };

  return { root: node('div', { 'data-wex-part': true }, template.roots.flatMap((root) => draw(root, false))), values: [...values.values()].flat() };
}

/** The template's HTML and its own CSS. @param {unknown} configuration @returns {{ html: string, css: string }} */
export const renderTemplate = (configuration) => writeWebsitePart(drawTemplate(configuration));

/**
 * The business's Foundation for its website: the colours it changed and added, and its type, padding and gap settings by device,
 * given once for the whole site. Templates name them, so a changed one needs no template published again. Empty when it has none.
 * @param {unknown} profile a `wex-foundation-profile` record of either version, or null @returns {Foundation}
 */
export function drawBusinessFoundation(profile) {
  if (profile === null) return { values: [], inks: [] };
  const parsed = WexFoundationProfileSchema.parse(profile);
  const { colours, custom = [] } = parsed;
  const changed = Object.entries(colours).flatMap(([name, value]) => (value ? [{ code: name, token: `--wex-business-colour-${name}`, value }] : []));
  const added = custom.map(({ id, value }) => ({ code: `${WEX_ADDED_COLOUR_PREFIX}${id}`, token: `--wex-business-${WEX_ADDED_COLOUR_PREFIX}${id}`, value }));
  const all = [...changed, ...added];
  /** @type {Foundation['values']} */
  const values = [
    { device: 'all', set: Object.fromEntries(all.map(({ token, value }) => [token, value])) },
    ...DEVICES.map((device) => ({ device, set: Object.fromEntries(foundationValues('settings' in parsed ? parsed.settings : undefined, device)
      .flatMap(([name, value]) => (value ? [[`--wex-business-foundation-${name}`, value]] : []))) })),
  ];
  // An Icon with no colour of its own stays readable on a colour of the business's own.
  return { values: values.filter(({ set }) => Object.keys(set).length), inks: all.map(({ code, value }) => ({ background: code, ink: inkFor(value) })) };
}

/** The same as CSS. @param {unknown} profile */
export const renderBusinessFoundation = (profile) => writeWebsiteFoundation(drawBusinessFoundation(profile));
