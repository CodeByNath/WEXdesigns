import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { WexWebsitePartSchema } from '@weerax/schemas';
import { registeredProperties } from '../src/admin-station-element-registration.js';
import { systemIconNode } from '../src/admin-station-system-icons.js';
import { hasHover, renderTemplate } from '../src/website/render-template.js';
import { buttonBubbles } from '../src/website/website-full-menu.js';
import { templateForWebsite } from '../src/website/website-version.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const header = () => JSON.parse(read('../../../kits/scuba/templates/header.saved.json'));
const bookNow = (template) => template.roots[0].children.find(({ label }) => label === 'Book now');

test('an Icon has a hover of its own, None at first, for all devices', () => {
  const property = registeredProperties('icon').find(({ id }) => id === 'icon-hover');
  assert.deepEqual([property.devices, property.base, property.choices.map(({ code }) => code)], ['all', 'none', ['none', 'cube-check']]);
});

test('scuba\'s Book Now has a cube with the checked calendar under its calendar, and nothing else changes', async () => {
  const template = header();
  const { html } = renderTemplate(template);
  assert.equal(html.match(/data-wex-cube/g)?.length, 1);
  assert.ok(html.includes(systemIconNode('calendar-check').children[1].attributes.d));
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  bookNow(template).children[0].settings.all['icon-hover'] = 'none';
  const without = renderTemplate(template).html;
  assert.doesNotMatch(without, /data-wex-cube/);
  assert.equal(html.replace(' data-wex-cube', '').replace(/(<\/svg>)<svg(?:(?!<\/svg>).)*m8\.75 15.*?<\/svg>/, '$1'), without);
});

test('scuba\'s words turn to DIVE IN!, both as sides of one cube, and without them the Text is as before', async () => {
  const template = header();
  const text = bookNow(template).children[1];
  assert.equal(text.content.hover, 'DIVE IN!');
  const { html } = renderTemplate(template);
  const cube = '<span data-wex-words data-wex-words-cube><span data-wex-words-side>BOOK NOW</span><span data-wex-words-side>DIVE IN!</span></span>';
  assert.equal(html.split(cube).length, 2);
  delete text.content.hover;
  assert.equal(html.replace(cube, '<span data-wex-words>BOOK NOW</span>'), renderTemplate(template).html);
  // The icon falls and the words turn up.
  const css = read('../src/website/website-icon-hover.css');
  assert.match(css, /:hover > \[data-wex-cube\] \{[^}]*rotateX\(-90deg\)/);
  assert.match(css, /:hover > \[data-wex-words-cube\] \{[^}]*rotateX\(90deg\)/);
});

test('it turns only for a mouse or the keyboard, and moves only where less motion is not asked for', () => {
  const css = read('../src/website/website-icon-hover.css');
  const blocks = [...css.matchAll(/@media ([^{]+) \{\n([\s\S]*?)\n\}/g)];
  const outside = blocks.reduce((left, [block]) => left.replace(block, ''), css);
  assert.doesNotMatch(outside, /:hover|transition:|animation:/);
  for (const [, when, held] of blocks) {
    if (held.includes(':hover')) assert.match(when, /\(hover: hover\) and \(pointer: fine\)/);
    if (/transition:|animation:/.test(held)) assert.match(when, /prefers-reduced-motion: no-preference/);
  }
  assert.match(css, /transition: transform 450ms/);
  assert.doesNotMatch(read('../src/website/wex-website.generated.css'), /wex-words-shake/);
});

test('scuba\'s Book Now fills with a bubble behind what it holds, and nothing else changes; the Main wrapper never does', async () => {
  const template = header();
  const { all } = bookNow(template).settings;
  assert.equal(all['hover-bubble'], 'on');
  const { html } = renderTemplate(template);
  const fill = '<span data-wex-bubble-fill></span>';
  assert.equal(html.split(fill).length, 2);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  assert.equal(hasHover(template.roots[0]), true);
  all['hover-bubble'] = 'off';
  template.roots[0].settings.all['hover-bubble'] = 'on';
  assert.equal(html.replace(fill, '').replace(' data-wex-bubble>', '>'), renderTemplate(template).html);
});

test('the bubble moves only for a mouse or the keyboard where less motion is not asked for, bursts on a click, and takes no room', () => {
  const css = read('../src/website/website-button-bubble.css');
  const [block, held] = /@media \(hover: hover\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\) \{\n([\s\S]*?)\n\}/.exec(css) ?? [];
  assert.doesNotMatch(css.replace(block, ''), /:hover|animation:/);
  assert.match(held, /\[data-wex-bubble-fill\] \{[^}]*position: absolute;/);
  assert.match(held, /\[data-wex-bubble-popped\]::after \{ animation: wex-button-burst/);
  assert.match(held, /\[data-wex-bubble-popped\] \{ overflow: visible; \}/);
  // What turns in it waits until it is full, and only then; it turns back at once.
  assert.match(held, /wex-bubble-swell 600ms 250ms [^;]*wex-bubble-spread 600ms 250ms/);
  assert.match(held, /\[data-wex-bubble\]:is\(:hover, :focus-visible\) \{ --wex-template-turn-wait: 850ms; \}/);
  assert.equal(read('../src/website/website-icon-hover.css').match(/450ms[\w -]* var\(--wex-template-turn-wait, 0ms\);/g)?.length, 2);
  const { document, press, leave } = button();
  const stop = buttonBubbles({ document });
  press();
  assert.equal(document.marked(), true);
  leave();
  assert.equal(document.marked(), false);
  press();
  stop();
  assert.equal(document.marked(), false);
});

/** One button that fills with a bubble, as far as the script asks. */
function button() {
  const marks = new Set();
  const listeners = {};
  const element = { addEventListener: (name, run) => { listeners[name] = run; }, removeEventListener: (name) => { delete listeners[name]; }, setAttribute: (name) => marks.add(name),
    removeAttribute: (name) => marks.delete(name), getAnimations: () => [], matches: () => false };
  const document = { querySelectorAll: (selector) => (selector === '[data-wex-bubble]' ? [element] : []), marked: () => marks.has('data-wex-bubble-popped') };
  const send = (type) => listeners[type]({ currentTarget: element, type });
  return { document, press: () => { send('pointerenter'); send('click'); }, leave: () => send('pointerleave') };
}
