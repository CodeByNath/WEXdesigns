import { WEBSITE_DEVICES, websiteAttribute } from './website-devices.js';

/**
 * What a menu has beyond a row and a panel (ADR 0058): a split button, and the full screen menu with the More that opens it. Each is made of elements
 * that are drawn already, so nothing here is chosen by the user or looks otherwise than what it is made of.
 * @typedef {import('@weerax/schemas').WexWebsiteNode} Node
 * @typedef {Exclude<Node, string>} Element
 * @typedef {{ drawn: Element, parts?: [entry: Element, panel: Element], pages?: string }} Entry an entry behind the button; a Dropdown with its entry and its panel,
 * and with how big the pictures of its pages are in the full screen menu, if they have any there (ADR 0062)
 */

/** @param {string} tag @param {Record<string, string | true>} attributes @param {Node[]} [children] @returns {Element} */
const node = (tag, attributes, children = []) => ({ tag, attributes, children });

/** @param {Node} drawn @returns {string} */
const wordsOf = (drawn) => (typeof drawn === 'string' ? drawn : drawn.tag === 'svg' ? '' : drawn.children.map(wordsOf).filter(Boolean).join(' '));

/** Another word in the look of `drawn`: its first words are changed, and others left out. @param {Node[]} drawn @param {string} word @returns {Node[]} */
function renamed(drawn, word) {
  let done = false;
  /** @param {Node} each @returns {Node[]} */
  const change = (each) => {
    if (typeof each !== 'string') return each.tag === 'img' ? [] : [each.tag === 'svg' ? each : { ...each, tag: each.tag === 'a' ? 'span' : each.tag, attributes: withoutLink(each.attributes), children: each.children.flatMap(change) }];
    if (done) return [];
    done = true;
    return [word];
  };
  const made = drawn.flatMap(change);
  return done ? made : [node('span', { 'data-wex-words': true }, [word])];
}

/** @param {Record<string, string | true>} attributes */
const withoutLink = ({ href: _href, ...rest }) => rest;

/** The marks of some properties, on every device. @param {Element} drawn @param {string[]} properties */
function marksFor(drawn, properties) {
  const names = new Set(WEBSITE_DEVICES.flatMap(([device]) => properties.map((property) => websiteAttribute(device, property))));
  const all = Object.entries(drawn.attributes);
  return { held: Object.fromEntries(all.filter(([name]) => names.has(name))), others: Object.fromEntries(all.filter(([name]) => !names.has(name))) };
}

const PADDING = ['padding'];
const ITEMS = ['direction', 'justify', 'align', 'wrap', 'column-gap', 'row-gap'];

/**
 * A Dropdown's entry as a split button: a link with all of it but the icon at its end, and that icon, which opens the panel. The entry's padding is
 * that of both, so that each is pressed up to the line between them.
 * @param {Element} entry @param {string | undefined} href
 * @param {(marks: Record<string, string | true>, icon: Node[], label: string) => Node[]} opener what opens the panel
 */
export function drawSplitButton(entry, href, opener) {
  const { held: padding, others } = marksFor(entry, PADDING);
  const { held: items, others: box } = marksFor({ ...entry, attributes: others }, ITEMS);
  /** @type {Record<string, string | true>} */
  const part = { 'data-wex-element': true, 'data-wex-type': 'dropdown-entry', ...padding };
  const words = entry.children.slice(0, -1);
  return node('div', { ...box, 'data-wex-split-entry': true }, [
    node(href === undefined ? 'span' : 'a', { ...part, ...items, 'data-wex-split-main': true, ...(href === undefined ? {} : { href }) }, words),
    ...opener({ ...part, 'data-wex-split-arrow': true }, entry.children.slice(-1), `${words.map(wordsOf).filter(Boolean).join(' ')}: more choices`.replace(/^: m/, 'M')),
  ]);
}

/** The last of what is behind the button: it opens the full screen menu, and looks as the first Dropdown there, or else as the first entry.
 * @param {Entry[]} entries @param {string} panel */
export function drawMore(entries, panel) {
  const like = entries.find(({ parts }) => parts)?.parts?.[0];
  const [first] = entries;
  return node('div', { 'data-wex-menu-more': true }, [
    node('button', { type: 'button', popovertarget: panel, ...(like?.attributes ?? { 'data-wex-more': true }) }, renamed(like?.children ?? (first ? [phrase(first.drawn)] : []), 'More')),
  ]);
}

/** The most pictures beside one another; more are in rows of as many. */
const BESIDE = 4;

/** Not one that is only in More, on every device. @param {Element} card */
const isShown = ({ attributes }) => WEBSITE_DEVICES.some(([device]) => attributes[websiteAttribute(device, 'menu-place')] !== 'more');

