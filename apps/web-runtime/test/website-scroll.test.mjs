import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import { unregisteredInTemplate, WexWebsitePartSchema } from '@weerax/schemas';
import { websiteScript } from '../scripts/website-script.mjs';
import { elementRegistration, registeredSections } from '../src/admin-station-element-registration.js';
import { needsPage } from '../src/admin-station-template-page.js';
import { publishTemplate, WEBSITE_LACKS } from '../src/admin-station-website-parts.js';
import { drawTemplate, renderTemplate } from '../src/website/render-template.js';
import { scrollHeaders } from '../src/website/website-scroll.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { headerTemplateTestSnapshot, menuTemplateTestSnapshot, scrollTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');

test('a Header\'s settings on scroll start off, each needs the one before it, and Round also serves elements', () => {
  const scroll = registeredSections('div', 'advanced').filter(({ on }) => on === 'header');
  assert.deepEqual(scroll.map(({ title, properties }) => [title, ...properties.map(({ name }) => name)]), [
    ['On scroll', 'Stay on screen', 'Shrink', 'Move to the bottom', 'Hide at the footer'], ['When shrunk', 'Background', 'Radius', 'Shadow', 'Side padding'],
  ]);
  for (const { base, devices } of scroll[0].properties) assert.deepEqual([base, devices], ['off', 'all']);
  assert.deepEqual(scroll[0].properties.map(({ needs }) => needs?.id), [undefined, 'scroll-stay', 'scroll-stay', 'scroll-stay']);
  assert.ok(scroll[1].properties.every(({ needs, devices }) => needs.id === 'scroll-shrink' && devices === 'follow'));
  assert.deepEqual(elementRegistration.properties.filter(({ choices }) => choices.some(({ code }) => code === 'round')).map(({ id }) => id), ['radius', 'small-radius']);
  const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');
  assert.equal(css.match(/^\[data-wex-template\]\[data-wex-small\]\[data-wex-\w+-small-padding="24"\] \{ padding-inline: var\(--wex-space-24\); \}$/gm)?.length, 3);
  for (const type of ['div', 'text', 'image', 'icon', 'dropdown']) assert.ok(registeredSections(type, 'advanced').some(({ on, title }) => on === 'menu-entry' && title === 'In the menu'), type);
});

test('the Menu of a Header that shrinks is written as a row and as a panel, each identity and panel once', async () => {
  const template = scrollTemplateTestSnapshot();
  assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
  const { part } = await templateForWebsite(template);
  assert.equal(WexWebsitePartSchema.safeParse(part).success, true);
  const { html, css: own } = renderTemplate(template);
  assert.equal(renderTemplate(scrollTemplateTestSnapshot()).html, html);
  assert.match(html, /<header data-wex-template="header" data-wex-id="[^"]+" data-wex-scroll-stay data-wex-scroll-shrink data-wex-scroll-bottom data-wex-scroll-hide /);
  assert.match(html, /<nav data-wex-menus data-wex-tablet-menu-as="both" data-wex-mobile-menu-as="button">/);
  const [behind, row] = html.split('data-wex-menu-row');
  // Every entry is in both, so that each device shows its own.
  for (const half of [behind, row]) for (const words of ['Courses', 'All courses', 'Contact']) assert.ok(half.includes(`>${words}<`), words);
  // The row looks as on Desktop also on Tablet, and the panel as on Tablet also on Desktop.
  assert.match(row, /data-wex-type="menu"[^>]*data-wex-tablet-direction="row"/);
  assert.match(behind, /popover[^>]*data-wex-type="menu"[^>]*data-wex-desktop-direction="column"/);
  assert.match(row, /data-wex-desktop-menu-place="button"/);
  assert.match(behind, /data-wex-menu-plus/);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(ids).size, 3);
  assert.match(own, /--wex-template-added-small-background: var\(--wex-business-added-brand\)/);
  assert.doesNotMatch(html, /<script|style=|on\w+="/);
});

