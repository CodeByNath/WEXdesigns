import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { WexWebsitePartSchema } from '@weerax/schemas';
import { registeredProperties } from '../src/admin-station-element-registration.js';
import { hasHover, renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('a Menu\'s row may underline the entry that is pointed at: None at first, once on the row, never on what is behind the button', async () => {
  const property = registeredProperties('menu').find(({ id }) => id === 'menu-row-hover');
  assert.deepEqual([property.devices, property.base, property.choices.map(({ code }) => code)], ['all', 'none', ['none', 'underline']]);
  const template = JSON.parse(read('../../../kits/scuba/templates/header.saved.json'));
  const menu = template.roots[0].children.find(({ type }) => type === 'menu');
  assert.equal(menu.settings.all['menu-row-hover'], 'underline');
  const { html } = renderTemplate(template);
  const [behind, row] = html.split('data-wex-menu-row');
  assert.doesNotMatch(behind, /data-wex-row-underline/);
  assert.equal(row.match(/data-wex-row-underline/g)?.length, 1);
  assert.equal(hasHover(menu), true);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  delete menu.settings.all['menu-row-hover'];
  // Without it the page is as it was: no mark.
  const plain = html.replace(' data-wex-row-underline', '');
  assert.equal(plain, renderTemplate(template).html);
});

test('it answers a mouse or the keyboard, moves only where less motion is not asked for, and takes no room', () => {
  const css = read('../src/website/website-row-hover.css');
  const blocks = [...css.matchAll(/@media ([^{]+) \{\n([\s\S]*?)\n\}/g)];
  const outside = blocks.reduce((left, [block]) => left.replace(block, ''), css);
  assert.doesNotMatch(outside, /:hover|transition:/);
  assert.match(outside, /::after \{[^}]*position: absolute;[^}]*scale: 0 1; transform-origin: left;/);
  for (const [, when, held] of blocks) {
    if (held.includes(':hover')) assert.match(when, /\(hover: hover\) and \(pointer: fine\)/);
    if (held.includes('transition:')) assert.match(when, /prefers-reduced-motion: no-preference/);
  }
  // Chromium does not see a bare `:hover` in `:has` change.
  assert.doesNotMatch(css, /:has\(> :hover/);
  // As faint as the groups of the full screen menu that are not lit.
  assert.match(css, /:not\(:hover\) \{ opacity: 0\.4; --wex-template-row-wait: 414ms; \}/);
  // They wait until 80% of the line is drawn, and come back at once.
  assert.match(css, /transition: opacity 300ms var\(--wex-template-row-wait, 0ms\);/);
  assert.match(css, /transition: scale 600ms ease-in-out/);
  assert.match(read('../src/website/website-full-menu.css'), /:not\(\[data-wex-full-lit\]\) \{ opacity: 0\.4; \}/);
});
