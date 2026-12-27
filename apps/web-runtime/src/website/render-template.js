import { allowedPropertyChoices, parsePropertySize, unregisteredInTemplate, WEX_ADDED_COLOUR_PREFIX, WexFoundationProfileSchema, WexTemplateConfigurationSchema } from '@weerax/schemas';
import { inkFor } from '../admin-station-colour-math.js';
import { elementRegistration, registeredProperties } from '../admin-station-element-registration.js';
import { foundationValues } from '../admin-station-foundation-values.js';
import { systemIconMarkup } from '../admin-station-system-icons.js';
import { TEMPLATE_ADDED_COLOURS } from '../admin-station-template-colours.js';
import { WEBSITE_DEVICES, websiteAttribute } from './website-devices.js';

/**
 * A saved template as part of a web page (ADR 0048): plain HTML and CSS, made without a browser. It decides nothing about how an
 * element looks. It says what was chosen, as attributes, and `wex-website.generated.css`, made from the editor's own rules, draws
 * that. Its own CSS is only what no rule can hold: the sizes the user typed and which added colour an element has.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 * @typedef {import('../admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 */

/** @param {string} value */
const escaped = (value) => value.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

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

/** The page's own values for a choice that has no rule: a typed size, or an added colour. @param {string} property @param {string} value */
function handedOver(property, value) {
  const size = parsePropertySize(value);
  if (size) return `--wex-template-${property}: ${size.amount}${size.unit === 'pct' ? '%' : size.unit}`;
  const added = TEMPLATE_ADDED_COLOURS.find(([id]) => id === property);
  if (!added || !value.startsWith(WEX_ADDED_COLOUR_PREFIX)) return null;
  return `${added[1].replace('--wex-admin-template-', '--wex-template-')}: var(--wex-business-${value})`;
}

/** An empty Text or Image has only the editor's stand-in, which is never content. @param {TemplateElement} element */
const isEmpty = ({ type, content }) => (type === 'text' || type === 'image') && !content;

/**
 * The template's HTML and its own CSS. Throws for a template that is not valid, or has what is not registered.
 * @param {unknown} configuration @returns {{ html: string, css: string }}
 */
export function renderTemplate(configuration) {
  const template = WexTemplateConfigurationSchema.parse(configuration);
  const unknown = unregisteredInTemplate(template, elementRegistration);
  if (unknown.length) throw new Error(`The template has what is not registered: ${unknown.join('; ')}`);
  /** @type {Map<TemplateDevice, string[]>} */
  const rules = new Map(DEVICES.map((device) => [device, []]));

  /** @param {TemplateElement} element @param {boolean} linked whether an element around it has a link @returns {string} */
  const draw = (element, linked) => {
    if (isEmpty(element)) return '';
    const { id, type, content, link, settings, children } = element;
    // A page cannot have one link in another, so the outer one counts.
    const href = linked ? undefined : link;
    const tag = settings.all?.tag;
    const name = href !== undefined ? 'a' : !tag || tag === 'a' ? 'div' : tag;
    const attributes = [template.roots.includes(element) ? `data-wex-template="${template.id}"` : `data-wex-element data-wex-type="${type}"`, `data-wex-id="${id}"`];
    if (href !== undefined) attributes.push(`href="${escaped(href)}"`);
    if (content) attributes.push('text' in content ? 'data-wex-text' : 'data-wex-image');
    for (const device of DEVICES) {
      const own = [];
      for (const property of registeredProperties(type)) {
        if (property.devices === 'all') continue;
        const value = valueOn(element, property, device);
        if (value === null) continue;
        attributes.push(`${websiteAttribute(device, property.id)}="${value}"`);
        const handed = handedOver(property.id, value);
        if (handed) own.push(handed);
      }
      // Stated three times to count for more than the default each has in the rules.
      if (own.length) rules.get(device)?.push(`${`[data-wex-id="${id}"]`.repeat(3)} { ${own.join('; ')}; }`);
    }
    const inside = content && 'text' in content ? `<span data-wex-words>${escaped(content.text)}</span>`
      : content ? `<img data-wex-picture src="${escaped(content.image.src)}" alt="${escaped(content.image.alt)}">`
        : type === 'icon' ? `<span data-wex-icon>${systemIconMarkup(settings.all?.icon ?? 'star')}</span>`
          : children.map((child) => draw(child, linked || href !== undefined)).join('');
    return `<${name} ${attributes.join(' ')}>${inside}</${name}>`;
  };

  const html = `<div data-wex-part>${template.roots.map((root) => draw(root, false)).join('')}</div>`;
  return { html, css: perDevice((device) => rules.get(device) ?? []) };
}

/** @param {(device: TemplateDevice) => string[]} rulesFor */
const perDevice = (rulesFor) => WEBSITE_DEVICES.map(([device, when]) => {
  const rules = rulesFor(device);
  return rules.length ? `@media ${when} {\n${rules.join('\n')}\n}\n` : '';
}).join('');

/**
 * The business's Foundation for its website: the colours it changed and added, and its type, padding and gap settings by device,
 * given once for the whole site. Templates name them, so a changed one needs no template published again. Empty when it has none.
 * @param {unknown} profile a `wex-foundation-profile` record of either version, or null
 */
export function renderBusinessFoundation(profile) {
  if (profile === null) return '';
  const parsed = WexFoundationProfileSchema.parse(profile);
  const { colours, custom = [] } = parsed;
  const changed = Object.entries(colours).flatMap(([name, value]) => (value ? [{ code: name, token: `--wex-business-colour-${name}`, value }] : []));
  const added = custom.map(({ id, value }) => ({ code: `${WEX_ADDED_COLOUR_PREFIX}${id}`, token: `--wex-business-${WEX_ADDED_COLOUR_PREFIX}${id}`, value }));
  const all = [...changed, ...added];
  const own = all.length ? `:root {\n${all.map(({ token, value }) => `  ${token}: ${value};`).join('\n')}\n}\n` : '';
  return own + perDevice((device) => {
    const settings = foundationValues('settings' in parsed ? parsed.settings : undefined, device)
      .flatMap(([name, value]) => (value ? [`--wex-business-foundation-${name}: ${value}`] : []));
    return [
      ...(settings.length ? [`:root { ${settings.join('; ')}; }`] : []),
      // An Icon with no colour of its own stays readable on a colour of the business's own.
      ...all.map(({ code, value }) => `[data-wex-element][${websiteAttribute(device, 'background')}="${code}"] { --wex-template-ink: var(--wex-color-${inkFor(value)}); }`),
    ];
  });
}