test('what does nothing is not on the page: no scroll without Stay on screen, none outside a Main wrapper, and other Headers are as before', () => {
  const off = scrollTemplateTestSnapshot();
  delete off.roots[0].settings.all['scroll-stay'];
  assert.doesNotMatch(renderTemplate(off).html, /data-wex-scroll-|-small-/);
  const inside = menuTemplateTestSnapshot();
  inside.roots[0].children.push({ id: 'el-innerdivaaaaaaaa', type: 'div', settings: { all: { 'scroll-stay': 'on' }, desktop: { 'menu-place': 'button' } }, children: [] });
  assert.doesNotMatch(renderTemplate(inside).html, /data-wex-scroll-|menu-place|data-wex-menus/);
  assert.deepEqual([headerTemplateTestSnapshot(), menuTemplateTestSnapshot(), scrollTemplateTestSnapshot()].map(needsPage), [false, false, true]);
  // An empty Text is marked for Preview only.
  assert.match(JSON.stringify(drawTemplate(headerTemplateTestSnapshot(), { standIns: true })), /data-wex-stand-in/);
  assert.doesNotMatch(JSON.stringify(drawTemplate(headerTemplateTestSnapshot())), /data-wex-stand-in/);
});

test('a website that does not load the script is sent no such Header, and Publish says why', async () => {
  const sent = [];
  const adapter = (websiteDraws) => ({ website: async () => [], websiteDraws, publish: async (...all) => { sent.push(all); return { persisted: true, revision: 1 }; } });
  await assert.rejects(publishTemplate(adapter(['menus']), scrollTemplateTestSnapshot()), { message: 'website-lacks-scroll' });
  assert.equal(sent.length, 0);
  assert.match(WEBSITE_LACKS['website-lacks-scroll'], /not published.*cannot show a Header that stays on screen yet/);
  await publishTemplate(adapter(['menus', 'scroll']), scrollTemplateTestSnapshot());
  assert.equal(sent.length, 1);
});

