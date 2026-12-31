import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { unregisteredInTemplate, WexWebsitePartSchema } from '@weerax/schemas';
import { elementRegistration, registeredElement, registeredSections } from '../src/admin-station-element-registration.js';
import { needsPage } from '../src/admin-station-template-page.js';
import { publishTemplate, WEBSITE_LACKS } from '../src/admin-station-website-parts.js';
import { renderTemplate } from '../src/website/render-template.js';
import { fullMenus } from '../src/website/website-full-menu.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { fullMenuTemplateTestSnapshot, menuTemplateTestSnapshot, scrollTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');

test('the settings: a full screen menu is off at first and its highlight needs it, and a Dropdown may stand in a Div, never in another', () => {
  const full = registeredSections('menu', 'settings').find(({ title }) => title === 'Full screen');
  assert.deepEqual(full.properties.map(({ name, base, needs }) => [name, base, needs?.id]), [['Full screen menu', 'off', undefined], ['Button opens', 'behind', 'menu-more'], ['Highlight', undefined, 'menu-more'], ['Intro pages', undefined, 'menu-more'], ['Other pages', undefined, 'menu-more'], ['Other is called', 'other', 'menu-more'], ['Behind button', undefined, 'menu-more'], ['Picture hover', 'none', 'menu-behind']]);
  assert.deepEqual(registeredSections('dropdown', 'settings').flatMap(({ properties }) => properties).map(({ choices }) => choices.map(({ name }) => name)), [['Whole entry', 'Arrow only', 'Only in More', 'Below the Header']]);
  assert.ok(registeredElement('div').children.includes('dropdown'));
  const template = fullMenuTemplateTestSnapshot();
  assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
  const split = template.roots[0].children.at(-1);
  split.children[1].children.push({ id: 'el-innerdivaaaaaaaa', type: 'div', settings: {}, children: [menuTemplateTestSnapshot().roots[0].children[0].children[0]] });
  assert.match(unregisteredInTemplate(template, elementRegistration).join(), /dropdown is inside another one/);
});

test('a split button is a link and beside it the button of its panel, and without a link or an icon at its end it is still safe', () => {
  const { html } = renderTemplate(fullMenuTemplateTestSnapshot());
  assert.match(html, /<a [^>]*data-wex-split-main href="\/book">.*?Book now.*?<\/a><button type="button" popovertarget="wex-el-splitpanelaaaaaa" aria-label="Book now: more choices"/);
  // Its box has no padding: the link and the button have it, up to the line between them.
  assert.doesNotMatch(/<div [^>]*data-wex-split-entry>/.exec(html)[0], /padding/);
  const plain = fullMenuTemplateTestSnapshot();
  delete plain.roots[0].children.at(-1).link;
  assert.match(renderTemplate(plain).html, /<span [^>]*data-wex-split-main>/);
  const whole = fullMenuTemplateTestSnapshot();
  whole.roots[0].children.at(-1).children[0].children.pop();
  assert.doesNotMatch(renderTemplate(whole).html, /data-wex-split|href="\/book"/);
});

