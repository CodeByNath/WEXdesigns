import assert from 'node:assert/strict';
import test from 'node:test';

import { parsePropertySize, WEX_ELEMENT_REGISTRATION_SCHEMA, WexElementRegistrationSchema } from '../dist/index.js';

const padding = { id: 'padding', family: 'spacing', name: 'Padding', control: 'dropdown', devices: 'follow', choices: [{ code: '8', name: '8', token: '--wex-space-8' }] };
const div = { type: 'div', name: 'Div', children: ['div'], sections: [{ tab: 'settings', title: 'Content', properties: ['padding'] }] };
const accepts = (properties, elements) =>
  WexElementRegistrationSchema.safeParse({ schema: WEX_ELEMENT_REGISTRATION_SCHEMA, properties, elements }).success;

test('a property and an element are registered once, and elements name only what is registered', () => {
  assert.equal(accepts([padding], [div]), true);
  assert.equal(accepts([padding, padding], [div]), false);
  assert.equal(accepts([padding], [div, div]), false);
  assert.equal(accepts([], [div]), false);
  assert.equal(accepts([padding], [{ ...div, children: ['text'] }]), false);
  assert.equal(accepts([padding], [{ ...div, sections: [...div.sections, { tab: 'advanced', title: 'More', properties: ['padding'] }] }]), false);
});

test('a choice names a WEX token, never a value, and Default is no choice', () => {
  const choosing = (...choices) => accepts([{ ...padding, choices }], [div]);
  assert.equal(choosing({ code: 'none', name: 'None' }), true);
  assert.equal(choosing({ code: '8', name: '8', token: '8px' }), false);
  assert.equal(choosing({ code: '8', name: '8', value: '8px' }), false);
  assert.equal(choosing({ code: 'default', name: 'Default' }), false);
  // A colour the business added is its own, and only a colour takes them.
  assert.equal(choosing({ code: 'added-1', name: 'Brand' }), false);
  assert.equal(accepts([{ ...padding, addedColours: true }], [div]), false);
  assert.equal(accepts([{ ...padding, family: 'colour', addedColours: true }], [div]), true);
  assert.equal(choosing({ code: '8', name: '8' }, { code: '8', name: 'Eight' }), false);
  assert.equal(accepts([{ ...padding, control: 'switch' }], [div]), false);
  // A choice may limit another property, to what that one has.
  const role = (code) => ({ ...padding, id: 'role', base: '8', choices: [{ code: '8', name: '8', limits: { padding: [code] } }] });
  assert.equal(accepts([padding, role('8')], [div]), true);
  assert.equal(accepts([padding, role('9')], [div]), false);
  assert.equal(accepts([{ ...padding, base: '9' }], [div]), false);
});

test('a size is typed in registered units and has no choices, and only a size does', () => {
  const size = { ...padding, control: 'size', units: ['px', 'pct'], choices: [] };
  assert.equal(accepts([size], [div]), true);
  assert.equal(accepts([{ ...size, units: undefined }], [div]), false);
  assert.equal(accepts([{ ...size, choices: padding.choices }], [div]), false);
  assert.equal(accepts([{ ...padding, units: ['px'] }], [div]), false);
  assert.equal(accepts([{ ...padding, choices: [] }], [div]), false);
  // It may name the size it has with nothing typed, and a colour the one it replaces under the pointer.
  assert.equal(accepts([{ ...size, base: '24px', slideTo: 300 }], [div]), true);
  assert.equal(accepts([{ ...size, base: '24deg' }], [div]), false);
  assert.equal(accepts([{ ...padding, slideTo: 300 }], [div]), false);
  assert.equal(accepts([{ ...padding, control: 'preview' }], [div]), false);
  assert.equal(accepts([{ ...padding, hoverOf: 'other' }], [div]), false);
  assert.deepEqual(parsePropertySize('45deg'), { amount: 45, unit: 'deg' });
  assert.deepEqual(parsePropertySize('320px'), { amount: 320, unit: 'px' });
  assert.deepEqual(parsePropertySize('100pct'), { amount: 100, unit: 'pct' });
  for (const wrong of [null, '', '0px', '10000px', '101pct', '361deg', '1.5px', '-1px', '10', '10em', '50%']) assert.equal(parsePropertySize(wrong), null, String(wrong));
});

test('a Foundation target names registered properties, and its fixed choices are registered', () => {
  const target = { id: 'div', name: 'Div', properties: ['padding'] };
  const other = { ...padding, id: 'other' };
  const having = (...foundation) => WexElementRegistrationSchema.safeParse({ schema: WEX_ELEMENT_REGISTRATION_SCHEMA, properties: [padding, other], elements: [div], foundation }).success;
  assert.equal(having(target), true);
  assert.equal(having({ ...target, fixed: { other: '8' } }), true);
  for (const wrong of [{ ...target, id: '8-div' }, { ...target, properties: [] }, { ...target, properties: ['margin'] }, { ...target, properties: ['padding', 'padding'] },
    { ...target, fixed: { padding: '8' } }, { ...target, fixed: { other: '9' } }, { ...target, value: '8px' }]) assert.equal(having(wrong), false, JSON.stringify(wrong));
  assert.equal(having(target, target), false);
});

test('a property may need a choice of another its element has, and a section may be for one place only', () => {
  const stay = { ...padding, id: 'stay', family: 'layout', control: 'switch', devices: 'all', base: 'off', choices: [{ code: 'on', name: 'On' }, { code: 'off', name: 'Off' }] };
  const needing = (needs) => ({ ...padding, needs });
  const holding = (properties, on) => ({ ...div, sections: [{ ...div.sections[0], properties, ...(on ? { on } : {}) }] });
  assert.equal(accepts([stay, needing({ id: 'stay', code: 'on' })], [holding(['stay', 'padding'], 'header')]), true);
  assert.equal(accepts([stay, needing({ id: 'stay', code: 'on' })], [holding(['padding'])]), false);
  assert.equal(accepts([stay, needing({ id: 'stay', code: 'maybe' })], [holding(['stay', 'padding'])]), false);
  assert.equal(accepts([needing({ id: 'padding', code: '8' })], [div]), false);
  assert.equal(accepts([padding], [holding(['padding'], 'footer')]), false);
});
