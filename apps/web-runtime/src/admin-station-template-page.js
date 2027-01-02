import { TEMPLATE_TEXT_STAND_IN } from './admin-station-template-element-icons.js';
import { createPlaceholderPicture } from './admin-station-template-placeholder-picture.js';
import { storedMediaOf } from './admin-station-media-shown.js';
import { businessLogo } from './business-logo.js';
import { drawBusinessFoundation, drawTemplate, hasFullMenu, hasHover, hasSplitButton, scrolls } from './website/render-template.js';
import { buttonBubbles, fullMenus } from './website/website-full-menu.js';
import { scrollHeaders } from './website/website-scroll.js';
import { writeWebsiteFoundation, writeWebsitePart } from './website/write-website.js';

/**
 * Preview of a Header that moves while the page is scrolled, or whose Menu is shown as Both (ADR 0057), of a split button or a full screen menu (ADR 0058), and of what turns or fills when it is pointed at (ADR 0061): the page itself, in a frame as wide as the shown
 * device. It is the website version of what is on the canvas, drawn by the website's CSS and moved by the website's script, so nothing here
 * says how it looks or moves. Under it is a plain page to scroll, with a footer. Every other template is previewed on the canvas.
 * @typedef {import('@weerax/schemas').WexTemplateConfiguration} Template
 * @typedef {import('@weerax/schemas').WexTemplateElement} TemplateElement
 */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
/** The page under the Header, only here: plain areas in WEX colours, the last one its footer; and the picture of an Image without one, as on the canvas. */
const PLAIN = `body { margin: 0; background: var(--wex-color-white); }
[data-page-area] { block-size: 70vh; background: var(--wex-color-white); }
[data-page-area]:nth-of-type(odd) { background: var(--wex-color-light); }
footer[data-page-area] { block-size: 100vh; background: var(--wex-color-dark-grey); }
[data-wex-picture][data-wex-stand-in] { aspect-ratio: 3 / 2; background: var(--wex-color-light-grey); color: var(--wex-color-light); }
[data-wex-stand-in] > svg { display: block; inline-size: 100%; block-size: 100%; }`;
const AREAS = 5;

/** The website's CSS, as text; the Studio's entry gives it, and without it there is no such Preview. */
let websiteStyles = '';
/** @param {string} css */
export const setTemplatePageStyles = (css) => { websiteStyles = css; };

/** @param {TemplateElement} element @returns {boolean} */
const isBoth = ({ type, settings, children }) => (type === 'menu' && Object.values(settings).some((chosen) => chosen?.['menu-as'] === 'both')) || children.some(isBoth);

/** Whether only a page shows how it is. @param {Template} template */
export const needsPage = ({ roots }) => roots.some((root) => scrolls(root).length > 0 || isBoth(root) || hasFullMenu(root) || hasSplitButton(root) || hasHover(root));

/** @param {Document} document @param {import('@weerax/schemas').WexWebsiteNode} node @param {boolean} [shape] @returns {Node} */
function build(document, node, shape = false) {
  if (typeof node === 'string') return document.createTextNode(node);
  const drawn = shape || node.tag === 'svg';
  const element = drawn ? document.createElementNS(SVG_NAMESPACE, node.tag) : document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attributes)) element.setAttribute(name, value === true ? '' : value);
  element.append(...node.children.map((child) => build(document, child, drawn)));
  return element;
}

/** The Studio's own fonts, for the page. @param {Document} document @returns {Array<{ base: string, css: string }>} */
function fontsOf(document) {
  return [...document.styleSheets].flatMap((sheet) => {
    try {
      const faces = [...sheet.cssRules].filter((rule) => rule.constructor.name === 'CSSFontFaceRule').map((rule) => rule.cssText);
      return faces.length ? [{ base: sheet.href ?? document.baseURI, css: faces.join('\n') }] : [];
    } catch {
      // A sheet of another origin cannot be read.
      return [];
    }
  });
}

/** @param {Document} document @param {HTMLElement} main the body shell */
export function createTemplatePage(document, main) {
  /** @type {HTMLIFrameElement | null} */
  let frame = null;
  let stop = () => {};
  const hide = () => {
    stop();
    stop = () => {};
    frame?.remove();
    frame = null;
    main.removeAttribute('data-template-page');
  };
  /** @param {Template} template @param {unknown} profile the business's Foundation as it is now, or null */
  const show = (template, profile) => {
    hide();
    if (!websiteStyles || !needsPage(template)) return;
    frame = document.createElement('iframe');
    frame.className = 'wex-admin-template-page';
    frame.title = 'Preview of the page';
    main.append(frame);
    const page = frame.contentDocument;
    const view = frame.contentWindow;
    if (!page || !view) { hide(); return; }
    const part = drawTemplate(template, { standIns: true, logo: businessLogo() });
    page.documentElement.setAttribute('data-wex-theme', 'light');
    const Sheet = /** @type {Window & typeof globalThis} */ (view).CSSStyleSheet;
    const sheets = [...fontsOf(document), { base: document.baseURI, css: websiteStyles },
      { base: document.baseURI, css: `${writeWebsiteFoundation(drawBusinessFoundation(profile))}${writeWebsitePart(part).css}${PLAIN}` }];
    page.adoptedStyleSheets = sheets.map(({ base, css }) => { const sheet = new Sheet({ baseURL: base }); sheet.replaceSync(css); return sheet; });
    page.body.append(build(page, part.root), ...Array.from({ length: AREAS + 1 }, (_each, at) => {
      const area = page.createElement(at === AREAS ? 'footer' : 'section');
      area.setAttribute('data-page-area', '');
      return area;
    }));
    for (const empty of page.querySelectorAll('[data-wex-stand-in]')) empty.append(empty.hasAttribute('data-wex-words') ? TEMPLATE_TEXT_STAND_IN : createPlaceholderPicture(page));
    const unwatch = storedMediaOf(document)?.watch(page) ?? (() => {});
    // Nothing in it leaves the Studio.
    page.addEventListener('click', (event) => { if (/** @type {Element | null} */ (event.target)?.closest?.('a')) event.preventDefault(); });
    // Escape closes an open menu first; only then does it leave Preview.
    page.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || page.querySelector(':popover-open')) return;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    }, true);
    main.setAttribute('data-template-page', '');
    const stops = [scrollHeaders(view), fullMenus(view), buttonBubbles(view), unwatch];
    stop = () => stops.forEach((each) => each());
  };
  return { show, hide };
}
