import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { elementRegistration } from '../src/admin-station-element-registration.js';
import { applyTemplate, createTemplateStore, readTemplate } from '../src/admin-station-template-configuration.js';
import { addTemplateElement, allowedPlace, canLeaveTemplate, canSwapTemplateElements, createTemplateWrapper, duplicateTemplateElement, insertTemplateElements, mayHoldType, moveTemplateElement, TEMPLATE_COPY, templateElementsIn, templateElementType, templatePlaceOf } from '../src/admin-station-template-elements.js';
import { layerLanding } from '../src/admin-station-template-layer-drag.js';
import { WEBSITE_LACKS } from '../src/admin-station-website-parts.js';
import { renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { unregisteredInTemplate, WexWebsitePartSchema } from '@weerax/schemas';
import { createTestTemplateAdapter } from '../studio-host/template-test-adapter.js';
import { menuTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';
import { document, element } from './template-test-dom.mjs';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const types = (field) => templateElementsIn(field).map(templateElementType);
function open() {
  const editor = element({ 'data-admin-template-editor': '', 'data-template-id': 'header', 'data-template-kind': 'header' });
  editor.append(createTemplateWrapper(document, 'Header'));
  return { editor, root: editor.children[0] };
}

test('a new Dropdown has its entry, with words and an arrow, and its panel; a new Menu is behind its button from Tablet down', () => {
  const { editor, root } = open();
  const menu = addTemplateElement(root, 'menu', 'Menu');
  const dropdown = addTemplateElement(menu, 'dropdown', 'Dropdown');
  assert.deepEqual(types(dropdown), ['dropdown-entry', 'dropdown-panel']);
  assert.deepEqual(types(templateElementsIn(dropdown)[0]), ['text', 'icon']);
  const saved = readTemplate(editor);
  assert.deepEqual(unregisteredInTemplate(saved, elementRegistration), []);
  const { settings } = saved.roots[0].children[0];
  assert.equal(settings.desktop['menu-as'], undefined);
  assert.equal(settings.tablet['menu-as'], 'button');
  assert.equal(settings.mobile, undefined);
});

test('one level only: a Dropdown is in a Menu or a Div and never in another, a Menu in no other, and the two parts stay where they are', () => {
  const { root } = open();
  const menu = addTemplateElement(root, 'menu', 'Menu');
  const dropdown = addTemplateElement(menu, 'dropdown', 'Dropdown');
  const [entry, panel] = templateElementsIn(dropdown);
  const box = addTemplateElement(panel, 'div', 'Div');
  assert.deepEqual([[root, 'dropdown'], [root, 'menu'], [menu, 'menu'], [menu, 'dropdown'], [panel, 'dropdown'], [box, 'menu'], [entry, 'div'], [dropdown, 'text'], [root, 'dropdown-panel']]
    .map(([parent, type]) => mayHoldType(parent, type)), [true, true, false, true, false, false, false, false, false]);
  // A Div that holds a Menu is not put in one either.
  const holder = addTemplateElement(root, 'div', 'Div');
  addTemplateElement(holder, 'menu', 'Menu');
  assert.equal(moveTemplateElement(holder, menu, null), false);
  assert.equal(insertTemplateElements(panel, null, [holder.cloneNode(true)]), false);
  assert.equal(canSwapTemplateElements(holder, box), false);
  for (const part of [entry, panel]) assert.deepEqual([canLeaveTemplate(part), duplicateTemplateElement(part), moveTemplateElement(part, menu, null)], [false, null, false]);
  assert.deepEqual(types(dropdown), ['dropdown-entry', 'dropdown-panel']);
});

test('what is pointed at beside a part goes beside its Dropdown, in Layers and on the canvas', () => {
  const { root } = open();
  const menu = addTemplateElement(root, 'menu', 'Menu');
  const dropdown = addTemplateElement(menu, 'dropdown', 'Dropdown');
  const words = addTemplateElement(root, 'text', 'Text');
  const [entry, panel] = templateElementsIn(dropdown);
  assert.deepEqual(allowedPlace(words, { parent: dropdown, before: entry }), { parent: menu, before: dropdown });
  assert.deepEqual(allowedPlace(words, { parent: dropdown, before: null }), { parent: menu, before: null });
  assert.deepEqual(allowedPlace(words, { parent: panel, before: null }), { parent: panel, before: null });
  assert.deepEqual(layerLanding(words, entry, 0.1, true), { parent: menu, before: dropdown });
  // A Dropdown may stand in a Div, so beside words there; never in the panel of another.
  assert.equal(templatePlaceOf(dropdown, words)?.parent === root, true);
  assert.equal(mayHoldType(panel, 'dropdown'), false);
});

test('a record with other parts, or a Menu inside a Menu, is not taken', () => {
  const broken = (change) => { const template = menuTemplateTestSnapshot(); change(template.roots[0].children[0]); return unregisteredInTemplate(template, elementRegistration); };
  assert.deepEqual(broken(() => {}), []);
  assert.match(broken((menu) => { menu.children[0].children.pop(); }).join(), /other parts/);
  assert.match(broken((menu) => { menu.children[0].children.reverse(); }).join(), /other parts/);
  const inside = { id: 'el-innermenuaaaaaaa'.slice(0, 19), type: 'menu', settings: {}, children: [] };
  assert.match(broken((menu) => { menu.children[0].children[1].children.push({ id: 'el-boxaaaaaaaaaaaaa', type: 'div', settings: {}, children: [inside] }); }).join(), /inside another one/);
});

test('on a website each panel has its button and nothing runs: no script, and no link in what opens it', async () => {
  const template = menuTemplateTestSnapshot();
  const { html, css } = renderTemplate(template);
  const { part } = await templateForWebsite(template);
  assert.equal(WexWebsitePartSchema.safeParse(part).success, true);
  const panels = [...html.matchAll(/<div popover id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(panels.length, 2);
  assert.deepEqual([...html.matchAll(/<button type="button" popovertarget="([^"]+)"/g)].map(([, id]) => id).sort(), [...panels].sort());
  assert.match(html, /<nav data-wex-element data-wex-menu /);
  assert.equal([...html.matchAll(/aria-label="Menu"/g)].length, 2);
  for (const [opener] of html.matchAll(/<(button|summary)\b[\s\S]*?<\/\1>/g)) assert.doesNotMatch(opener, /<a |<div|href/);
  assert.doesNotMatch(html, /<script|onclick|style=/);
  assert.match(html, /<a [^>]*href="\/courses"/);
  assert.match(css, /--wex-template-added-icon: var\(--wex-business-added-brand\)/);
});

test('a Menu around which there is a link: the link gives way, as it cannot hold a button', () => {
  const template = menuTemplateTestSnapshot();
  template.roots[0].children = [{ id: 'el-boxaaaaaaaaaaaaa', type: 'div', link: '/home', settings: {}, children: template.roots[0].children }];
  assert.doesNotMatch(renderTemplate(template).html, /href="\/home"/);
});

test('a website that cannot show menus is sent none: the template is saved, not published, and Publish says why', async () => {
  const held = new Map();
  const storage = { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value); } };
  const { websiteDraws, ...older } = createTestTemplateAdapter(storage, { website: true });
  assert.deepEqual(websiteDraws, ['menus', 'scroll']);
  const { editor } = open();
  const store = createTemplateStore(editor, older);
  await store.load();
  applyTemplate(editor, menuTemplateTestSnapshot());
  assert.deepEqual(await store.persist('publish'), { ok: false, error: 'website-lacks-menus' });
  assert.ok(held.get('wex-fixture-template-header'));
  assert.equal(held.has('wex-fixture-template-header-published'), false);
  older.websiteDraws = websiteDraws;
  assert.equal((await store.persist('publish')).ok, true);
  assert.match(read('admin-station-template-form-editor.js'), /WEBSITE_LACKS\[result\.error\]/);
  assert.match(WEBSITE_LACKS['website-lacks-menus'], /This website cannot show menus yet/);
});

test('selecting opens while editing, never in Preview, and that is no part of a website', () => {
  const css = read('admin-station-template-menu-open.css');
  assert.match(css, /:not\(:has\(\[data-template-previewing\]\)\)[^{]*data-form-builder-selected/);
  assert.doesNotMatch(read('website/wex-website.generated.css'), /form-builder|template-open|menu-button\]? \{ background: transparent/);
  // Every device has its own rules for a Menu behind its button.
  for (const device of ['desktop', 'tablet', 'mobile']) assert.ok(read('website/wex-website.generated.css').includes(`[data-wex-menu][data-wex-${device}-menu-as="button"] > button { display: block; }`), device);
});

test('the row drawn beside the button of a Menu shown as Both is no element: not in Layers, and never stored', () => {
  const { editor, root } = open();
  const menu = addTemplateElement(root, 'menu', 'Menu');
  addTemplateElement(menu, 'text', 'Text');
  const before = JSON.stringify(readTemplate(editor));
  const copy = menu.cloneNode(true);
  copy.setAttribute(TEMPLATE_COPY, '');
  root.insertBefore(copy, menu);
  assert.deepEqual(templateElementsIn(root), [menu]);
  assert.equal(JSON.stringify(readTemplate(editor)), before);
  assert.match(read('admin-station-template-menus.js'), /for \(const name of \['data-field-name'[^\n]*removeAttribute\(name\);\s*copy\.setAttribute\(TEMPLATE_COPY, ''\);/);
});
