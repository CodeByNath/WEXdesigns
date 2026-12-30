import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { unregisteredInTemplate, WexWebsitePartSchema } from '@weerax/schemas';
import { elementRegistration } from '../src/admin-station-element-registration.js';
import { renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const saved = () => JSON.parse(read('../../../kits/scuba/templates/header.saved.json'));
const menuOf = (template) => template.roots[0].children.find(({ type }) => type === 'menu');

test('a Dropdown may show its pages as cards below the Header: in the row alone, without its icon, and they are still in More', async () => {
  const template = saved();
  assert.deepEqual(unregisteredInTemplate(template, elementRegistration), []);
  const [behind, row] = renderTemplate(template).html.split('data-wex-menu-row');
  assert.doesNotMatch(behind, /data-wex-below/);
  assert.match(behind.split('data-wex-full-groups')[1], />Wonder Reef</);
  const panels = row.split(' data-wex-below>').slice(1);
  assert.deepEqual(panels.map((panel) => [/data-wex-words>([^<]+)</.exec(panel)[1], panel.split('data-wex-below-panel data-wex-full-pages="side"').length]), [['Certified Dives', 2], ['PADI Courses', 2]]);
  assert.match(panels[1], />Dive Master Intern</);
  for (const panel of panels) assert.doesNotMatch(panel.split('data-wex-below-panel')[0], /<svg/);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
});

test('its entry opens it, or is its link once it has one, and no link is in another', () => {
  const template = saved();
  const dives = menuOf(template).children[2];
  const row = () => renderTemplate(template).html.split('data-wex-menu-row')[1].split(' data-wex-below>')[1];
  const panel = /popovertarget="(wex-el-\w+)"/.exec(row())[1];
  assert.ok(row().includes(`id="${panel}"`));
  dives.link = '/dives';
  dives.children[1].children[0].link = '/wonder-reef';
  assert.match(row(), /^<a [^>]*href="\/dives"[^>]*>.*?<\/a><div popover/s);
  assert.match(row(), /data-wex-below-panel.*<a [^>]*href="\/wonder-reef"/s);
  assert.doesNotMatch(row(), /popovertarget/);
});

test('only a mouse opens it by hovering, over the way down too, and one clicked open gives way to the next', () => {
  const css = read('../src/website/website-below.css');
  const [outside, hover] = css.split('@media (hover: hover) and (pointer: fine) {');
  assert.doesNotMatch(outside, /:hover/);
  assert.match(outside, /:popover-open, .*:has\(> details\[open\]\), :has\(> a:focus-visible\)/);
  assert.match(hover, /:hover > \[data-wex-type="dropdown-entry"\]::before/);
  assert.match(hover, /:not\(:hover\) > [^{]*:popover-open \{ display: none; \}/);
  assert.ok(read('../src/website/wex-website.generated.css').includes('[data-wex-below-panel]'));
});
