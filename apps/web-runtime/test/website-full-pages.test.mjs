import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { unregisteredInTemplate, WexWebsitePartSchema } from '@weerax/schemas';
import { elementRegistration, registeredSections } from '../src/admin-station-element-registration.js';
import { drawTemplate, renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const saved = () => JSON.parse(read('../../../kits/scuba/templates/header.saved.json'));
const panels = (template) => template.roots[0].children.find(({ type }) => type === 'menu').children.filter(({ type }) => type === 'dropdown').map(({ children }) => children[1]);

test('a Dropdown\'s Panel says how its pages stand in the full screen menu: a list, small pictures, large ones or beside the words', () => {
  const section = registeredSections('dropdown-panel', 'settings').find(({ title }) => title === 'Full screen menu');
  assert.deepEqual(section.properties.map(({ id, devices, choices }) => [id, devices, choices.map(({ name }) => name)]), [['panel-pages', 'all', ['List', 'Small pictures', 'Large pictures', 'Pictures beside words']]]);
});

test('only the group in the full screen menu is marked, and as a list it is written as before', async () => {
  const template = saved();
  assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
  const { html } = renderTemplate(template);
  assert.deepEqual([...html.matchAll(/data-wex-full-links data-wex-full-pages="(\w+)"/g)].map(([, size]) => size), ['large', 'large', 'small', 'side']);
  // Two more are the cards below the Header (ADR 0063).
  assert.equal(html.match(/data-wex-full-pages/g).length, 6);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  const listed = saved();
  for (const panel of panels(listed)) panel.settings.all['panel-pages'] = 'list';
  assert.equal(renderTemplate(listed).html, html.split('<details data-wex-element').map((part, at) => (at ? part.replace(/ data-wex-full-pages="\w+"/, '') : part)).join('<details data-wex-element'));
});

test('scuba\'s pages: two dives that wait for their photos, and the eight courses in their order, each with a drawing the kit has', () => {
  const [dives, courses] = panels(saved());
  const words = ({ children }) => children.filter(({ type }) => type === 'text').map(({ content }) => content.text);
  assert.deepEqual(dives.children.map((page) => words(page)[0]), ['Wonder Reef', 'Other Dive Locations']);
  assert.deepEqual(courses.children.map((page) => words(page)[0]), ['Scuba Diver', 'Open Water', 'Advanced Open Water', 'Advanced + Wonder Reef', 'Rescue Diver', 'Dive Master', 'Refresher', 'Dive Master Intern']);
  // Only the lengths that are known.
  assert.deepEqual(courses.children.map((page) => words(page)[1]), ['2 days', '3 days', undefined, undefined, undefined, '10 days', undefined, undefined]);
  for (const { children: [{ content }] } of courses.children) {
    const svg = read(`../public${new URL(content.image.src).pathname.replace('/WEXdesigns', '')}`);
    assert.ok(svg.length < 3100);
    assert.doesNotMatch(svg, /<script|<image|@import|url\(/);
    assert.match(svg, /prefers-reduced-motion:no-preference/);
  }
  // Without a photo there is a grey box in Preview, and nothing on a website.
  const marks = (options) => JSON.stringify(drawTemplate(saved(), options).root).match(/"data-wex-picture":true,"data-wex-stand-in":true/g)?.length ?? 0;
  assert.ok(marks({ standIns: true }) >= 2);
  assert.equal(marks(), 0);
});

/** The groups of the full screen menu, each from its heading on. */
const groupsOf = (html) => html.split('<div data-wex-full-groups>')[1].split('data-wex-full-group>').slice(1);
const wordsIn = (part) => [...part.matchAll(/data-wex-words>([^<]+)</g)].map(([, word]) => word);

test('what is before the first Dropdown is in Intro, and what is after it is in the last group, Other or Contact', () => {
  const groups = groupsOf(renderTemplate(saved()).html).map(wordsIn);
  assert.deepEqual(groups.map(([heading]) => heading), ['Diving and Snorkelling', 'Certified Dives', 'PADI Courses', 'Contact']);
  assert.deepEqual(groups[0], ['Diving and Snorkelling', 'Introductory Scuba', 'Snorkelling']);
  assert.deepEqual(groups[3].slice(0, 3), ['Contact', 'Private Charters', 'Contact']);
  // A Dropdown first: all that is not one is in the last, called Other when nothing is chosen.
  const other = saved();
  const menu = other.roots[0].children.find(({ type }) => type === 'menu');
  menu.children.push(...menu.children.splice(0, 2));
  delete menu.settings.all['menu-other-name'];
  assert.deepEqual(groupsOf(renderTemplate(other).html).map((part) => wordsIn(part)[0]), ['Certified Dives', 'PADI Courses', 'Other']);
});

test('the entries of Intro are pages too: each with a photo of its own there, and its drawing behind the button', () => {
  const template = saved();
  const menu = template.roots[0].children.find(({ type }) => type === 'menu');
  const pages = menu.children.slice(0, 2);
  const photo = (at) => pages[at].children.filter(({ type }) => type === 'image').at(-1);
  pages.forEach((page, at) => {
    assert.equal(page.children.filter(({ type }) => type === 'image').length, 2);
    photo(at).content = { kind: 'static', image: { src: `https://example.com/photo-${at}.jpg`, alt: '' } };
  });
  const firstOf = (html) => groupsOf(html)[0];
  const { html } = renderTemplate(template);
  const sources = (part) => [...part.matchAll(/<img[^>]* src="([^"]+)"/g)].map(([, src]) => src);
  assert.deepEqual(sources(firstOf(html)), ['https://example.com/photo-0.jpg', 'https://example.com/photo-1.jpg']);
  // Nowhere else.
  assert.equal(html.match(/photo-0\.jpg/g).length, 1);
  assert.equal(html.match(/try-scuba\.svg/g).length, 1);
  // With one picture, that one is in both.
  for (const page of pages) page.children = page.children.filter((each, at) => at !== 1);
  assert.deepEqual(sources(firstOf(renderTemplate(template).html)).map((src) => src.split('/').at(-1)), ['try-scuba.svg', 'snorkel.svg']);
  // As a list they have none.
  menu.settings.all['menu-intro-pages'] = 'list';
  assert.deepEqual(sources(firstOf(renderTemplate(template).html)), []);
});

test('four beside one another and two large ones, and on a phone one under the other', () => {
  const css = read('../src/website/wex-website.generated.css');
  const rule = /\[data-wex-full-links\]\[data-wex-full-pages\] \{ grid-template-columns: ([^;]+);/g;
  assert.deepEqual([...css.matchAll(rule)].map(([, columns]) => columns), ['repeat(4, minmax(0, 1fr))', 'minmax(0, 1fr)']);
  assert.match(css, /\[data-wex-full-links\]:is\(\[data-wex-full-pages="large"\], \[data-wex-full-pages="side"\]\) \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
});

test('on a phone a large picture is before its words too, and scuba\'s are as big as those of Contact', () => {
  const phone = read('../src/website/website-full-pages.css').split('/* after */')[1];
  assert.match(phone, /\[data-wex-full-pages="large"\][^{]*:has\(> \[data-wex-type="image"\]\) \{ grid-template-columns: fit-content\(40%\) minmax\(0, 1fr\)/);
  const menu = saved().roots[0].children.find(({ type }) => type === 'menu').children;
  const [dives] = panels(saved());
  const pictures = [...menu.slice(0, 2), ...dives.children].map(({ children }) => children.filter(({ type }) => type === 'image').at(-1).settings.mobile);
  assert.deepEqual(pictures, Array(4).fill({ 'image-width': '96px', shape: '1-1' }));
  assert.deepEqual(menu.slice(-2).map(({ children: [{ settings }] }) => [settings.desktop['image-width'], settings.desktop.shape]), Array(2).fill(['96px', '1-1']));
});
