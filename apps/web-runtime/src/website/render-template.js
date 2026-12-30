import { allowedPropertyChoices, parsePropertySize, unregisteredInTemplate, WEX_ADDED_COLOUR_PREFIX, WexFoundationProfileSchema, WexTemplateConfigurationSchema } from '@weerax/schemas';
import { inkFor } from '../admin-station-colour-math.js';
import { withBusinessLogo } from '../business-logo.js';
import { elementRegistration, registeredProperties } from '../admin-station-element-registration.js';
import { foundationValues } from '../admin-station-foundation-values.js';
import { systemIconNode } from '../admin-station-system-icons.js';
import { TEMPLATE_ADDED_COLOURS } from '../admin-station-template-colours.js';
import { WEBSITE_DEVICES, websiteAttribute } from './website-devices.js';
import { drawCards, drawFullMenu, drawMore, drawSplitButton } from './render-menus.js';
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

/** Whether a choice for every device is made, and does something. @param {TemplateElement} element @param {{ id: string, code: string }} choice @returns {boolean} */
function isOn(element, { id, code }) {
  const needs = registeredProperties(element.type).find((property) => property.id === id)?.needs;
  return element.settings.all?.[id] === code && (!needs || isOn(element, needs));
}

/** What a Main wrapper does while the page is scrolled. @param {TemplateElement} root */
export const scrolls = (root) => ['scroll-stay', 'scroll-shrink', 'scroll-bottom', 'scroll-hide'].filter((id) => isOn(root, { id, code: 'on' }));

/** @param {TemplateElement} menu @param {TemplateDevice} device @returns {string} */
function shown(menu, device) {
  const property = registeredProperties('menu').find(({ id }) => id === 'menu-as');
  return (property && valueOn(menu, property, device)) ?? 'row';
}

/** An empty Text or Image has only the editor's stand-in, which is never content. @param {TemplateElement} element */
const isEmpty = ({ type, content }) => (type === 'text' || type === 'image') && !content;

/** Where the entries of a Menu shown as Both stand; a mark of theirs only there. */
const ENTRY_PLACE = 'menu-place';

/** How an element is drawn where its Menu is drawn twice: under which identity, and with which device's choices on each device.
 * `pictures`: with the pictures that only its entries' cards have (ADR 0059).
 * @typedef {{ id: (id: string) => string, from: (device: TemplateDevice) => TemplateDevice, pictures?: boolean, row?: boolean }} View `row`: the one whose entries are beside one another */
/** @type {View} */
const AS_IT_IS = { id: (id) => id, from: (device) => device };

/** @param {TemplateElement} element @returns {string[]} */
const idsIn = ({ id, children }) => [id, ...children.flatMap(idsIn)];

/** Another identity for each element, for its second copy: the same every time, and none that the template has. @param {TemplateElement[]} roots */
function secondIdentities(roots) {
  const letters = 'abcdefghijklmnopqrstuvwxyz234567';
  const ids = new Set(roots.flatMap(idsIn));
  const turned = (/** @type {number} */ by) => (/** @type {string} */ id) => `el-${[...id.slice(3)].map((letter) => letters[(letters.indexOf(letter) + by) % letters.length]).join('')}`;
  for (let by = 1; by < letters.length; by += 1) if (![...ids].some((id) => ids.has(turned(by)(id)))) return turned(by);
  throw new Error('No second identity is free.');
}

/** What a Menu's place in the bar is; the rest of its settings are how its entries stand, in a row or behind the button. */
const MENU_PLACE = new Set(['align-self', 'flex-size', 'order', 'visibility']);

/** Whether it is or holds a Menu or a Dropdown: it cannot be a link then, as a link has no button in it. @param {TemplateElement} element @returns {boolean} */
const hasMenu = ({ type, children }) => type === 'menu' || type === 'dropdown' || children.some(hasMenu);

