/**
 * Makes `src/website/wex-website.generated.css` from the rules the template editor draws with, so a website and the editor are one
 * styling system (ADR 0048). A website is the editor in Preview without the editor: what only editing needs is left out, the Studio's
 * names become the page's, the shown device becomes a media query, and the WEX tokens those rules use come with them.
 * `--check` fails when the file is not what the rules now give.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { propertiesByDevice } from '../src/admin-station-element-registration.js';
import { WEBSITE_DEVICES, websiteAttribute } from '../src/website/website-devices.js';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUTPUT = at('../src/website/wex-website.generated.css');
const FOUNDATIONS = at('../../../packages/wex/src/foundations/');
/** What draws an element, in the order the editor loads them. `-preview.css` only takes the editor's own marks away. */
const DRAWING = ['editor', 'properties', 'text', 'media', 'menu', 'visibility'];

/** The top-level rules of a stylesheet; `nested` has the text of its at-rules' blocks. @param {string} css */
function rulesOf(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '');
  const rules = [];
  const nested = [];
  let from = 0;
  let open = 0;
  let depth = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '{' && (depth += 1) === 1) open = index;
    if (text[index] !== '}' || (depth -= 1) !== 0) continue;
    const selector = text.slice(from, open).trim().replace(/\s+/g, ' ');
    const body = text.slice(open + 1, index);
    if (selector.startsWith('@')) nested.push(body);
    else rules.push({ selector, declarations: body.split(';').map((each) => each.trim().replace(/\s+/g, ' ')).filter(Boolean) });
    from = index + 1;
  }
  return { rules, nested };
}

/** The selectors of a list; a comma in brackets is part of one. @param {string} list */
const selectorsOf = (list) => list.split(/,(?![^(]*\))/).map((each) => each.trim());

const MAIN = '.wex-admin-template-canvas';
const ELEMENT = '.wex-admin-template-body-element';
const HOLDER = `${ELEMENT}__placeholder`;
const PICTURE = '.wex-admin-template-picture';
const DRAWN = [MAIN, ELEMENT, PICTURE, '.wex-admin-template-text', '.wex-admin-template-main'];
const isDrawn = (text) => DRAWN.some((name) => new RegExp(`\\${name}(?![\\w-])|\\${HOLDER}`).test(text));

/** A selector as it is on a website, or null for one only the editor has.
 * @param {string} selector @returns {{ selector: string, only?: string } | null} */
function onWebsite(selector) {
  if (!isDrawn(selector) || /data-form-builder-selected|data-template-dragging|data-template-ink/.test(selector)) return null;
  // The Main wrapper's borders in the business's colours are set on the body shell around it.
  if (/^(?:\[data-wex-theme="dark"\] )?\.wex-admin-template-main$/.test(selector)) return { selector: selector.replace('.wex-admin-template-main', MAIN) };
  const mobile = '.wex-admin-modal:has([data-template-device="mobile"]) ';
  if (selector.startsWith(mobile)) return { selector: selector.slice(mobile.length), only: 'mobile' };
  const inEditor = /^\.wex-admin-modal.*\[data-admin-template-editor\] /.exec(selector)?.[0];
  if (inEditor) return inEditor.includes('data-template-previewing') ? { selector: selector.slice(inEditor.length) } : null;
  if (/\.wex-admin-(?!template-)/.test(selector)) return null;
  const shown = selector.replace(`:is(${PICTURE}, ${HOLDER})`, PICTURE);
  // The placeholder is an Icon's icon; for every other element it only stands in.
  if (shown.includes(HOLDER) && (/data-template-element="(?:div|text|image)"|:has\(/.test(shown) || shown === `${HOLDER} > svg`)) return null;
  return { selector: shown };
}

const byDevice = [...propertiesByDevice('follow'), ...propertiesByDevice('separate')];
const DEVICE_PROPERTY = new RegExp(`data-template-(${byDevice.sort((a, b) => b.length - a.length).join('|')})(?=[\\]=^])`, 'g');

/** The page's names for the editor's. @param {string} text @param {string} [device] */
const renamed = (text, device) => text
  .replace(DEVICE_PROPERTY, (_all, property) => websiteAttribute(device, property))
  .replaceAll(HOLDER, '[data-wex-icon]').replaceAll(MAIN, '[data-wex-template]').replaceAll(ELEMENT, '[data-wex-element]')
  .replaceAll(PICTURE, '[data-wex-picture]').replaceAll('.wex-admin-template-text', '[data-wex-words]')
  .replaceAll('data-template-element', 'data-wex-type').replaceAll('data-field-name', 'data-wex-id')
  .replace(/data-template-(text|image)(?=\])/g, 'data-wex-$1')
  .replaceAll('--wex-admin-template-colour-', '--wex-business-colour-').replaceAll('--wex-admin-template-foundation-', '--wex-business-foundation-')
  .replaceAll('--wex-admin-template-', '--wex-template-');

