import assert from 'node:assert/strict';
import test from 'node:test';

import { elementRegistration } from '../../wex/src/registrations/elements.mjs';
import { unregisteredInTemplate, WEX_TEMPLATE_CONFIGURATION_SCHEMA, WexElementRegistrationSchema, WexTemplateConfigurationSchema, WexTemplateReceiptSchema } from '../dist/index.js';

const registration = WexElementRegistrationSchema.parse(elementRegistration);
const element = (letter, type = 'div', settings = {}, children = []) => ({ id: `el-${letter.repeat(16)}`, type, settings, children });
const template = (root) => ({ schema: WEX_TEMPLATE_CONFIGURATION_SCHEMA, id: 'header', kind: 'header', roots: [root] });
const accepts = (value) => WexTemplateConfigurationSchema.safeParse(value).success;

test('a template holds elements with unique identities and choices by code only', () => {
  assert.equal(accepts(template(element('a', 'div', { desktop: { padding: '8' } }, [element('b', 'text')]))), true);
  assert.equal(accepts(template(element('a', 'div', {}, [element('a')]))), false);
  assert.equal(accepts(template({ ...element('a'), id: 'header-element-1' })), false);
  assert.equal(accepts(template({ ...element('a'), css: '' })), false);
  for (const value of ['#fff', 'red;', 'var(--wex-space-8)']) assert.equal(accepts(template(element('a', 'div', { desktop: { padding: value } }))), false);
  assert.equal(accepts(template(element('a', 'div', { watch: { padding: '8' } }))), false);
  assert.equal(WexTemplateReceiptSchema.safeParse({ persisted: false, revision: 1 }).success, false);
});

test('a template has one Main wrapper or more, each a div without a link, and may have a name', () => {
  const several = { ...template(element('a')), name: ' Landing header ', roots: [element('a'), element('b')] };
  assert.equal(WexTemplateConfigurationSchema.parse(several).name, 'Landing header');
  for (const wrong of [{ roots: [] }, { roots: [element('a'), element('a')] }, { name: ' ' }, { name: 'a'.repeat(81) }]) assert.equal(accepts({ ...several, ...wrong }), false);
  // A layer may have a name of its own.
  assert.deepEqual([{ label: 'Top bar' }, { label: '' }, { label: 'a'.repeat(81) }].map((label) => accepts(template({ ...element('a'), ...label }))), [true, false, false]);
  const found = (roots) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse({ ...several, roots }), registration).length;
  assert.deepEqual([found(several.roots), found([element('a'), element('b', 'text')]), found([element('a'), { ...element('b'), link: '/page' }])], [0, 1, 1]);
});

test('a template stored by the first version, with one root, is still read', () => {
  const root = element('a', 'div', {}, [element('b', 'text')]);
  const first = { schema: 'wex-template-configuration@1', id: 'header', kind: 'header', root };
  assert.deepEqual(WexTemplateConfigurationSchema.parse(first), template(root));
  assert.equal(accepts({ ...first, roots: [root] }), false);
});

test('what the registration does not have is found, at any depth', () => {
  const unregistered = (root) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse(template(root)), registration).length;
  assert.equal(unregistered(element('a', 'div', { all: { tag: 'nav' }, desktop: { padding: '8' }, tablet: { visibility: 'hide' } }, [element('b', 'text')])), 0);
  // A colour the business added may be chosen where colours are, and nowhere else.
  assert.equal(unregistered(element('a', 'div', { desktop: { background: 'added-mf3k2-abc123', 'border-color': 'added-x' } })), 0);
  for (const wrong of [
    element('b', 'div', { desktop: { padding: 'added-x' } }), element('b', 'div', { all: { background: 'added-x' } }),
    element('b', 'video'), element('b', 'text', { desktop: { padding: '8' } }), { ...element('b'), content: { kind: 'static', text: 'Hi' } }, element('b', 'text', {}, [element('c')]),
    element('b', 'div', { desktop: { padding: '9' } }), element('b', 'div', { desktop: { padding: '8px' } }), element('b', 'div', { desktop: { tag: 'nav' } }), element('b', 'div', { all: { padding: '8' } }),
  ]) assert.ok(unregistered(element('a', 'div', {}, [wrong])) > 0, JSON.stringify(wrong));
});