test('the script of a release is the source as one closed file, and the website CSS has every state it sets', () => {
  const script = websiteScript();
  assert.doesNotThrow(() => new vm.Script(script));
  assert.doesNotMatch(script, /^\s*(?:import|export) |eval|innerHTML|fetch|localStorage|cookie/m);
  for (const state of ['fixed', 'small', 'bottom', 'away']) assert.ok(css.includes(`[data-wex-${state}]`), state);
  for (const [, half] of css.matchAll(/\[data-wex-small\]\[data-wex-tablet-small-(background|radius|shadow)/g)) assert.ok(half);
  assert.match(css, /prefers-reduced-motion/);
});

/** A window with one Header of 88 and a footer, as far as the script asks. */
function page({ does = ['stay', 'shrink', 'bottom', 'hide'], footerAt = 3000, still = true } = {}) {
  const marks = new Set([...does.map((name) => `data-wex-scroll-${name}`)]);
  const listeners = {};
  let focused = null;
  const view = { innerWidth: 1200, innerHeight: 800, scrollY: 0, matchMedia: () => ({ matches: still }), getComputedStyle: () => ({ translate: '0px -40px', getPropertyValue: () => '' }),
    requestAnimationFrame: (run) => { run(); return 0; }, cancelAnimationFrame: () => {}, addEventListener: (name, run) => { listeners[name] = run; }, removeEventListener: (name) => { delete listeners[name]; } };
  const rect = (top) => ({ top, bottom: top + 88, width: 1200, height: 88 });
  const space = { style: {}, on: false, offsetHeight: 88, setAttribute() {}, remove() { space.on = false; }, getBoundingClientRect: () => rect(-view.scrollY) };
  const moves = [];
  const bar = { offsetHeight: 88, animate: (frames, { duration }) => { const move = { path: frames.map(({ translate }) => translate).join(' > '), duration, cancel() {} }; moves.push(move); return move; }, hasAttribute: (name) => marks.has(name), toggleAttribute: (name, on) => { if (on) marks.add(name); else marks.delete(name); }, after: () => { space.on = true; },
    closest: () => null, querySelector: () => focused, querySelectorAll: () => [], getBoundingClientRect: () => rect(marks.has('data-wex-fixed') ? 16 : -view.scrollY) };
  const footer = { getBoundingClientRect: () => ({ top: footerAt - view.scrollY }) };
  view.document = { createElement: () => space, querySelector: () => null, querySelectorAll: (selector) => (selector === 'footer' ? [footer] : [bar]) };
  const stop = scrollHeaders(view);
  const states = () => ['fixed', 'small', 'bottom', 'away'].filter((name) => marks.has(`data-wex-${name}`)).join(' ');
  return { to: (y) => { view.scrollY = y; listeners.scroll(); return states(); }, focus: (on) => { focused = on; }, states, stop, space, listeners, moves };
}

test('it goes away with the page, is a bar once well past its own end, moves to the bottom at 440 and back at 360, comes up when the footer is in view and hides where it meets it', () => {
  const { to, focus, states, stop, space, listeners } = page();
  // 88 high: the bar comes at 228, and leaves at 188.
  assert.deepEqual([0, 88, 228, 229, 189, 188, 229, 440, 441, 400, 359, 441].map(to),
    ['', '', '', 'fixed small', 'fixed small', '', 'fixed small', 'fixed small', 'fixed small bottom', 'fixed small bottom', 'fixed small', 'fixed small bottom']);
  // Its place on the page stays as high as it was.
  assert.deepEqual([space.on, space.style.blockSize], [true, '88px']);
  assert.deepEqual([2200, 2201, 2895, 2896, 2895].map(to), ['fixed small bottom', 'fixed small', 'fixed small', 'fixed small away', 'fixed small']);
  focus({});
  assert.equal(to(2950), 'fixed small');
  stop();
  assert.deepEqual([states(), space.on, Object.keys(listeners)], ['', false, []]);
});

test('each does only what is on: staying alone keeps the whole bar at the top, from where the page would take it away', () => {
  const { to } = page({ does: ['stay'] });
  assert.deepEqual([0, 1, 600, 2950, 0].map(to), ['', 'fixed', 'fixed', 'fixed', '']);
});

test('the bar comes in slowly from outside the window and leaves before the Header is back; it never changes its shape in sight', () => {
  const { to, states, moves } = page({ still: false });
  const last = () => moves.at(-1);
  to(300);
  assert.deepEqual([states(), last().path, last().duration], ['fixed small', '0 -104px > 0 0', 900]);
  // Wanted at the bottom while still on its way in: out from where it is, and in there.
  to(500);
  assert.deepEqual([states(), last().path, last().duration], ['fixed small', '0px -40px > 0 -104px', 260]);
  to(520);
  assert.equal(moves.length, 2);
  last().onfinish();
  assert.deepEqual([states(), last().path, moves.length], ['fixed small bottom', '0 784px > 0 0', 3]);
  last().onfinish();
  to(180);
  assert.deepEqual([states(), moves.length], ['fixed small bottom', 4]);
  last().onfinish();
  assert.equal(states(), '');
  // Scrolled back faster than it leaves: the Header is there at once.
  to(300); last().onfinish(); to(180);
  assert.equal(states(), 'fixed small');
  assert.equal(to(80), '');
});

test('what a Header holds can be left out of the bar: a mark that only the shrunk bar has a rule for, never in a Menu or without Shrink', () => {
  const shown = (change = () => {}) => {
    const template = scrollTemplateTestSnapshot();
    const [root] = template.roots;
    root.children.push({ id: 'el-lettersaaaaaaaaa', type: 'text', content: { kind: 'static', text: 'Letters' }, settings: { all: { 'small-show': 'off' } }, children: [] });
    change(root);
    assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
    return renderTemplate(template).html;
  };
  assert.match(shown(), /data-wex-id="el-lettersaaaaaaaaa" data-wex-small-hide /);
  for (const change of [(root) => { delete root.settings.all['scroll-shrink']; }, (root) => { root.children.at(-1).settings.all['small-show'] = 'on'; }, (root) => { root.children[0].children.push(root.children.pop()); }]) {
    assert.doesNotMatch(shown(change), /small-hide/);
  }
  assert.match(css, /\[data-wex-small\] \[data-wex-element\]\[data-wex-id\]\[data-wex-small-hide\] \{ display: none; \}/);
  for (const [type, has] of [['div', true], ['text', true], ['image', true], ['icon', true], ['dropdown', true], ['menu', false]]) {
    assert.equal(registeredSections(type, 'advanced').some(({ on }) => on === 'shrunk'), has, type);
  }
});

test('scuba\'s menu button is after Book Now at the top of the page, and first once the Header has shrunk', () => {
  const template = JSON.parse(readFileSync(new URL('../../../kits/scuba/templates/header.saved.json', import.meta.url), 'utf8'));
  const { children } = template.roots[0];
  assert.deepEqual(children.map(({ settings }) => settings.desktop?.order ?? settings.tablet?.order ?? settings.mobile?.order ?? null), [null, 'last', null]);
  const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-wex-small\] \[data-wex-menus\] > \[data-wex-menu\]\[data-wex-menu-behind\] \{ order: -1; \}/);
});