/** @param {Node} drawn @returns {drawn is Element} */
const isText = (drawn) => typeof drawn !== 'string' && drawn.attributes['data-wex-type'] === 'text';

/** The cards with, in each pill, the words of all of them: not seen or read out, they make every pill as wide as the widest. @param {Element[]} cards */
function asWide(cards) {
  const rooms = cards.filter(isShown).flatMap((card) => card.children.filter(isText).map((text) => node('span', { 'data-wex-card-room': true, ...marksFor(card, ['menu-place']).held }, [wordsOf(text)])));
  return cards.map((card) => ({ ...card, children: card.children.map((each) => (isText(each) ? { ...each, children: [...each.children, node('span', { 'data-wex-card-rooms': true }, rooms)] } : each)) }));
}

/** The entries as pictures (ADR 0059), beside the list of the same. The website CSS shows the one or the other: without the script there is no More, so
 * there the list is, with all that is in it. After them is a round button with an arrow and no word, which opens the full screen menu.
 * @param {Element[]} cards @param {string} panel @param {Element} arrow @param {boolean} bubble whether one rises over a picture that is pointed at */
export const drawCards = (cards, panel, arrow, bubble) => node('div', { 'data-wex-cards': true, ...(bubble ? { 'data-wex-cards-bubble': true } : {}) }, [
  node('div', { 'data-wex-cards-held': true, ...(cards.filter(isShown).length > BESIDE ? { 'data-wex-cards-rows': true } : {}) }, asWide(cards)),
  node('div', { 'data-wex-menu-more': true }, [node('button', { type: 'button', popovertarget: panel, 'data-wex-more-arrow': true, 'aria-label': 'More' }, [arrow])]),
]);

/** As it may be in a button or a heading, which hold no boxes. @param {Node} drawn @returns {Node} */
const phrase = (drawn) => (typeof drawn === 'string' || drawn.tag === 'svg' || drawn.tag === 'img' ? drawn : { ...drawn, tag: 'span', attributes: withoutLink(drawn.attributes), children: drawn.children.map(phrase) });

/** What a group lists; a Dropdown further in is opened there. @param {Node[]} drawn @returns {Node[]} */
const listed = (drawn) => drawn.flatMap((each) => {
  if (typeof each === 'string' || each.tag === 'svg') return [each];
  if (each.tag === 'button' || each.tag === 'details') return [];
  const { popover: _popover, id: _id, ...attributes } = each.attributes;
  return [{ ...each, attributes, children: listed(each.children) }];
});

/**
 * Every entry over the whole screen: a group for each Dropdown, one before them for what the Menu has before the first, Intro, and one after them for the others, Other. The website's script gives it its tabs and its button
 * to close it, and opens the groups; without the script there is no More, so it is never open.
 * @param {Entry[]} entries @param {Record<string, string | true>} attributes @param {Element} close the icon to close it with
 * @param {{ intro?: string | undefined, other?: string | undefined, last?: string }} [pagesOf] how big the pictures of those two groups are, if they have any there (ADR 0062); `last`: what the last is called
 */
export function drawFullMenu(entries, attributes, close, { intro, other, last = 'Other' } = {}) {
  /** @param {Node[]} heading @param {Node[]} links @param {Record<string, string | true>} [marks] @param {string} [pages] */
  const group = (heading, links, marks = {}, pages) => node('details', { ...marks, 'data-wex-full-group': true }, [
    node('summary', { 'data-wex-full-head': true }, heading), node('div', { 'data-wex-full-links': true, ...(pages ? { 'data-wex-full-pages': pages } : {}) }, listed(links)),
  ]);
  const dropdowns = entries.flatMap(({ drawn, parts, pages }) => (parts ? [group(parts[0].children, parts[1].children, { 'data-wex-element': true, ...marksFor(drawn, ['visibility']).held }, pages)] : []));
  const from = Math.max(entries.findIndex(({ parts }) => parts), 0);
  const first = entries.slice(0, from).map(({ drawn }) => drawn);
  const others = entries.slice(from).filter(({ parts }) => !parts).map(({ drawn }) => drawn);
  const like = entries.find(({ parts }) => parts)?.parts?.[0].children ?? others.slice(0, 1).map(phrase);
  return node('div', attributes, [
    node('div', { 'data-wex-full-bar': true }, [node('div', { 'data-wex-full-tabs': true }), node('div', { 'data-wex-full-close': true }, [close])]),
    node('div', { 'data-wex-full-groups': true }, [
      ...(first.length ? [group(renamed(like, 'Diving and Snorkelling'), first, {}, intro)] : []), ...dropdowns,
      ...(others.length ? [group(renamed(like, dropdowns.length ? last : 'Menu'), others, {}, other)] : []),
    ]),
  ]);
}