test('the full screen menu has a group for each Dropdown and one for the rest, in one part with each panel once', async () => {
  const template = fullMenuTemplateTestSnapshot();
  const { part } = await templateForWebsite(template);
  assert.equal(WexWebsitePartSchema.safeParse(part).success, true);
  const { html, css: own } = renderTemplate(template);
  const full = html.slice(html.indexOf('data-wex-full '), html.indexOf('data-wex-menu-row'));
  assert.deepEqual([...full.matchAll(/data-wex-full-head>.*?data-wex-words>([^<]+)</g)].map(([, words]) => words), ['Courses', 'Other']);
  for (const words of ['All courses', 'Contact']) assert.ok(full.includes(`>${words}<`), words);
  assert.match(html, /data-wex-menu-more><button type="button" popovertarget="(wex-el-[a-z2-7]{16})"[^>]*>.*?>More</);
  assert.match(html, /data-wex-desktop-menu-place="more"/);
  assert.match(own, /--wex-template-added-full: var\(--wex-business-added-brand\)/);
  assert.doesNotMatch(html, /<script|style=|on\w+="/);
  // Without it an entry only in More is behind the button, never lost.
  const off = fullMenuTemplateTestSnapshot();
  delete off.roots[0].children[0].settings.all['menu-more'];
  assert.doesNotMatch(renderTemplate(off).html, /data-wex-full|menu-place="more"|full-color/);
  assert.match(renderTemplate(off).html, /data-wex-desktop-menu-place="button"/);
});

test('it is previewed as a page, and a website without the script is not sent it', async () => {
  const template = fullMenuTemplateTestSnapshot();
  for (const name of Object.keys(template.roots[0].settings.all)) if (name.startsWith('scroll-')) delete template.roots[0].settings.all[name];
  assert.equal(needsPage(template), true);
  const adapter = (websiteDraws) => ({ website: async () => [], websiteDraws, publish: async () => ({ persisted: true, revision: 1 }) });
  await assert.rejects(publishTemplate(adapter(['menus']), template), { message: 'website-lacks-full-menu' });
  assert.match(WEBSITE_LACKS['website-lacks-full-menu'], /not published.*full screen menu yet/);
  await publishTemplate(adapter(['menus', 'scroll']), template);
  // A Dropdown outside a Menu is a menu too.
  const alone = { ...scrollTemplateTestSnapshot(), roots: [{ id: 'el-wrapperaaaaaaaaa', type: 'div', settings: {}, children: [template.roots[0].children.at(-1)] }] };
  await assert.rejects(publishTemplate(adapter([]), alone), { message: 'website-lacks-menus' });
});

test('the website CSS shows More only once the script is ready, and says where groups move', () => {
  assert.match(css, /\[data-wex-menu-more\] \{ display: none; \}\n\[data-wex-full-ready\] \[data-wex-menu-more\] \{ display: block; \}/);
  assert.equal(css.match(/--wex-template-full-moves: 1/g).length, 2);
  assert.match(css, /\[data-wex-full\]\[data-wex-mobile-full-color\^="added-"\] \{ --wex-template-full-color: var\(--wex-template-added-full/);
});

/** The least of an element that the script asks for. */
class Fake {
  constructor(name = '', attributes = {}) { this.name = name; this.marks = new Map(Object.entries(attributes)); this.children = []; this.on = {}; this.open = false; this.scrollTop = 0; this.clientHeight = 100; this.scrollHeight = 900; this.height = 20; this.top = 0; }
  get childNodes() { return this.children; }
  getAttribute(name) { return this.marks.get(name) ?? null; }
  setAttribute(name, value) { this.marks.set(name, value); }
  hasAttribute(name) { return this.marks.has(name); }
  removeAttribute(name) { this.marks.delete(name); }
  append(...all) { for (const each of all) { each.parent?.children.splice(each.parent.children.indexOf(each), 1); each.parent = this; this.children.push(each); } }
  prepend(each) { this.children.splice(this.children.indexOf(each), 1); this.children.unshift(each); }
  remove() { this.parent?.children.splice(this.parent.children.indexOf(this), 1); }
  addEventListener(name, run) { this.on[name] = run; }
  removeEventListener(name) { delete this.on[name]; }
  cloneNode() { return new Fake(this.name); }
  getClientRects() { return [1]; }
  getBoundingClientRect() { return { top: this.top, bottom: this.top + this.height, height: this.height }; }
  scrollTo({ top }) { if (top !== undefined) this.scrollTop = top; }
  scrollBy({ top }) { this.wentBy = top; }
  contains(other) { return other === this || this.children.some((each) => each.contains(other)); }
  focus() {}
  showPopover() {}
  hidePopover() { this.hidden = true; }
}

function menu(moves) {
  const [full, menus, bar, holder, cross] = ['full', 'menus', 'bar', 'holder', 'cross'].map((name) => new Fake(name));
  const groups = ['One', 'Two', 'Three'].map((name) => {
    const group = new Fake(name);
    const head = new Fake('head');
    head.append(new Fake(name), new Fake('icon', { 'data-wex-type': 'icon' }));
    group.querySelector = () => head;
    return group;
  });
  holder.append(...groups);
  const parts = { '[data-wex-full-tabs]': bar, '[data-wex-full-groups]': holder, '[data-wex-full-close]': cross };
  Object.assign(full, { closest: () => menus, querySelector: (selector) => parts[selector], querySelectorAll: () => groups });
  menus.querySelectorAll = () => [];
  let now = 0;
  const view = { performance: { now: () => now }, matchMedia: () => ({ matches: true }), getComputedStyle: () => ({ getPropertyValue: () => (moves ? ' 1' : '') }),
    document: { createElement: () => new Fake('button'), querySelectorAll: () => [full] } };
  const stop = fullMenus(view);
  full.on.toggle({ newState: 'open' });
  return { full, menus, holder, groups, tabs: bar.children, stop, later: () => { now += 1000; },
    order: () => holder.children.map(({ name, open }) => `${name}${open ? '+' : ''}`).join(' '), chosen: () => bar.children.findIndex((tab) => tab.hasAttribute('aria-current')) };
}

test('on a small device a tab brings its group to the top and opens only it; scrolling keeps the order and marks what is read', () => {
  const { full, menus, holder, groups, tabs, order, chosen, later, stop } = menu(true);
  assert.deepEqual([order(), chosen(), menus.hasAttribute('data-wex-full-ready')], ['One+ Two Three', 0, true]);
  assert.deepEqual(tabs.map((tab) => tab.children.map(({ name }) => name).join()), ['One', 'Two', 'Three']);
  tabs[2].on.click();
  assert.deepEqual([order(), chosen()], ['Three+ One Two', 2]);
  // Opened by its own heading, a group stays where it is.
  groups[0].open = true;
  assert.equal(order(), 'Three+ One+ Two');
  [groups[2].top, groups[0].top, groups[1].top] = [-300, 10, 400];
  full.scrollTop = 200;
  full.on.scroll();
  assert.equal(chosen(), 2);
  later();
  full.on.scroll();
  assert.deepEqual([order(), chosen()], ['Three+ One+ Two', 0]);
  // Opened again it is as at first.
  full.on.toggle({ newState: 'open' });
  assert.deepEqual([order(), chosen()], ['One+ Two Three', 0]);
  stop();
  assert.deepEqual([tabs.length, menus.hasAttribute('data-wex-full-ready'), Object.keys(full.on), holder.children.length], [0, false, [], 3]);
});

test('a group has its line below it only while it is folded, the last one too, and nothing moves for it', () => {
  assert.match(css, /\[data-wex-full-group\] \{[^}]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-template-full-line\)/);
  assert.match(css, /\[data-wex-full-group\]\[open\] \{ border-block-end-color: transparent; \}/);
  assert.doesNotMatch(css, /\[data-wex-full-group\]:last-child/);
});

test('the menu button opens it at once where that is chosen, but not once the Header has shrunk', () => {
  const { full, menus, stop } = menu(false);
  let opened = 0;
  full.showPopover = () => { opened += 1; };
  const press = (marks) => {
    let held = false;
    const target = { closest: (selector) => (marks.includes(selector) ? target : null) };
    menus.on.click({ target, preventDefault: () => { held = true; } });
    return [held, opened];
  };
  assert.deepEqual(press([]), [false, 0]);
  assert.deepEqual(press(['[data-wex-menu-direct]', '[data-wex-small]']), [false, 0]);
  assert.deepEqual(press(['[data-wex-menu-direct]']), [true, 1]);
  stop();
  assert.equal(menus.on.click, undefined);
  // Only a Menu that has a full screen one, with that chosen, says so.
  const template = JSON.parse(readFileSync(new URL('../../../kits/scuba/templates/header.saved.json', import.meta.url), 'utf8'));
  const { all } = template.roots[0].children.find(({ type }) => type === 'menu').settings;
  assert.match(renderTemplate(template).html, /<button[^>]* data-wex-menu-direct/);
  all['menu-opens'] = 'behind';
  assert.doesNotMatch(renderTemplate(template).html, /data-wex-menu-direct/);
  Object.assign(all, { 'menu-opens': 'full', 'menu-more': 'off' });
  assert.doesNotMatch(renderTemplate(template).html, /data-wex-menu-direct/);
});

test('on a wide one all are open and stay in their order, and a tab goes to its group', () => {
  const { full, groups, tabs, order, chosen } = menu(false);
  assert.equal(order(), 'One+ Two+ Three+');
  full.height = 500;
  Object.assign(groups[1], { top: 450, height: 200 });
  tabs[1].on.click();
  assert.deepEqual([order(), chosen(), full.wentBy], ['One+ Two+ Three+', 1, 150]);
});

test('an opened group comes into sight: its end to the bottom, its heading under the tabs, or the first content of a high one to the middle', () => {
  const { full, holder, groups } = menu(true);
  // The tabs end at 20, and 60% of the screen from its bottom begins at 200.
  full.height = 500;
  const [, group] = groups;
  const head = group.querySelector();
  const content = new Fake('content');
  head.nextElementSibling = content;
  const press = (top, height) => {
    full.wentBy = 0;
    group.open = false;
    Object.assign(group, { top, height });
    content.top = top + 40;
    let held = false;
    holder.on.click({ target: head.children[0], preventDefault: () => { held = true; } });
    assert.deepEqual([held, group.open], [true, true]);
    return full.wentBy;
  };
  assert.equal(press(100, 300), 0);
  assert.equal(press(400, 300), 200);
  assert.equal(press(10, 300), -10);
  assert.equal(press(400, 900), 240);
  assert.equal(press(-100, 900), -260);
  assert.equal(press(60, 900), 0);
  // Folding it moves nothing, and neither does a press on what is in it.
  full.wentBy = 0;
  Object.assign(group, { top: 400 });
  holder.on.click({ target: head, preventDefault() {} });
  assert.deepEqual([group.open, full.wentBy], [false, 0]);
  holder.on.click({ target: content, preventDefault() { throw new Error('a link is held back'); } });
  assert.equal(group.open, false);
});

test('the first group is lit until the pointer moves, then the one it is on, and none once it leaves', () => {
  const { full, holder, groups, tabs, stop } = menu(false);
  const lit = () => groups.filter((group) => group.hasAttribute('data-wex-full-lit')).map(({ name }) => name).join();
  const at = (group, movementX = 0) => ({ movementX, movementY: 0, target: { closest: () => group } });
  assert.equal(lit(), 'One');
  // It came up under a pointer at rest.
  holder.on.pointerover(at(groups[1]));
  assert.equal(lit(), 'One');
  // A tab takes the light along.
  tabs[2].on.click();
  assert.equal(lit(), 'Three');
  holder.on.pointermove(at(groups[1], 3));
  assert.equal(lit(), 'Two');
  // Scrolling brings another group to the pointer.
  holder.on.pointerover(at(groups[0]));
  assert.equal(lit(), 'One');
  // The keyboard's group is never a dim one.
  holder.on.focusin(at(groups[2]));
  assert.equal(lit(), 'Three');
  holder.on.pointerleave();
  assert.equal(lit(), '');
  holder.on.focusin(at(groups[1]));
  tabs[1].on.click();
  assert.equal(lit(), '');
  full.on.toggle({ newState: 'open' });
  assert.equal(lit(), 'One');
  stop();
  assert.deepEqual([lit(), Object.keys(holder.on)], ['', []]);
});

test('only a mouse dims the groups that are not lit', () => {
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{\n {2}\[data-wex-full-groups\]:has\(> \[data-wex-full-lit\]\) > \[data-wex-full-group\]:not\(\[data-wex-full-lit\]\) \{ opacity: 0\.4; \}/);
});
