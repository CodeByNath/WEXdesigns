import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { propertiesByDevice } from '../src/admin-station-element-registration.js';
import { attributeDevice, deviceAttribute, separateAttribute, showTemplateDevice, valueOnDevice } from '../src/admin-station-template-responsive.js';

const DEVICE_PROPERTIES = { follow: propertiesByDevice('follow'), separate: propertiesByDevice('separate') };
const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

/** An element with attributes only. */
function div(values = {}) {
  const held = new Map(Object.entries(values));
  return {
    getAttribute: (name) => held.get(name) ?? null,
    setAttribute: (name, value) => { held.set(name, value); },
    removeAttribute: (name) => { held.delete(name); },
  };
}

test('Tablet follows Desktop and Mobile follows Tablet until each has a value of its own', () => {
  const field = div({ [deviceAttribute('desktop', 'padding')]: '64' });
  assert.deepEqual(valueOnDevice(field, 'padding', 'mobile'), { value: '64', from: 'desktop' });
  field.setAttribute(deviceAttribute('tablet', 'padding'), '24');
  assert.deepEqual(valueOnDevice(field, 'padding', 'mobile'), { value: '24', from: 'tablet' });
  assert.deepEqual(valueOnDevice(field, 'padding', 'desktop'), { value: '64', from: 'desktop' });
  field.setAttribute(deviceAttribute('mobile', 'padding'), '8');
  assert.deepEqual(valueOnDevice(field, 'padding', 'mobile'), { value: '8', from: 'mobile' });
  field.removeAttribute(deviceAttribute('mobile', 'padding'));
  assert.deepEqual(valueOnDevice(field, 'padding', 'mobile'), { value: '24', from: 'tablet' });
  assert.deepEqual(valueOnDevice(field, 'radius', 'mobile'), { value: null, from: 'desktop' });
});

test('the shown device is what every div is drawn from, and nothing chosen is lost', () => {
  const field = div({ [deviceAttribute('desktop', 'padding')]: '64', [deviceAttribute('mobile', 'padding')]: '8', [deviceAttribute('mobile', 'radius')]: 'large' });
  const editor = { querySelectorAll: () => [field] };
  const shown = (device) => {
    showTemplateDevice(editor, DEVICE_PROPERTIES, device);
    return [field.getAttribute('data-template-padding'), field.getAttribute('data-template-radius')];
  };
  assert.deepEqual(shown('mobile'), ['8', 'large']);
  assert.deepEqual(shown('tablet'), ['64', null]);
  assert.deepEqual(shown('desktop'), ['64', null]);
  assert.deepEqual(shown('mobile'), ['8', 'large']);
});

test('every setting is per device but Element, Icon, what a Menu and a Dropdown open, what a Header does on scroll, what its bar shows and Visibility', () => {
  assert.equal(DEVICE_PROPERTIES.follow.length, 42);
  assert.deepEqual(propertiesByDevice('all'), ['tag', 'image-source', 'icon', 'icon-hover', 'hover-bubble', 'menu-row-hover', 'menu-icon', 'menu-label', 'menu-more', 'menu-opens', 'menu-behind', 'menu-hover', 'dropdown-opens', 'panel-pages', 'menu-intro-pages', 'menu-other-pages', 'menu-other-name', 'scroll-stay', 'scroll-shrink', 'scroll-bottom', 'scroll-hide', 'small-show']);
  assert.equal(attributeDevice(deviceAttribute('tablet', 'column-gap')), 'tablet');
  assert.equal(attributeDevice('data-template-tag'), null);
});

test('every section title has the devices, one switch with the top bar', () => {
  const source = read('admin-station-template-properties.js') + read('admin-station-property-sections.js');
  const editor = read('admin-station-template-form-editor.js');
  assert.match(source, /devices === 'follow'\) \? sectionDevices\(document, title, devices\) : undefined/);
  assert.match(source, /devices\.choose\(/);
  assert.match(editor, /devices\.onChange\(\(\) => \{\s*showDevice\(\);/);
  // Every change and every step back is drawn for the shown device; Undo goes to the device it puts back.
  assert.match(editor, /noteLayoutChange\(editor, event\.target\);\s*showDevice\(\);/);
  assert.match(editor, /back\(editor\);[\s\S]*?setAttribute\('data-form-builder-selected', ''\);\s*\}[^\n]*\n[^\n]*\n\s*showDevice\(\);\s*draw\(\);/);
  assert.match(editor, /if \(device && device !== devices\.current\(\)\) devices\.choose\(device\);/);
  assert.match(read('admin-station-template-properties.css'), /\[data-template-follows\] [^{]*\{\s*opacity: 0\.5;/);
});

test('a div is shown or hidden on each device on its own, and the preview leaves a hidden one out', () => {
  const field = div({ [separateAttribute('tablet', 'visibility')]: 'hide' });
  const editor = { querySelectorAll: () => [field] };
  const hidden = (device) => { showTemplateDevice(editor, DEVICE_PROPERTIES, device); return field.getAttribute('data-template-visibility') === 'hide'; };
  assert.deepEqual(['desktop', 'tablet', 'mobile', 'desktop'].map(hidden), [false, true, false, false]);
  // All three are in view at once, so a step back stays on the shown device.
  assert.equal(attributeDevice(separateAttribute('tablet', 'visibility')), null);
  const css = read('admin-station-template-visibility.css');
  assert.match(css, /opacity: var\(--wex-opacity-disabled\);/);
  assert.match(css, /:has\(\[data-template-previewing\]\) [^{]*\[data-template-visibility="hide"\] \{\s*display: none;/);
});
