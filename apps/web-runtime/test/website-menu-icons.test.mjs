import assert from 'node:assert/strict';
import test from 'node:test';

import { WexWebsitePartSchema } from '@weerax/schemas';
import { systemIconNode } from '../src/admin-station-system-icons.js';
import { renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { fullMenuTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

test('the expanded hamburger / X variant preserves the existing Plus opener, menu contents and destinations', async () => {
  const template = fullMenuTemplateTestSnapshot();
  const menu = template.roots[0].children.find(({ type }) => type === 'menu');
  menu.settings.all['menu-icon'] = 'plus';
  const previous = renderTemplate(template).html;
  menu.settings.all['menu-icon'] = 'bars-2-plus';
  const { html } = renderTemplate(template);
  assert.equal(WexWebsitePartSchema.safeParse((await templateForWebsite(template)).part).success, true);
  assert.equal(html.slice(html.indexOf('<div popover id=')), previous.slice(previous.indexOf('<div popover id=')));
  assert.equal((html.match(/data-wex-menu-face="lines"/g) ?? []).length, 2); // Native button and older-browser summary.
  for (const face of ['close', 'plus']) assert.equal((html.match(new RegExp(`data-wex-menu-face="${face}"`, 'g')) ?? []).length, 2);
  assert.match(html, /<button [^>]*data-wex-menu-plus/);
  assert.doesNotMatch(previous, /data-wex-menu-faces/);
  const icon = systemIconNode('bars-2');
  assert.equal(icon.attributes['stroke-width'], systemIconNode('bars-3').attributes['stroke-width']);
  assert.equal(icon.children[0].attributes.d, 'M3.75 6.75h16.5M3.75 17.25h16.5');
});