test('a Text holds words, and only the weights its type has on that device', () => {
  const found = (root) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse(template(element('a', 'div', {}, [root]))), registration).length;
  const words = { kind: 'static', text: 'Words' };
  assert.equal(found({ ...element('b', 'text'), content: words }), 0);
  for (const wrong of [{ kind: 'static', text: '' }, { kind: 'other', text: 'a' }, { ...words, html: '<b>' }]) assert.equal(accepts(template({ ...element('b', 'text'), content: wrong })), false);
  assert.equal(found(element('b', 'text', { desktop: { type: 'heading-large', weight: 'semibold' } })), 0);
  assert.equal(found(element('b', 'text', { desktop: { type: 'heading-large' }, mobile: { weight: 'semibold' } })), 0);
  assert.equal(found(element('b', 'text', { desktop: { type: 'body-large', weight: 'semibold' } })), 1);
  // With no type it is Heading Large.
  assert.equal(found(element('b', 'text', { desktop: { weight: 'semibold' } })), 0);
  assert.equal(found(element('b', 'text', { desktop: { type: 'heading-large' }, tablet: { type: 'navigation-small', weight: 'light' } })), 1);
});

test('an Image holds a picture at a safe web address, and no other element does', () => {
  const picture = { kind: 'static', image: { src: 'https://media.example/a.jpg', alt: '' } };
  const found = (root) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse(template(element('a', 'div', {}, [root]))), registration).length;
  assert.equal(found({ ...element('b', 'image'), content: picture }), 0);
  assert.equal(found({ ...element('b', 'text'), content: picture }), 1);
  assert.equal(found({ ...element('b', 'image'), content: { kind: 'static', text: 'Words' } }), 1);
  for (const src of ['blob:x', 'http://media.example/a.jpg', 'javascript:alert(1)']) assert.equal(accepts(template({ ...element('b', 'image'), content: { ...picture, image: { src, alt: '' } } })), false);
});

test('an Image keeps a typed width and height, each in its own units, and nothing else takes one', () => {
  const found = (root) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse(template(element('a', 'div', {}, [root]))), registration).length;
  assert.equal(found(element('b', 'image', { desktop: { 'image-width': '320px', 'image-height': '120px' }, mobile: { 'image-width': '100pct' } })), 0);
  assert.equal(found(element('b', 'image', { desktop: { 'image-height': '50pct' } })), 1);
  assert.equal(found(element('b', 'image', { desktop: { 'image-width': '99999px' } })), 1);
  assert.equal(found(element('b', 'image', { all: { 'image-width': '320px' } })), 1);
  assert.equal(found(element('b', 'div', { desktop: { padding: '320px' } })), 1);
  assert.equal(found(element('b', 'div', { desktop: { 'image-width': '320px' } })), 1);
});

test('a link is a safe address, on any element but the Main wrapper', () => {
  const linked = (type, link) => template(element('a', 'div', {}, [{ ...element('b', type), link }]));
  const found = (type) => unregisteredInTemplate(WexTemplateConfigurationSchema.parse(linked(type, '/contact')), registration).length;
  assert.deepEqual(['text', 'image', 'icon', 'div'].map(found), [0, 0, 0, 0]);
  const root = template({ ...element('a'), link: '/contact' });
  assert.equal(unregisteredInTemplate(WexTemplateConfigurationSchema.parse(root), registration).length, 1);
  for (const link of ['https://reef.example/a?b=1#c', 'http://reef.example', 'mailto:hi@reef.example', 'tel:+61712345678', '/', '/tours/reef', '#prices']) assert.equal(accepts(linked('text', link)), true, link);
  for (const link of ['', 'javascript:alert(1)', ' javascript:alert(1)', 'JAVASCRIPT:x', 'data:text/html,x', '//reef.example', '/\\\\reef.example', 'reef', 'https://', 'https://a b', 'mailto:hi', '#', 'https://a\njavascript:x']) assert.equal(accepts(linked('text', link)), false, JSON.stringify(link));
});
