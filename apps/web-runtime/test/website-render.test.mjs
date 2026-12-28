import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { websiteCss } from '../scripts/generate-website-css.mjs';
import { elementRegistration, registeredProperties } from '../src/admin-station-element-registration.js';
import { foundationValues } from '../src/admin-station-foundation-values.js';
import { renderBusinessFoundation, renderTemplate } from '../src/website/render-template.js';
import { WEBSITE_DEVICES, websiteAttribute } from '../src/website/website-devices.js';
import { businessColoursTestSnapshot, businessFoundationTestSnapshot, headerTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

const css = readFileSync(new URL('../src/website/wex-website.generated.css', import.meta.url), 'utf8');
const { html, css: own } = renderTemplate(headerTemplateTestSnapshot());
/** The opening tag of an element. @param {string} name */
const tagOf = (name) => new RegExp(`<[^>]*data-wex-id="el-${name.padEnd(16, 'a')}"[^>]*>`).exec(html)?.[0] ?? '';

test('the website CSS is what the editor\'s rules give now, with none of the Studio in it', () => {
  assert.equal(css, websiteCss());
  assert.doesNotMatch(css.replace(/\/\*.*?\*\//, ''), /wex-admin|data-template|data-admin|data-form-builder/);
});

test('every choice an element offers has its rule on every device', () => {
  for (const { type } of elementRegistration.elements) {
    for (const { id, choices, devices, control } of registeredProperties(type)) {
      if (devices === 'all') continue;
      for (const [device] of WEBSITE_DEVICES) {
        const attribute = websiteAttribute(device, id);
        if (control === 'size') { assert.match(css, new RegExp(`${attribute}\\]|--wex-template-${id}\\)`)); continue; }
        // On, and a Menu or its entry in a row, are how an element is anyway.
        for (const { code } of choices.filter((choice) => choice.code !== 'show' && !(id.startsWith('menu-') && choice.code === 'row'))) assert.ok(css.includes(`[${attribute}="${code}"]`), `${attribute} ${code}`);
      }
    }
  }
});

test('every value is a WEX token or the business\'s, so either can change without another set of rules', () => {
  const rules = css.slice(css.indexOf(':where('));
  assert.doesNotMatch(rules, /#[0-9a-f]{3,8}\b|\brgb/);
  for (const [, name] of rules.matchAll(/var\((--wex-(?!template-|business-|website-)[\w-]+)/g)) assert.match(css, new RegExp(`  ${name}: `));
});

test('a template becomes a page part with its tags, links, words, picture and icon', () => {
  assert.match(html, /^<div data-wex-part><header data-wex-template="header"/);
  assert.match(html, /<nav data-wex-element/);
  assert.match(tagOf('logo'), /^<a .*href="\/"/);
  assert.ok(html.includes('alt="Example &#34;logo&#34; &#38; name"'));
  assert.ok(html.includes('<span data-wex-words>Trips &#60;new&#62;</span>'));
  assert.match(html, /<span data-wex-icon><svg viewBox="0 0 24 24"/);
  // An empty Text's sample words are the editor's own.
  assert.equal(tagOf('empty'), '');
  assert.doesNotMatch(html, /This is the heading|style=/);
});

test('a link inside a linked element is left out: a page cannot have one in another', () => {
  assert.match(tagOf('button'), /^<a /);
  assert.match(tagOf('label'), /^<div /);
  assert.doesNotMatch(html, /\/inner/);
});

test('each device has what it comes to: its own choice, or a wider one\'s', () => {
  assert.match(tagOf('wrapper'), /data-wex-desktop-padding="16".*data-wex-tablet-padding="16".*data-wex-mobile-padding="8"/);
  assert.match(tagOf('phone'), /data-wex-mobile-background="light"/);
  // Visibility does not follow.
  assert.match(tagOf('button'), /data-wex-mobile-visibility="hide"/);
  assert.doesNotMatch(tagOf('button'), /data-wex-(?:desktop|tablet)-visibility/);
  assert.match(own, /@media \(width > 1024px\) \{[\s\S]*--wex-template-image-width: 160px[\s\S]*@media \(width <= 767px\) \{[\s\S]*--wex-template-image-width: 96px/);
  assert.match(own, /--wex-template-icon-rotate: 15deg/);
});

test('a type\'s own weights hold on a device that only follows the weight', () => {
  const template = headerTemplateTestSnapshot();
  template.roots[0].children[1].children[0].settings = { desktop: { type: 'body-large', weight: 'light' }, tablet: { type: 'navigation-large' } };
  const [tag] = /<a [^>]*menuone[^>]*>/.exec(renderTemplate(template).html) ?? [''];
  assert.match(tag, /data-wex-desktop-weight="light"/);
  assert.doesNotMatch(tag, /data-wex-(?:tablet|mobile)-weight/);
});

test('the business\'s colours are given once and named by the templates, never copied into them', () => {
  assert.match(own, /--wex-template-added-background: var\(--wex-business-added-brand\)/);
  assert.doesNotMatch(own, /#[0-9a-f]{6}/);
  const colours = renderBusinessFoundation(businessColoursTestSnapshot());
  assert.match(colours, /--wex-business-colour-accent-dark: #ffd200;/);
  assert.match(colours, /--wex-business-added-brand: #7a1f5c;/);
  // Black reads on the changed yellow, where white did on the WEX colour.
  assert.match(colours, /background="accent-dark"\] \{ --wex-template-ink: var\(--wex-color-black\)/);
  assert.equal(renderBusinessFoundation(null), '');
});

test('the business\'s settings are given by device, each in place of the WEX value and under what an element has itself', () => {
  const given = renderBusinessFoundation(businessFoundationTestSnapshot());
  const [desktop, tablet, mobile] = given.split('@media').slice(1);
  assert.match(desktop, /--wex-business-foundation-heading-large-size: var\(--wex-type-size-48\); --wex-business-foundation-heading-large-weight: var\(--wex-type-weight-light\); --wex-business-foundation-heading-large-line-height: normal;/);
  assert.doesNotMatch(desktop, /foundation-div-padding/);
  assert.match(tablet, /foundation-heading-large-size: var\(--wex-type-size-48\).*foundation-div-padding: var\(--wex-space-12\)/);
  assert.match(mobile, /foundation-heading-large-size: var\(--wex-type-size-32\).*foundation-heading-large-line-height: var\(--wex-type-line-height-40\).*foundation-main-wrapper-padding: 0px/);
  assert.doesNotMatch(renderBusinessFoundation(businessColoursTestSnapshot()), /foundation-/);
  // Every name given is one the rules ask for, and they ask for no other.
  const asked = new Set([...css.matchAll(/var\(--wex-business-foundation-([\w-]+)/g)].map(([, name]) => name));
  assert.deepEqual([...asked].sort(), foundationValues(undefined, 'desktop').map(([name]) => name).sort());
  // An element's own choice has a later rule of its own.
  assert.ok(css.indexOf('data-wex-desktop-type="heading-large"') < css.indexOf('data-wex-desktop-size="12"'));
  // The tokens given are ones this CSS brings.
  for (const [, token] of given.matchAll(/foundation-[\w-]+: var\((--wex-[\w-]+)\)/g)) assert.ok(css.includes(`  ${token}: `), token);
});

test('a template that is not valid or not registered is refused', () => {
  const script = headerTemplateTestSnapshot();
  script.roots[0].children[0].link = 'javascript:alert(1)';
  assert.throws(() => renderTemplate(script));
  const unknown = headerTemplateTestSnapshot();
  Object.assign(unknown.roots[0].settings.desktop, { padding: '17' });
  assert.throws(() => renderTemplate(unknown), /not registered/);
});