test('an entry may be in the row and behind the button; Order places the button beside a row and the row stays', () => {
  const template = JSON.parse(readFileSync(new URL('../../../kits/scuba/templates/header.saved.json', import.meta.url), 'utf8'));
  const menu = template.roots[0].children.find(({ type }) => type === 'menu');
  assert.deepEqual([menu.settings.desktop['menu-as'], menu.settings.tablet['menu-as']], ['both', 'button']);
  assert.deepEqual(menu.children.map(({ settings }) => settings.desktop['menu-place']), ['both', 'both', 'both', 'both', 'more', 'more']);
  assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
  const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');
  for (const device of ['desktop', 'tablet', 'mobile']) {
    const has = (rule) => assert.ok(css.includes(rule.replaceAll('DEVICE', device)), `${device}: ${rule}`);
    // In the row at the top of the page, and only behind the button once shrunk.
    has('> [data-wex-element]:is([data-wex-DEVICE-menu-place="button"], [data-wex-DEVICE-menu-place="more"]) { display: none; }');
    has('[data-wex-small] [data-wex-menus]:not([data-wex-DEVICE-menu-as="button"]) > [data-wex-menu-row] > [data-wex-element] > [data-wex-element][data-wex-DEVICE-menu-place="both"] { display: none; }');
    has('[data-wex-menu-behind]:not([data-wex-DEVICE-order="last"]) { order: -1; }');
    has('[data-wex-menus][data-wex-DEVICE-menu-as="both"] > [data-wex-menu][data-wex-menu-row] { order: 0; }');
  }
});

test('a section menu that opens only in More is plain words in the row, and its pages are still in More', async () => {
  const template = JSON.parse(readFileSync(new URL('../../../kits/scuba/templates/header.saved.json', import.meta.url), 'utf8'));
  const menu = template.roots[0].children.find(({ type }) => type === 'menu');
  for (const each of menu.children) if (each.type === 'dropdown') each.settings.all['dropdown-opens'] = 'more';
  const halves = () => renderTemplate(template).html.split('data-wex-menu-row');
  const [behind, row] = halves();
  assert.doesNotMatch(row, /popover|<details|Wonder Reef/);
  assert.match(row, />Certified Dives<\/span><\/span><\/span><\/div>/);
  // Introductory Scuba is one experience: nothing is under it.
  assert.deepEqual(menu.children.filter(({ type }) => type === 'dropdown').map(({ label }) => label), ['Certified Dives', 'PADI Courses']);
  assert.equal(behind.match(/data-wex-full-group(?!s)/g)?.length, 4);
  assert.match(behind.split('data-wex-full-groups')[1], />Wonder Reef</);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  menu.children[2].link = '/certified';
  assert.match(halves()[1], /<a data-wex-element data-wex-type="dropdown"[^>]* href="\/certified"/);
  // Without More they open as before, so that no page is lost.
  delete menu.settings.all['menu-more'];
  assert.match(halves()[1], /popovertarget/);
});