/** @param {TemplateElement} element */
const isFull = (element) => element.type === 'menu' && isOn(element, { id: 'menu-more', code: 'on' });
/** Whether a Menu of it has a full screen one (ADR 0058). @param {TemplateElement} element @returns {boolean} */
export const hasFullMenu = (element) => isFull(element) || element.children.some(hasFullMenu);

/** Whether only the icon at the end of its entry opens a Dropdown, and the rest is a link. @param {TemplateElement} element */
const isSplitButton = ({ type, settings, children }) => type === 'dropdown' && settings.all?.['dropdown-opens'] === 'arrow'
  && (children[0]?.children.length ?? 0) > 1 && children[0]?.children.at(-1)?.type === 'icon';
/** Whether a Dropdown opens only in the full screen menu. @param {TemplateElement} element */
const opensInMore = ({ type, settings }) => type === 'dropdown' && settings.all?.['dropdown-opens'] === 'more';
/** Whether its pages are cards right below the Header, where it is in a row (ADR 0063). @param {TemplateElement} element */
const opensBelow = ({ type, settings }) => type === 'dropdown' && settings.all?.['dropdown-opens'] === 'below';
/** Its entry without the icon at its end. @param {TemplateElement[]} parts */
const withoutArrow = (parts) => parts.slice(0, 1).map((entry) => ({ ...entry, children: entry.children.filter(({ type }, at, all) => type !== 'icon' || at === 0 || at < all.length - 1) }));
/** Whether a Dropdown of it is such a split button. @param {TemplateElement} element @returns {boolean} */
export const hasSplitButton = (element) => isSplitButton(element) || element.children.some(hasSplitButton);

/** An Icon's icon; one that turns like a cube has what it turns to behind it (ADR 0061). @param {TemplateElement} element */
const drawIcon = (element) => {
  const icon = systemIconNode(element.settings.all?.icon ?? 'star');
  return isOn(element, { id: 'icon-hover', code: 'cube-check' })
    ? node('span', { 'data-wex-icon': true, 'data-wex-cube': true }, [icon, systemIconNode('calendar-check')])
    : node('span', { 'data-wex-icon': true }, [icon]);
};

/** Whether an element fills with a bubble while it is pointed at (ADR 0061). @param {TemplateElement} element */
const hasBubble = (element) => element.type === 'div' && isOn(element, { id: 'hover-bubble', code: 'on' });
/** Whether a Menu's row draws a line under the entry that is pointed at. @param {TemplateElement} element */
const underlines = (element) => element.type === 'menu' && isOn(element, { id: 'menu-row-hover', code: 'underline' });
/** Whether something in it turns or fills when it is pointed at. @param {TemplateElement} element @returns {boolean} */
export const hasHover = (element) => hasBubble(element) || underlines(element) || isOn(element, { id: 'icon-hover', code: 'cube-check' })
  || Boolean(element.content && 'text' in element.content && element.content.hover) || element.children.some(hasHover);

/** A Text's words; with others to turn to, both are there, as two sides of a cube (ADR 0061). @param {{ text: string, hover?: string | undefined }} content */
const drawWords = ({ text, hover }) => (hover
  ? node('span', { 'data-wex-words': true, 'data-wex-words-cube': true }, [node('span', { 'data-wex-words-side': true }, [text]), node('span', { 'data-wex-words-side': true }, [hover])])
  : node('span', { 'data-wex-words': true }, [text]));

/** @param {TemplateElement} element */
const isImage = ({ type }) => type === 'image';
/** @param {TemplateElement[]} elements @returns {TemplateElement[]} */
const picturesIn = (elements) => elements.flatMap((element) => (isImage(element) ? [element] : picturesIn(element.children)));

/** @param {string} tag @param {Record<string, string | true>} attributes @param {Node[]} [children] @returns {Exclude<Node, string>} */
export const node = (tag, attributes, children = []) => ({ tag, attributes, children });

