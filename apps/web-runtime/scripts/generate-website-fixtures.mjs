import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { WEX_WEBSITE_DEPTH_MAX, WEX_WEBSITE_NODES_MAX, WEX_WEBSITE_VERSION_BYTES_MAX } from '@weerax/schemas';
import { foundationForWebsite, recordDigest, templateForWebsite } from '../src/website/website-version.js';
import { writeWebsiteFoundation, writeWebsitePart } from '../src/website/write-website.js';
import { businessFoundationTestSnapshot, fullMenuTemplateTestSnapshot, headerTemplateTestSnapshot, menuTemplateTestSnapshot, pictureMenuTemplateTestSnapshot, scrollTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';
import { randomTemplate } from '../studio-host/website-compare.js';

/**
 * The cases a host's checker and writer have to pass (ADR 0051), made from WEX's own: `docs/integration/website-version-fixtures.json`.
 * Run it after the contract, the registration or a snapshot changes; a test fails while the file is not what this gives.
 */
const FILE = new URL('../../../docs/integration/website-version-fixtures.json', import.meta.url);

const id = (/** @type {string} */ name) => `el-${name.padEnd(16, 'a')}`;
const small = (/** @type {string} */ text) => ({
  schema: 'wex-template-configuration@2', id: 'header', kind: 'header',
  roots: [{ id: id('root'), type: 'div', settings: {}, children: [{ id: id('words'), type: 'text', content: { kind: 'static', text }, settings: { desktop: { 'text-color': 'added-reef' } }, children: [] }] }],
});

export async function websiteFixtures() {
  const templates = [
    ['the test Header', headerTemplateTestSnapshot()],
    ['words that have to be escaped, on two lines, in other scripts', small('<b>"Reef" & \'sea\'</b> \\ &amp; </style>\nනිල් 海 🐠')],
    ['nothing to show: an empty Text only', { ...small('x'), roots: [{ id: id('root'), type: 'div', settings: {}, children: [{ id: id('words'), type: 'text', settings: {}, children: [] }] }] }],
    ...[3, 8, 14].map((seed) => [`every kind of element, template ${seed}`, randomTemplate(seed)]),
  ];
  const parts = [];
  for (const [name, template] of templates) {
    const { record, part } = await templateForWebsite(template);
    parts.push({ name, record, version: JSON.stringify(part), ...writeWebsitePart(part) });
  }
  const { record, part: base } = await templateForWebsite(small('Book now'));
  /** @param {(part: any) => unknown} change what to do to a copy of a good part; what it returns, if anything, takes its place */
  const changed = (change) => { const copy = structuredClone(base); return JSON.stringify(change(copy) ?? copy); };
  const box = (/** @type {any} */ part) => part.root.children[0];
  // Tags and an attribute that WEX does not make yet, so that a host need not change for them.
  const later = changed((part) => { box(part).children[0].tag = 'h2'; box(part).children.push({ tag: 'a', attributes: { 'data-wex-element': true, href: '/contact', 'aria-label': 'Contact "us"' }, children: [] }); });
  parts.push({ name: 'a heading and a named link, not made yet', record, version: later, ...writeWebsitePart(JSON.parse(later)) });

  // Only for a host that says it draws menus (ADR 0055).
  const menu = await templateForWebsite(menuTemplateTestSnapshot());
  parts.push({ name: 'menus: a Menu behind its button and a Dropdown', record: menu.record, version: JSON.stringify(menu.part), ...writeWebsitePart(menu.part) });

  // Only for a host that also loads the release's script (ADR 0057).
  const scroll = await templateForWebsite(scrollTemplateTestSnapshot());
  parts.push({ name: 'a Header that stays on screen, its Menu in a row and behind its button', record: scroll.record, version: JSON.stringify(scroll.part), ...writeWebsitePart(scroll.part) });

  const full = await templateForWebsite(fullMenuTemplateTestSnapshot());
  parts.push({ name: 'the same with a full screen menu and a split button', record: full.record, version: JSON.stringify(full.part), ...writeWebsitePart(full.part) });

  const pictures = await templateForWebsite(pictureMenuTemplateTestSnapshot());
  parts.push({ name: 'the same with pictures behind the button', record: pictures.record, version: JSON.stringify(pictures.part), ...writeWebsitePart(pictures.part) });

  const foundations = [];
  for (const [name, profile] of /** @type {Array<[string, any]>} */ ([
    ['colours and settings', businessFoundationTestSnapshot()],
    ['nothing changed', { schema: 'wex-foundation-profile@1', colours: {} }],
  ])) {
    const made = await foundationForWebsite(profile);
    foundations.push({ name, record: made.record, version: JSON.stringify(made.foundation), css: writeWebsiteFoundation(made.foundation) });
  }
  const good = await foundationForWebsite(businessFoundationTestSnapshot());
  /** @param {(foundation: any) => unknown} change */
  const changedFoundation = (change) => { const copy = structuredClone(good.foundation); return JSON.stringify(change(copy) ?? copy); };

  const node = (/** @type {string} */ tag, attributes = {}, children = /** @type {unknown[]} */ ([])) => ({ tag, attributes: { 'data-wex-element': true, ...attributes }, children });
  const put = (/** @type {unknown} */ child) => changed((part) => { box(part).children.push(child); });
  const shape = (/** @type {object} */ attributes, tag = 'path') => put({ tag: 'svg', attributes: { viewBox: '0 0 24 24' }, children: [{ tag, attributes, children: [] }] });
  const value = (/** @type {string} */ name, /** @type {string} */ held) => changed((part) => { part.values[0].set = { [name]: held }; });
  const name = `wex-${id('panel')}`;
  const opener = (attributes = {}) => node('button', { type: 'button', popovertarget: name, ...attributes });
  const panel = (attributes = {}) => node('div', { popover: true, id: name, ...attributes });
  /** @type {Array<[string, string]>} */
  const refusedParts = [
    ['not JSON', '{"schema":"wex-website-part@1"'],
    ['null', 'null'],
    ['a list', '[]'],
    ['a later version', changed((part) => { part.schema = 'wex-website-part@2'; })],
    ['a field that is not named', changed((part) => { part.html = '<b>x</b>'; })],
    ['no root', changed((part) => { delete part.root; })],
    ['a text as root', changed((part) => { part.root = 'x'; })],
    ['made from another record', changed((part) => { part.record = `sha256-${'0'.repeat(64)}`; })],
    ['made for another template', changed((part) => { part.template = 'footer'; })],
    ['a script', put(node('script', {}, ['alert(1)']))],
    ['a style tag', put(node('style', {}, ['body{}']))],
    ['a frame', put(node('iframe'))],
    ['a form', put(node('form'))],
    ['a tag in capitals', put(node('DIV'))],
    ['a tag with more in it', put(node('div onclick'))],
    ['an event attribute', put(node('div', { onclick: 'alert(1)' }))],
    ['a style attribute', put(node('div', { style: 'color:red' }))],
    ['an attribute name that closes the tag', put(node('div', { 'data-wex-x><script': true }))],
    ['a mark with more than a code', put(node('div', { 'data-wex-type': 'a"b' }))],
    ['a mark that ends in a line break', put(node('div', { 'data-wex-type': 'text\n' }))],
    ['a mark that is a number', put(node('div', { 'data-wex-type': 1 }))],
    ['a mark that is false', put(node('div', { 'data-wex-element': false }))],
    ['an element with no mark', put({ tag: 'div', attributes: {}, children: [] })],
    ['attributes as a list', put({ tag: 'div', attributes: [], children: [] })],
    ['no children', put({ tag: 'div', attributes: { 'data-wex-element': true } })],
    ['children as an object', put({ tag: 'div', attributes: { 'data-wex-element': true }, children: {} })],
    ['a number as a child', put(5)],
    ['an empty text', put('')],
    ['a text over 5000 characters', put('x'.repeat(5001))],
    ['a link that runs a script', put(node('a', { href: 'javascript:alert(1)' }))],
    ['the same in capitals after a space', put(node('a', { href: ' JAVASCRIPT:alert(1)' }))],
    ['a link to a data address', put(node('a', { href: 'data:text/html,x' }))],
    ['a link to another site without its protocol', put(node('a', { href: '//evil.example' }))],
    ['a link with a backslash', put(node('a', { href: '/\\evil.example' }))],
    ['a link with a line break', put(node('a', { href: '/a\nb' }))],
    ['a link that goes nowhere', put(node('a'))],
    ['a link on a box', put(node('div', { href: '/contact' }))],
    ['a link with a target', put(node('a', { href: '/contact', target: '_blank' }))],
    ['a picture over http', put(node('img', { src: 'http://example.test/a.jpg', alt: '' }))],
    ['a picture from a data address', put(node('img', { src: 'data:image/svg+xml,x', alt: '' }))],
    ['a picture without a description', put(node('img', { src: 'https://example.test/a.jpg' }))],
    ['a picture with an error event', put(node('img', { src: 'https://example.test/a.jpg', alt: '', onerror: 'x' }))],
    ['a picture with something in it', put(node('img', { src: 'https://example.test/a.jpg', alt: '' }, ['x']))],
    ['a drawing with a load event', put({ tag: 'svg', attributes: { viewBox: '0 0 1 1', onload: 'x' }, children: [] })],
    ['a drawing with a foreign object', shape({ d: 'M0 0' }, 'foreignObject')],
    ['a drawing with a link', shape({ d: 'M0 0', href: '#x' })],
    ['a drawing that names an address', shape({ d: 'M0 0', fill: 'url(#x)' })],
    ['a shape outside a drawing', put({ tag: 'path', attributes: { d: 'M0 0' }, children: [] })],
    ['a value that closes its rule', value('--wex-template-width', '50%; } body { display: none')],
    ['a value that loads an address', value('--wex-template-width', 'url(https://evil.example)')],
    ['a value that is any variable', value('--wex-template-width', 'var(--other)')],
    ['a value that ends in a line break', value('--wex-template-width', '50%\n')],
    ['a value over the largest size', value('--wex-template-width', '10000px')],
    ['a value for a property of CSS', value('color', '50%')],
    ['a value name that closes its rule', value('--wex-template-x} body{', '50%')],
    ['values with nothing in them', changed((part) => { part.values[0].set = {}; })],
    ['values as an object', changed((part) => { part.values = {}; })],
    ['values for an unknown device', changed((part) => { part.values[0].device = 'print'; })],
    ['values for an element that is not there', changed((part) => { part.values[0].element = id('other'); })],
    ['a button with no panel', put(opener())],
    ['a panel with no button', put(panel())],
    ['two buttons for one panel', changed((part) => { box(part).children.push(opener(), opener(), panel()); })],
    ['a panel twice', changed((part) => { box(part).children.push(opener(), panel(), panel()); })],
    ['a panel named as something else on the page', changed((part) => { box(part).children.push(opener({ popovertarget: 'main' }), panel({ id: 'main' })); })],
    ['a panel that is no div', changed((part) => { box(part).children.push(opener(), { ...panel(), tag: 'section' }); })],
    ['a panel that closes by hand only', changed((part) => { box(part).children.push(opener(), panel({ popover: 'manual' })); })],
    ['a name on a box that is no panel', put(node('div', { id: name }))],
    ['a button that sends a form', changed((part) => { box(part).children.push(opener({ type: 'submit' }), panel()); })],
    ['a button that runs a command', changed((part) => { box(part).children.push(opener({ commandfor: name }), panel()); })],
    ['a button with a click event', changed((part) => { box(part).children.push(opener({ onclick: 'x' }), panel()); })],
    ['details with a toggle event', put(node('details', { ontoggle: 'x' }))],
    ['details that start open', put(node('details', { open: true }))],
    ['values for more than an identity', changed((part) => { part.values[0].element = `${id('words')}"], body, [x="`; })],
  ];
  const own = (/** @type {string} */ name, /** @type {string} */ held) => changedFoundation((foundation) => { foundation.values[0].set = { [name]: held }; });
  /** @type {Array<[string, string]>} */
  const refusedFoundations = [
    ['a part', JSON.stringify(base)],
    ['a later version', changedFoundation((foundation) => { foundation.schema = 'wex-website-foundation@2'; })],
    ['made from another record', changedFoundation((foundation) => { foundation.record = base.record; })],
    ['a colour that closes its rule', own('--wex-business-colour-accent', '#0f62fe; } body { display: none')],
    ['a colour by name', own('--wex-business-colour-accent', 'red')],
    ['a value that loads an address', own('--wex-business-colour-accent', 'url(https://evil.example)')],
    ['a token of WEX\'s own', own('--wex-color-accent', '#0f62fe')],
    ['a device twice', changedFoundation((foundation) => { foundation.values.push(foundation.values[0]); })],
    ['an ink that is not black or white', changedFoundation((foundation) => { foundation.inks = [{ background: 'accent', ink: 'red' }]; })],
    ['a background that closes its rule', changedFoundation((foundation) => { foundation.inks = [{ background: 'x"] body', ink: 'black' }]; })],
  ];
  return {
    about: 'Cases for the website version contracts (ADR 0051, qsd-website-delivery.md), made by apps/web-runtime/scripts/generate-website-fixtures.mjs. `record` and `version` are JSON texts, to be taken byte for byte. For `parts` and `foundations` the host accepts the pair and writes exactly `html` and `css`. It refuses each of `refused` with its `record`, and stores neither.',
    record: { text: record, digest: await recordDigest(record) },
    limits: {
      about: 'A part at each limit is accepted, one over it is refused. Make them from the first element of `parts`: nested boxes for depth (the root is 1, a text counts), boxes side by side for nodes (tags and texts, the root too).',
      bytes: WEX_WEBSITE_VERSION_BYTES_MAX, nodes: WEX_WEBSITE_NODES_MAX, depth: WEX_WEBSITE_DEPTH_MAX,
    },
    parts,
    foundations,
    refused: [
      ...refusedParts.map(([name, version]) => ({ name, kind: 'part', record, version })),
      { name: 'the same record with one more space', kind: 'part', record: `${record} `, version: JSON.stringify(base) },
      ...refusedFoundations.map(([name, version]) => ({ name: `Foundation: ${name}`, kind: 'foundation', record: good.record, version })),
    ],
    writes: [
      { stored: 'nothing', incoming: 'record and version', accepted: true },
      { stored: 'record only', incoming: 'record and version', accepted: true },
      { stored: 'record and version', incoming: 'record and version', accepted: true },
      { stored: 'nothing', incoming: 'record only', accepted: true },
      { stored: 'record only', incoming: 'record only', accepted: true },
      { stored: 'record and version', incoming: 'record only', accepted: false },
    ],
  };
}

export const fixturesText = async () => `${JSON.stringify(await websiteFixtures(), null, 1)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FILE, await fixturesText());
