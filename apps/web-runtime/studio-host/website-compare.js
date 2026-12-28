// Fixture only: measures the editor's Preview against the website page (ADR 0048), element by element on every device. In the
// console of `fixture.html`: `(await import('./website-compare.js')).compareTemplates(4, 1)`, how many random templates and which first.
import { allowedPropertyChoices } from '@weerax/schemas';
import { elementRegistration, registeredElement, registeredProperties } from '../src/admin-station-element-registration.js';
import { foundationForWebsite, templateForWebsite } from '../src/website/website-version.js';
import { createTestFoundationProfileAdapter } from './foundation-profile-test-adapter.js';
import { businessFoundationTestSnapshot, headerTemplateTestSnapshot } from './header-template-test-snapshot.js';
import { createTestTemplateAdapter } from './template-test-adapter.js';

const STYLES = ['display', 'position', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'flex', 'order', 'column-gap', 'row-gap', 'padding', 'margin', 'background-color', 'color', 'border', 'border-radius', 'box-shadow', 'overflow', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'object-fit', 'aspect-ratio', 'rotate', 'opacity', 'text-decoration-line', 'box-sizing', 'max-width'];
const INNER = [['.wex-admin-template-text', '[data-wex-words]'], ['.wex-admin-template-picture', '[data-wex-picture]'], ['.wex-admin-template-body-element__placeholder', '[data-wex-icon]'], ['.wex-admin-template-body-element__placeholder > svg', '[data-wex-icon] > svg']];
const wait = (/** @type {number} */ time) => new Promise((resolve) => setTimeout(resolve, time));

/** The same template for the same number. No Div is empty: Preview keeps room for its icon, which only the editor has. @param {number} seed */
export function randomTemplate(seed) {
  let state = seed * 2654435761 >>> 0;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 2 ** 32; };
  const pick = (list) => list[Math.floor(random() * list.length)];
  let made = 0;
  const element = (type, depth) => {
    made += 1;
    const number = made;
    const settings = {};
    for (const property of registeredProperties(type)) {
      // What a Header does on scroll and a Menu's own places have tests of their own, and so has a Dropdown.
      if (/^(?:scroll|small|menu)-/.test(property.id)) continue;
      for (const scope of property.devices === 'all' ? ['all'] : ['desktop', 'tablet', 'mobile']) {
        if (random() > (scope === 'desktop' || scope === 'all' ? 0.5 : 0.2)) continue;
        const followed = (id) => ['mobile', 'tablet', 'desktop'].slice(['mobile', 'tablet', 'desktop'].indexOf(scope)).map((each) => settings[each]?.[id]).find(Boolean) ?? null;
        const codes = allowedPropertyChoices(elementRegistration, type, property.id, followed).map(({ code }) => code);
        if (property.addedColours) codes.push('added-brand', 'added-gone');
        const unit = property.units && pick(property.units);
        const code = unit ? `${10 + Math.floor(random() * 80)}${unit}` : pick(codes);
        // Hidden ones are few, or nothing would be left to measure.
        if (code && !(code === 'hide' && random() > 0.2)) (settings[scope] ??= {})[property.id] = code;
      }
    }
    const content = type === 'text' ? { kind: 'static', text: pick(['Dive courses', 'Two\nlines', 'A longer line of words that has to wrap somewhere on a small screen']) }
      : type === 'image' ? { kind: 'static', image: { src: 'https://example.test/picture.jpg', alt: 'A reef' } } : undefined;
    const children = depth && type === 'div' ? Array.from({ length: 1 + Math.floor(random() * 3) }, () => element(pick(registeredElement(type).children.filter((each) => each !== 'menu' && each !== 'dropdown' && (depth > 1 || each !== 'div'))), depth - 1)) : [];
    return { id: `el-${String.fromCharCode(97 + number % 26, 97 + Math.floor(number / 26))}${'a'.repeat(14)}`, type, ...(content ? { content } : {}),
      ...(random() > 0.7 ? { link: '/page' } : {}), settings, children };
  };
  // Every other one has two Main wrappers.
  const roots = Array.from({ length: 1 + seed % 2 }, () => ({ ...element('div', 3), link: undefined }));
  return { schema: 'wex-template-configuration@2', id: 'header', kind: 'header', roots };
}

/** @param {string} src @param {number} width @param {(page: Document) => unknown} ready */
async function open(src, width, ready) {
  const frame = document.createElement('iframe');
  frame.style.cssText = `position: fixed; inset: 0 auto auto 0; z-index: 9999; inline-size: ${width}px; block-size: 900px; border: 0; background: white;`;
  frame.src = src;
  document.body.append(frame);
  await new Promise((resolve) => { frame.onload = resolve; });
  const page = /** @type {Document} */ (frame.contentDocument);
  for (let tries = 0; !ready(page); tries += 1) { if (tries > 80) throw new Error(`${src} did not open`); await wait(50); }
  await page.fonts.ready;
  return { frame, page };
}