/** What draws the elements, in the editor's order. */
function drawing() {
  const out = [];
  /** Rules by device that follow one another share their media queries. @type {Record<string, string[]>} */
  let devices = {};
  const close = () => {
    for (const [device, when] of WEBSITE_DEVICES) if (devices[device]?.length) out.push(`@media ${when} {`, ...devices[device], '}');
    devices = {};
  };
  for (const name of DRAWING) {
    const { rules, nested } = rulesOf(readFileSync(at(`../src/admin-station-template-${name}.css`), 'utf8'));
    if (nested.some((block) => rulesOf(block).rules.some(({ selector }) => selectorsOf(selector).some(onWebsite)))) throw new Error(`An at-rule in ${name}.css draws an element; the website would not have it.`);
    for (const rule of rules) {
      const kept = selectorsOf(rule.selector).map(onWebsite).filter(Boolean);
      const only = kept[0]?.only;
      const selector = kept.map((each) => each.selector).join(', ');
      // Its own ink on a background, unless the business's own colour there needs the other.
      const onBackground = selector.includes(HOLDER) && selector.includes('data-template-background');
      const declarations = rule.declarations.filter((each) => !/^outline/.test(each))
        .map((each) => (onBackground ? each.replace(/^color: (.*)$/, 'color: var(--wex-template-ink, $1)') : each));
      if (!kept.length || !declarations.length) continue;
      // An element's ink is its own, never that of one around it.
      if (declarations.includes('--wex-admin-template-added-background: initial')) declarations.push('--wex-template-ink: initial');
      const line = (device) => {
        const text = renamed(`${selector} { ${declarations.join('; ')}; }`, device);
        if (/wex-admin|data-template|data-admin|undefined/.test(text)) throw new Error(`No website name for: ${text}`);
        return text;
      };
      if (!only && !new RegExp(DEVICE_PROPERTY.source).test(selector)) { close(); out.push(line()); continue; }
      for (const [device] of WEBSITE_DEVICES) if (!only || only === device) (devices[device] ??= []).push(line(device));
    }
  }
  close();
  return out;
}