/**
 * The template as a page part. Throws for a template that is not valid, or has what is not registered.
 * @param {unknown} configuration @param {{ standIns?: boolean, logo?: import('../business-logo.js').Picture | null }} [options] `standIns`: an empty Text or Image is there too, marked, for Preview;
 *   a website has none. `logo`: the business's, for the Images that show it (ADR 0060). @returns {Part}
 */
export function drawTemplate(configuration, { standIns = false, logo = null } = {}) {
  const stored = WexTemplateConfigurationSchema.parse(configuration);
  const unknown = unregisteredInTemplate(stored, elementRegistration);
  if (unknown.length) throw new Error(`The template has what is not registered: ${unknown.join('; ')}`);
  const template = { ...stored, roots: stored.roots.map((root) => withBusinessLogo(root, logo)) };
  /** @type {Map<TemplateDevice, Part['values']>} */
  const values = new Map(DEVICES.map((device) => [device, []]));
  /** Made only where it is needed. @type {((id: string) => string) | null} */
  let second = null;

  /** What opens something, twice: the button of a panel, and `details` for a browser that cannot place one (ADR 0055).
   * @param {string} panel @param {Record<string, string | true>} attributes @param {Node[]} inside @param {Record<string, string>} [named] */
  const opener = (panel, attributes, inside, named = {}) => [
    node('button', { type: 'button', popovertarget: panel, ...named, ...attributes }, inside),
    node('details', { 'data-wex-opener': true }, [node('summary', { ...named, ...attributes }, inside)]),
  ];

  const shrinks = new Set(template.roots.filter((root) => scrolls(root).includes('scroll-shrink')).flatMap(idsIn));
  /** The entries of a Menu that is drawn twice, each with that Menu. @type {Map<TemplateElement, TemplateElement>} */
  const isEntry = new Map();
  /** The pictures in the entries of a Menu that has them behind its button: they are nowhere else in it (ADR 0059). @type {Set<TemplateElement>} */
  const cardPictures = new Set();
  /** The picture of each entry that is itself a page in the full screen menu (ADR 0062). @type {Map<TemplateElement, TemplateElement>} */
  const pagePictures = new Map();
  /** The entry and the panel of each Dropdown behind a menu button, for the full screen menu. @type {Map<TemplateElement, [Exclude<Node, string>, Exclude<Node, string>]>} */
  const dropdowns = new Map();
  /** @param {TemplateElement} menu */
  const isSplit = (menu) => shrinks.has(menu.id) || isFull(menu) || DEVICES.some((device) => shown(menu, device) === 'both');

  /** @param {TemplateElement} element @param {boolean} linked whether an element around it has a link, or opens a panel
   * @param {boolean} [phrase] whether it is in a button, which holds no boxes @param {View} [view] @returns {Node[]} */
  const draw = (element, linked, phrase = false, view = AS_IT_IS) => {
    if ((isEmpty(element) && !standIns) || (cardPictures.has(element) && !view.pictures)) return [];
    if (element.type === 'menu' && view === AS_IT_IS && isSplit(element)) return drawTwice(element);
    const { type, content, link, settings, children } = element;
    const id = view.id(element.id);
    const menuOf = isEntry.get(element);
    // In a row it is only a link then: its panel is in More, which there must be.
    const plain = Boolean(view.row && menuOf && isFull(menuOf) && opensInMore(element));
    const below = Boolean(view.row && opensBelow(element));
    // A page cannot have one link in another, so the outer one counts.
    const href = linked || (type !== 'dropdown' && hasMenu(element)) || (type === 'dropdown' && !isSplitButton(element) && !plain && !below) ? undefined : link;
    const tag = settings.all?.tag;
    const name = href !== undefined && type !== 'dropdown' ? 'a' : phrase ? 'span' : !tag || tag === 'a' ? 'div' : tag;
    /** @type {Record<string, string | true>} */
    const attributes = template.roots.includes(element) ? { 'data-wex-template': template.id } : { 'data-wex-element': true, 'data-wex-type': type };
    attributes['data-wex-id'] = id;
    if (href !== undefined && type !== 'dropdown') attributes.href = href;
    if (template.roots.includes(element)) for (const name of scrolls(element)) attributes[`data-wex-${name}`] = true;
    if (view === AS_IT_IS && settings.all?.['small-show'] === 'off' && shrinks.has(element.id) && !template.roots.includes(element)) attributes['data-wex-small-hide'] = true;
    if (content) attributes['text' in content ? 'data-wex-text' : 'data-wex-image'] = true;
    for (const device of DEVICES) {
      /** @type {Record<string, string>} */
      const set = {};
      for (const property of registeredProperties(type)) {
        if (property.devices === 'all' || (property.needs && !((type !== 'div' || template.roots.includes(element)) && isOn(element, property.needs)))) continue;
        if (property.id === ENTRY_PLACE && !(view !== AS_IT_IS && isEntry.has(element))) continue;
        // Where it stands and whether it is there are as on the device itself.
        const chosen = valueOn(element, property, property.devices === 'separate' || property.id === ENTRY_PLACE || (type === 'menu' && property.id === 'icon-color') ? device : view.from(device));
        // With no full screen menu it is behind the button, so that it is not lost.
        const menu = isEntry.get(element);
        const value = property.id === ENTRY_PLACE && chosen === 'more' && menu && !isFull(menu) ? 'button' : chosen;
        if (value === null) continue;
        attributes[websiteAttribute(device, property.id)] = value;
        const handed = handedOver(property.id, value);
        if (handed) set[handed[0]] = handed[1];
      }
      const given = values.get(device);
      // What is drawn again under the same identity has the same values.
      if (Object.keys(set).length && !given?.some((each) => each.element === id)) given?.push({ device, element: id, set });
    }
    const inside = content && 'text' in content ? [drawWords(content)]
      : content ? [node('img', { 'data-wex-picture': true, src: content.image.src, alt: content.image.alt })]
        : isEmpty(element) ? [node('span', { [type === 'text' ? 'data-wex-words' : 'data-wex-picture']: true, 'data-wex-stand-in': true })]
        : type === 'icon' ? [drawIcon(element)]
          : (plain ? withoutArrow(children) : below ? [...withoutArrow(children), ...children.slice(1)] : children).flatMap((child) => draw(child, linked || (href !== undefined && type !== 'dropdown') || type === 'dropdown-entry', type === 'dropdown-entry', view));
    if (type === 'dropdown') {
      // Its entry opens its panel.
      const panel = `wex-${view.id(children[1]?.id ?? '')}`;
      const [entry, held] = /** @type {Array<Exclude<Node, string>>} */ (inside);
      if (entry && plain) {
        return [node(href === undefined ? 'div' : 'a', { ...attributes, ...(href === undefined ? {} : { href }) }, [node('span', entry.attributes, entry.children)])];
      }
      if (!entry || !held) return [];
      if (below) {
        return [node('div', { ...attributes, 'data-wex-below': true }, [
          ...(href === undefined ? opener(panel, entry.attributes, entry.children) : [node('a', { ...entry.attributes, href }, entry.children)]),
          node('div', { popover: true, id: panel, ...held.attributes, 'data-wex-below-panel': true, 'data-wex-full-pages': 'side' }, held.children),
        ])];
      }
      dropdowns.set(element, [entry, held]);
      if (isSplitButton(element)) {
        return [node(name, { ...attributes, 'data-wex-split': true }, [drawSplitButton(entry, href, (marks, icon, label) => opener(panel, marks, icon, { 'aria-label': label })), node('div', { popover: true, id: panel, ...held.attributes }, held.children)])];
      }
      return [node(name, attributes, [...opener(panel, entry.attributes, entry.children), node('div', { popover: true, id: panel, ...held.attributes }, held.children)])];
    }
    if (type === 'menu' && view === AS_IT_IS) {
      const all = Object.entries(attributes);
      const placed = (/** @type {string} */ attribute) => DEVICES.some((device) => [...MENU_PLACE].some((property) => attribute === websiteAttribute(device, property)));
      const shownAs = (/** @type {string} */ attribute) => DEVICES.some((device) => attribute === websiteAttribute(device, 'menu-as'));
      const button = (/** @type {string} */ attribute) => DEVICES.some((device) => attribute === websiteAttribute(device, 'icon-color'));
      const icon = menuIcon(element, Object.fromEntries(all.filter(([each]) => button(each))));
      const panel = `wex-${id}`;
      return [node('nav', { 'data-wex-element': true, 'data-wex-menu': true, 'data-wex-id': id, ...Object.fromEntries(all.filter(([each]) => placed(each) || shownAs(each))) }, [
        ...opener(panel, buttonMarks(element), [icon], { 'aria-label': 'Menu' }),
        node('div', { popover: true, id: panel, ...Object.fromEntries(all.filter(([each]) => !placed(each) && !button(each))), ...(underlines(element) ? { 'data-wex-row-underline': true } : {}) }, inside),
      ])];
    }
    if (hasBubble(element) && !template.roots.includes(element)) return [node(name, { ...attributes, 'data-wex-bubble': true }, [node('span', { 'data-wex-bubble-fill': true }), ...inside])];
    return [node(name, attributes, inside)];
  };

  /** @param {TemplateElement} menu */
  const iconOf = ({ settings }) => (settings.all?.['menu-icon'] === 'plus' ? 'plus' : 'bars-3');
  /** The plus turns into a cross while its panel is open. @param {TemplateElement} menu @returns {Record<string, true>} */
  const buttonMarks = (menu) => ({ 'data-wex-menu-button': true, ...(iconOf(menu) === 'plus' || menu.settings.all?.['menu-icon'] === 'bars-2-plus' ? { 'data-wex-menu-plus': true } : {}),
    ...(isFull(menu) && isOn(menu, { id: 'menu-opens', code: 'full' }) ? { 'data-wex-menu-direct': true } : {}) });
  /** @param {TemplateElement} menu @param {Record<string, string | true>} colours */
  const menuIcon = (menu, colours) => {
    const drawn = menuFaces(menu, colours);
    if (!isOn(menu, { id: 'menu-label', code: 'on' })) return drawn;
    // The word is in the icon's colour, in the type a Menu's entries begin with.
    const word = node('span', { 'data-wex-element': true, 'data-wex-type': 'text', ...Object.fromEntries(DEVICES.map((device) => [websiteAttribute(device, 'type'), 'navigation-small'])) }, [node('span', { 'data-wex-words': true }, ['Menu'])]);
    return node('span', { 'data-wex-menu-labelled': true }, [
      node('span', { 'data-wex-element': true, 'data-wex-type': 'icon', 'data-wex-id': menu.id, ...colours, 'data-wex-menu-word': true }, [node('span', { 'data-wex-icon': true }, [word])]), drawn]);
  };
  /** @param {TemplateElement} menu @param {Record<string, string | true>} colours */
  const menuFaces = (menu, colours) => {
    /** @param {string} name @param {Record<string, string>} [marks] */
    const icon = (name, marks = {}) => node('span', { 'data-wex-element': true, 'data-wex-type': 'icon', 'data-wex-id': menu.id, ...colours, ...marks },
      [node('span', { 'data-wex-icon': true }, [systemIconNode(name)])]);
    if (menu.settings.all?.['menu-icon'] !== 'bars-2-plus') return icon(iconOf(menu));
    return node('span', { 'data-wex-menu-faces': true }, [icon('bars-2', { 'data-wex-menu-face': 'lines' }), icon('x', { 'data-wex-menu-face': 'close' }), icon('plus', { 'data-wex-menu-face': 'plus' })]);
  };

  /** What is chosen for a Menu on each device, as marks. @param {TemplateElement} menu @param {(property: string) => boolean} held */
  const marksOf = (menu, held) => Object.fromEntries(DEVICES.flatMap((device) => registeredProperties('menu').filter(({ id }) => held(id)).flatMap((property) => {
    const value = valueOn(menu, property, device);
    return value === null ? [] : [[websiteAttribute(device, property.id), value]];
  })));

  /** An entry as its picture over its words: one link, the Dropdown's or its own. @param {TemplateElement} entry @param {View} view */
  const drawCard = (entry, view) => {
    const { type, link, children } = entry;
    const held = type === 'dropdown' ? (children[0]?.children ?? []).filter((each, at, all) => each.type !== 'icon' || at < all.length - 1)
      : type === 'div' ? children.filter((each, _at, all) => !hasMenu(each) && !(pagePictures.get(entry) === each && all.filter(isImage).length > 1)) : [entry];
    const inside = [...held.filter(isImage), ...held.filter((each) => !isImage(each))].flatMap((each) => draw(each, type === 'dropdown' || link !== undefined, false, { ...view, pictures: true }));
    return node(link === undefined ? 'div' : 'a', { 'data-wex-element': true, 'data-wex-card': true, ...(link === undefined ? {} : { href: link }),
      ...Object.fromEntries(DEVICES.flatMap((device) => registeredProperties(type).filter(({ id }) => id === ENTRY_PLACE || id === 'visibility').flatMap((property) => {
        const value = valueOn(entry, property, device);
        return value === null ? [] : [[websiteAttribute(device, property.id), value]];
      }))) }, inside);
  };

  /**
   * A Menu that has a row and a button at once, on a device or once its Header has shrunk (ADR 0057): drawn twice, as a Menu in a row and as one
   * behind its button, each with all entries. The website CSS shows of each what is there. The row looks as on the nearest wider device where the Menu
   * is only a row, and the panel as on the nearest narrower one where it is not, so that each has a look the business chose for it.
   * @param {TemplateElement} menu @returns {Node[]}
   */
  const drawTwice = (menu) => {
    const asPictures = isOn(menu, { id: 'menu-behind', code: 'pictures' });
    for (const child of menu.children) {
      isEntry.set(child, menu);
      if (asPictures) for (const picture of picturesIn(child.type === 'dropdown' ? child.children.slice(0, 1) : child.children)) cardPictures.add(picture);
    }
    /** @param {string} id */
    const pagesOf = (id) => { const chosen = menu.settings.all?.[id]; return isFull(menu) && chosen !== 'list' ? chosen : undefined; };
    const [intro, other] = [pagesOf('menu-intro-pages'), pagesOf('menu-other-pages')];
    const before = menu.children.findIndex(({ type }) => type === 'dropdown');
    for (const child of menu.children.filter((_child, at) => (at < before ? intro : other))) {
      if (child.type !== 'div') continue;
      const pictures = child.children.filter(isImage);
      const picture = pictures.at(-1);
      if (!picture) continue;
      pagePictures.set(child, picture);
      // With two, the last is for there alone, and the one before it for behind the button.
      if (pictures.length > 1) cardPictures.add(picture);
    }
    const shownAs = (/** @type {TemplateDevice} */ device) => shown(menu, device);
    /** @param {TemplateDevice} device */
    const wider = (device) => DEVICES.slice(0, DEVICES.indexOf(device) + 1).reverse().find((each) => shownAs(each) === 'row');
    /** @param {TemplateDevice} device */
    const narrower = (device) => DEVICES.slice(DEVICES.indexOf(device) + 1).find((each) => shownAs(each) !== 'row');
    second ??= secondIdentities(template.roots);
    /** @type {View} */
    const row = { id: second, from: (device) => wider(device) ?? device, row: true };
    /** @type {View} */
    const behind = { id: (id) => id, from: (device) => (shownAs(device) !== 'row' && (shownAs(device) === 'button' || wider(device)) ? device : narrower(device) ?? device) };
    const place = marksOf(menu, (id) => MENU_PLACE.has(id));
    /** One of the two without its place, its button and how it is shown, which are said beside it. @param {View} view @param {Record<string, string | true>} as */
    const list = (view, as) => draw(menu, false, false, view).flatMap((drawn) => (typeof drawn === 'string' ? [] : [{ ...drawn, attributes: { ...Object.fromEntries(
      Object.entries(drawn.attributes).filter(([name]) => !DEVICES.some((device) => ['menu-as', 'icon-color', 'full-color', ...MENU_PLACE].some((each) => name === websiteAttribute(device, each))))), ...as } }]));
    const button = Object.fromEntries(DEVICES.map((device) => [websiteAttribute(device, 'menu-as'), 'button']));
    const [panel] = list(behind, button);
    if (!panel) return [];
    const id = `wex-${menu.id}`;
    /** @type {Node[]} */
    let full = [];
    if (isFull(menu)) {
      // Made of what is behind the button, so that nothing in it is chosen, or looks, otherwise there.
      const look = (/** @type {string} */ property) => Object.fromEntries(DEVICES.flatMap((device) => {
        const registered = registeredProperties('menu').find((each) => each.id === property);
        const value = registered && valueOn(menu, registered, behind.from(device));
        return value ? [[websiteAttribute(device, property), value]] : [];
      }));
      const entries = menu.children.flatMap((child) => {
        const parts = dropdowns.get(child);
        const found = panel.children.find((each) => typeof each !== 'string' && each.attributes['data-wex-id'] === child.id);
        const picture = pagePictures.get(child);
        const linked = child.link !== undefined;
        const drawn = found && typeof found !== 'string' && picture ? { ...found, children: [
          ...draw(picture, linked, false, { ...behind, pictures: true }), ...child.children.filter((each) => !isImage(each)).flatMap((each) => draw(each, linked, false, behind)),
        ] } : found;
        const pages = child.children[1]?.settings.all?.['panel-pages'];
        return !drawn || typeof drawn === 'string' ? [] : [{ drawn, parts, ...(parts && pages && pages !== 'list' ? { pages } : {}) }];
      });
      const fullId = `wex-${second(menu.id)}`;
      /** @param {string} name */
      const icon = (name) => node('span', { 'data-wex-element': true, 'data-wex-type': 'icon', 'data-wex-id': menu.id, ...marksOf(menu, (each) => each === 'icon-color') }, [node('span', { 'data-wex-icon': true }, [systemIconNode(name)])]);
      full = [drawFullMenu(entries, { popover: true, id: fullId, 'data-wex-element': true, 'data-wex-full': true, 'data-wex-id': menu.id, ...look('background'), ...look('full-color') }, icon('x'), { intro, other, last: isOn(menu, { id: 'menu-other-name', code: 'contact' }) ? 'Contact' : 'Other' })];
      const more = asPictures ? drawCards(menu.children.map((child) => drawCard(child, behind)).filter(({ children }) => children.length), fullId, icon('arrow-right'), isOn(menu, { id: 'menu-hover', code: 'bubble' })) : drawMore(entries, fullId);
      panel.children = [...panel.children, more];
    }
    return [node('nav', { 'data-wex-menus': true, ...marksOf(menu, (each) => each === 'menu-as') }, [
      node('div', { 'data-wex-element': true, 'data-wex-menu': true, 'data-wex-menu-behind': true, ...button, ...place }, [
        ...opener(id, buttonMarks(menu), [menuIcon(menu, marksOf(menu, (each) => each === 'icon-color'))], { 'aria-label': 'Menu' }),
        node('div', { popover: true, id, ...panel.attributes }, panel.children),
        ...full,
      ]),
      node('div', { 'data-wex-element': true, 'data-wex-menu': true, 'data-wex-menu-row': true, ...place }, list(row, underlines(menu) ? { 'data-wex-row-underline': true } : {})),
    ])];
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