/** @param {unknown} template @param {boolean} [stay] leaves the editor open @param {unknown} [profile] the business's Foundation, null for none */
export async function compare(template, stay = false, profile = businessFoundationTestSnapshot()) {
  const templates = createTestTemplateAdapter(sessionStorage, { website: true });
  await templates.save(template);
  await templates.publish(template, await templateForWebsite(template));
  for (const key of ['', '-published', '-website']) sessionStorage.setItem(`wex-fixture-foundation-profile${key}`, 'null');
  if (profile) {
    const foundation = createTestFoundationProfileAdapter(sessionStorage, { website: true });
    await foundation.save(profile);
    await foundation.publish(profile, await foundationForWebsite(profile));
  }
  const button = (page, name) => [...page.querySelectorAll('button')].find((each) => each.textContent.trim() === name || each.getAttribute('aria-label') === name);
  const { frame, page } = await open('fixture.html', 1500, (each) => button(each, 'Templates'));
  button(page, 'Templates').click(); await wait(250);
  button(page, 'Edit Header template').click(); await wait(500);
  button(page, 'Preview').click(); await wait(250);
  // The cards' pictures are drawn as the canvas is, so only the open editor counts.
  const form = page.querySelector('[data-admin-template-editor]:not([hidden])');
  const result = { compared: 0, differences: [] };
  for (const device of ['desktop', 'tablet', 'mobile']) {
    page.querySelector(`[data-template-device-for="${device}"]`).click(); await wait(200);
    const from = form.getBoundingClientRect();
    const site = await open('website.html', form.getBoundingClientRect().width, (each) => each.querySelector('[data-wex-template]'));
    // A picture is as large as its description until it has loaded or failed.
    for (let tries = 0; [page, site.page].some((each) => [...each.images].some((image) => !image.complete)) && tries < 80; tries += 1) await wait(50);
    const to = site.page.body.getBoundingClientRect();
    const pair = (mine, theirs, name) => {
      result.compared += 1;
      if (!mine) { result.differences.push([device, name, 'not in the editor']); return; }
      const [a, b] = [frame.contentWindow.getComputedStyle(mine), site.frame.contentWindow.getComputedStyle(theirs)];
      // Where the auto margins of an item in a grid come out as 0, its place still says whether it is the same.
      for (const style of STYLES) if (!(style === 'margin' && theirs.dataset.wexTemplate) && a.getPropertyValue(style) !== b.getPropertyValue(style)) result.differences.push([device, name, style, a.getPropertyValue(style), b.getPropertyValue(style)]);
      const [x, y] = [mine.getBoundingClientRect(), theirs.getBoundingClientRect()];
      const apart = [x.x - from.x - y.x + to.x, x.y - from.y - y.y + to.y, x.width - y.width, x.height - y.height].map((each) => Math.round(each * 10) / 10);
      // One that is hidden, or in one that is, has no place in either.
      if (apart.some(Boolean) && (mine.checkVisibility() || theirs.checkVisibility())) result.differences.push([device, name, 'place', ...apart]);
    };
    for (const theirs of site.page.querySelectorAll('[data-wex-id]')) {
      const id = theirs.dataset.wexId;
      const mine = form.querySelector(`[data-field-name="${id}"]`);
      pair(mine, theirs, `${theirs.dataset.wexType ?? 'wrapper'} ${id.slice(3, 9)}`);
      for (const [editor, website] of INNER) {
        const inner = theirs.querySelector(`:scope > ${website}`);
        if (inner) pair(mine?.querySelector(`:scope > ${editor}`), inner, `${theirs.dataset.wexType} ${website}`);
      }
    }
    site.frame.remove();
  }
  if (!stay) frame.remove();
  return result;
}

/** The test Header without its empty Text, for which Preview shows the editor's sample words and a website nothing. */
export function compareHeader(profile = businessFoundationTestSnapshot()) {
  const template = headerTemplateTestSnapshot();
  template.roots[0].children = template.roots[0].children.filter(({ id }) => !id.startsWith('el-empty'));
  return compare(template, false, profile);
}

/** @param {number} count @param {number} first @param {unknown} [profile] */
export async function compareTemplates(count, first, profile = businessFoundationTestSnapshot()) {
  const results = [];
  for (let seed = first; seed < first + count; seed += 1) results.push({ seed, ...await compare(randomTemplate(seed), false, profile) });
  return results;
}