/** The WEX tokens `css` uses, and those they use, as the foundations give them. @param {string} css */
function tokensFor(css) {
  /** @type {Map<string, Map<string, string>>} */
  const blocks = new Map([[':root', new Map()], [':root, [data-wex-theme="light"]', new Map()], ['[data-wex-theme="dark"]', new Map()]]);
  const files = readdirSync(FOUNDATIONS, { recursive: true }).filter((file) => file.endsWith('.css')).sort();
  for (const file of files) {
    for (const { selector, declarations } of rulesOf(readFileSync(`${FOUNDATIONS}${file}`, 'utf8')).rules) {
      const block = blocks.get(selector);
      for (const declaration of block ? declarations : []) {
        const [, name, value] = /^(--[\w-]+): ?(.*)$/.exec(declaration) ?? [];
        if (!name) continue;
        if (block.has(name) && block.get(name) !== value) throw new Error(`${name} has two values.`);
        block.set(name, value);
      }
    }
  }
  const used = new Set();
  const use = (text) => {
    for (const [, name] of text.matchAll(/var\((--wex-(?!template-|business-)[\w-]+)/g)) {
      if (used.has(name)) continue;
      used.add(name);
      const values = [...blocks.values()].flatMap((block) => (block.has(name) ? [block.get(name)] : []));
      if (!values.length) throw new Error(`${name} is not a WEX token.`);
      values.forEach(use);
    }
  };
  use(css);
  return [...blocks].map(([selector, block]) =>
    `${selector} {\n${[...block].filter(([name]) => used.has(name)).map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`);
}

/** `website-menu.css` in its three parts: how menus open, which only a website has rules for. */
function menuRules() {
  const [before, after, byDevice] = partsOf('website-menu.css', 3);
  return { before, after: [after, ...forEachDevice(byDevice)] };
}

/** The parts of a stylesheet only a website has, each after its own comment. @param {string} file @param {number} count */
function partsOf(file, count) {
  const parts = readFileSync(at(`../src/website/${file}`), 'utf8').split(/\/\* (?:first|after|by device)[^*]*\*\//).slice(1).map((part) => part.replace(/\/\*[\s\S]*?\*\/\n?/g, '').trim());
  if (parts.length !== count) throw new Error(`${file} has ${count} parts.`);
  return parts;
}

/** @param {string} rules */
const forEachDevice = (rules) => WEBSITE_DEVICES.map(([device, when]) => `@media ${when} {\n${rules.replaceAll('DEVICE', device)}\n}`);

/** How a Header looks once it has shrunk (ADR 0057): the editor's own rules for a background, a radius, a shadow and a padding, for the marks of that state,
 * where the padding is only that of its sides, and Round, which only it has. @param {string[]} rules */
function smallRules(rules) {
  const own = /^:is\(\[data-wex-template\], \[data-wex-element\]\)\[data-wex-(desktop|tablet|mobile)-(background|radius|shadow|padding)(\^?="[\w-]+")\] \{ (.*) \}$/;
  return WEBSITE_DEVICES.map(([device, when]) => {
    const small = rules.flatMap((rule) => {
      const [, on, property, value, drawn] = own.exec(rule) ?? [];
      if (on !== device || (property === 'radius' && ['="none"', '="round"'].includes(value))) return [];
      return [`[data-wex-template][data-wex-small][data-wex-${device}-small-${property}${value}] { ${drawn.replace('-added-background', '-added-small-background').replace('--wex-template-padding:', 'padding-inline:')} }`];
    });
    return `@media ${when} {\n${[...small, `[data-wex-template][data-wex-small][data-wex-${device}-small-radius="round"] { border-radius: 9999px; }`].join('\n')}\n}`;
  });
}

/** What has the Menu's background as a colour of its own: the full screen menu, and the panel whose pictures have it behind their words (ADR 0059). */
const FULL = ':is([data-wex-full], [data-wex-menu-behind] > [data-wex-type="menu"])';

/** The words under a picture where four of them and an arrow stand beside one another on a phone (ADR 0059): tiles of one height, as some have two lines. */
const SMALL_WORDS = '[data-wex-cards], [data-wex-cards-held] { column-gap: var(--wex-space-8); } [data-wex-template] [data-wex-card] > [data-wex-element][data-wex-type="text"][data-wex-type] { padding: var(--wex-space-4); border-radius: var(--wex-radius-large); font-size: var(--wex-type-size-12); line-height: var(--wex-type-line-height-16); } [data-wex-card-room] { padding-inline: var(--wex-space-8); }';

/** What a full screen menu takes from the editor's own rules (ADR 0058): its background, which is the ink on its highlight, and its highlight, of the
 * colours a Text has; and where its groups move. @param {string[]} rules */
function fullRules(rules) {
  const background = /^:is\(\[data-wex-template\], \[data-wex-element\]\)\[data-wex-(desktop|tablet|mobile)-background(\^?="[\w-]+")\] \{ background: (.*); \}$/;
  const text = /^\[data-wex-element\]\[data-wex-type="text"\]\[data-wex-(desktop|tablet|mobile)-text-color(\^?="[\w-]+")\] \{ color: (.*); \}$/;
  /** @param {string} device @param {RegExp} own @param {string} property @param {string} name */
  const taken = (device, own, property, name) => rules.flatMap((rule) => {
    const [, on, value, drawn] = own.exec(rule) ?? [];
    return on === device ? [`${property === 'background' ? FULL : '[data-wex-full]'}[data-wex-${device}-${property}${value}] { ${name}: ${drawn.replace('-added-text', '-added-full')}; }`] : [];
  });
  return [`${FULL} { --wex-template-full-ink: var(--wex-color-background-primary); }`, ...WEBSITE_DEVICES.map(([device, when]) => {
    const made = [...taken(device, background, 'background', '--wex-template-full-ink'), ...taken(device, text, 'full-color', '--wex-template-full-color')];
    if (made.length < 4) throw new Error('A full screen menu has no colours.');
    return `@media ${when} {\n${[...made, ...(device === 'desktop' ? [] : ['[data-wex-full] { --wex-template-full-moves: 1; }']), ...(device === 'mobile' ? [SMALL_WORDS] : [])].join('\n')}\n}`;
  })];
}

export function websiteCss() {
  const rules = drawing();
  const menus = menuRules();
  const [scroll, scrollByDevice] = partsOf('website-scroll.css', 2);
  const [full, fullByDevice] = partsOf('website-full-menu.css', 2);
  const [fullPages, phonePages] = partsOf('website-full-pages.css', 2);
  const [iconHover] = partsOf('website-icon-hover.css', 1);
  const [rowHover] = partsOf('website-row-hover.css', 1);
  const [bubble] = partsOf('website-button-bubble.css', 1);
  const [below] = partsOf('website-below.css', 1);
  return [
    '/* Generated from the template editor\'s own rules by scripts/generate-website-css.mjs (ADR 0048). Do not edit. */',
    ...tokensFor([...rules, full, fullPages, phonePages, SMALL_WORDS, bubble, rowHover, below].join('\n')),
    // What the Studio's own page gives every element (`layout.css`); a link looks as the element it is.
    ':where([data-wex-part], [data-wex-part] *) { box-sizing: border-box; min-width: 0; }',
    ':where([data-wex-template], [data-wex-element]) { display: block; text-decoration: none; }',
    // The editor holds the Main wrapper in a grid, which gives it a height its elements can wrap in.
    ':where([data-wex-part]) { display: grid; grid-template-columns: minmax(0, 1fr); }',
    ':where([data-wex-template]) { font-family: var(--wex-type-family-sans); }',
    menus.before, ...rules, ...menus.after, scroll, ...forEachDevice(scrollByDevice), ...smallRules(rules), full, ...fullRules(rules), ...forEachDevice(fullByDevice), fullPages, ...WEBSITE_DEVICES.filter(([device]) => device === 'mobile').map(([, when]) => `@media ${when} {\n${phonePages}\n}`), iconHover, bubble, ...forEachDevice(rowHover), below, '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = websiteCss();
  if (!process.argv.includes('--check')) writeFileSync(OUTPUT, css);
  else if (readFileSync(OUTPUT, 'utf8') !== css) throw new Error('The website CSS is stale. Run pnpm --filter @weerax/web-runtime generate:website-css.');
}
