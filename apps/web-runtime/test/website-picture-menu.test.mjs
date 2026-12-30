import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

import { WexWebsitePartSchema } from '@weerax/schemas';
import { drawTemplate, renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { fullMenuTemplateTestSnapshot, pictureMenuTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const cardsOf = (html) => html.slice(html.indexOf('<div data-wex-cards'), html.indexOf('<div data-wex-menu-more'));

test('each entry is its picture over its words, as one link, and a picture is nowhere else', async () => {
  const template = pictureMenuTemplateTestSnapshot();
  const { part } = await templateForWebsite(template);
  assert.equal(WexWebsitePartSchema.safeParse(part).success, true);
  const { html } = renderTemplate(template);
  const cards = cardsOf(html);
  assert.deepEqual([...cards.matchAll(/<a data-wex-element data-wex-card href="([^"]+)".*?<img [^>]*src="([^"]+)".*?data-wex-words>([^<]+)</g)].map(([, ...held]) => held),
    [['/courses', 'https://example.com/picone.svg', 'Courses'], ['/snorkel', 'https://example.com/pictwo.svg', 'Snorkel']]);
  assert.equal([...html.matchAll(/<img /g)].length, [...cards.matchAll(/<img /g)].length);
  // No arrow, no panel and no link in a link.
  assert.doesNotMatch(cards, /<svg|popover|<details|<a [^>]*>(?:(?!<\/a>).)*<a /);
  // The one only in More is marked so, and More is an arrow after them, with its word for who cannot see it.
  assert.match(cards, /data-wex-card[^>]*data-wex-desktop-menu-place="more"/);
  const more = html.slice(html.indexOf('data-wex-menu-more>'), html.indexOf('data-wex-full '));
  assert.match(more, /^data-wex-menu-more><button type="button" popovertarget="[^"]+" data-wex-more-arrow aria-label="More">.*<svg/);
  assert.doesNotMatch(more, /data-wex-words/);
  // The list stays beside them, for a page without the script, with the Dropdown's own panel.
  assert.match(html.slice(html.indexOf('data-wex-menu-behind'), html.indexOf('data-wex-cards')), /All courses/);
  const { values } = drawTemplate(template);
  assert.equal(new Set(values.map(({ device, element }) => `${device} ${element}`)).size, values.length);
});

test('the panel has no background of its own: the words have it, in the colour chosen for the Menu', () => {
  const css = read('../src/website/wex-website.generated.css');
  assert.match(css, /\[data-wex-full-ready\] [^{]*:has\(> \[data-wex-cards\]\) \{ border-color: transparent; background: transparent; box-shadow: none; \}/);
  assert.match(css, /\[data-wex-card\] > [^{]*\{[^}]*border-radius: 9999px; background: var\(--wex-template-full-ink\)/);
  assert.match(css, /:is\(\[data-wex-full\], \[data-wex-menu-behind\] > \[data-wex-type="menu"\]\)\[data-wex-desktop-background\^="added-"\] \{ --wex-template-full-ink:/);
});

test('without its full screen menu, or with List, nothing is drawn as a picture entry', () => {
  for (const change of [(all) => { delete all['menu-more']; }, (all) => { all['menu-behind'] = 'list'; }]) {
    const template = pictureMenuTemplateTestSnapshot();
    change(template.roots[0].children[0].settings.all);
    assert.doesNotMatch(renderTemplate(template).html, /data-wex-card/);
  }
  assert.doesNotMatch(renderTemplate(fullMenuTemplateTestSnapshot()).html, /data-wex-card/);
});

test('a bubble rises over a picture only where it is chosen, for a pointer or the keyboard, and not where less motion is asked for', () => {
  const template = pictureMenuTemplateTestSnapshot();
  assert.doesNotMatch(renderTemplate(template).html, /data-wex-cards-bubble/);
  const { all } = template.roots[0].children[0].settings;
  all['menu-hover'] = 'bubble';
  assert.match(renderTemplate(template).html, /<div data-wex-cards data-wex-cards-bubble>/);
  all['menu-behind'] = 'list';
  assert.doesNotMatch(renderTemplate(template).html, /data-wex-cards-bubble/);
  const css = read('../src/website/website-full-menu.css');
  const [, held] = /@media \(hover: hover\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\) \{\n([\s\S]*?)\n\}/.exec(css) ?? [];
  assert.equal(held?.match(/animation: wex-bubble-/g)?.length, 3);
  assert.equal(css.match(/animation: wex-bubble-/g)?.length, 3);
  // One blue for this bubble and a button's.
  assert.match(css, /\[data-wex-cards-bubble\], \[data-wex-bubble\] \{ --wex-template-bubble: /);
  assert.doesNotMatch(held + read('../src/website/website-button-bubble.css'), /accent-light/);
  // It stays while it is pointed at, and pops only once the script has marked a click.
  assert.match(css, /\[data-wex-card-popped\]::after \{ animation: wex-bubble-burst/);
  assert.equal(css.match(/animation: wex-bubble-burst/g)?.length, 1);
  assert.match(read('../src/website/website-full-menu.js'), /addEventListener\('click', pop\)/);
});

test('more than four are in rows of four, without those only in More', () => {
  const template = pictureMenuTemplateTestSnapshot();
  assert.doesNotMatch(renderTemplate(JSON.parse(read('../../../kits/scuba/templates/header.saved.json'))).html, /data-wex-cards-rows/);
  assert.doesNotMatch(renderTemplate(template).html, /data-wex-cards-rows/);
  const [menu] = template.roots[0].children;
  menu.children.push(...['a', 'b', 'c'].map((letter) => ({ id: `el-${letter.repeat(16)}`, type: 'text', content: { kind: 'static', text: 'Another' }, settings: {}, children: [] })));
  assert.match(renderTemplate(template).html, /data-wex-cards-rows/);
});

test("scuba's pictures are in WEX, draw nothing from elsewhere, run nothing, and are still where less motion is asked for", () => {
  const html = renderTemplate(JSON.parse(read('../../../kits/scuba/templates/header.saved.json'))).html;
  const rooms = [...cardsOf(html).matchAll(/<span data-wex-card-rooms>(.*?)<\/span><\/span>/g)].map(([, held]) => [...held.matchAll(/>([^<]+)/g)].map(([, words]) => words));
  assert.ok(rooms.length >= 4 && rooms.every((held) => held.join() === 'Introductory Scuba,Snorkelling,Certified Dives,PADI Courses'), JSON.stringify(rooms));
  const pictures = [...cardsOf(html).matchAll(/src="([^"]+)"/g)].map(([, src]) => src);
  assert.equal(pictures.length, 4);
  for (const src of pictures) {
    const file = src.replace('https://codebynath.github.io/WEXdesigns/', '../public/');
    assert.ok(existsSync(new URL(file, import.meta.url)), src);
    const svg = read(file);
    assert.doesNotMatch(svg, /<script|\son\w+=|<foreignObject|href="(?!#)|url\(|@import/i);
    assert.match(svg, /^<svg [^>]*>\n<style>@media \(prefers-reduced-motion:no-preference\)\{/);
  }
});
