import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('Media editor: the presentation\'s three values with the shared editor behaviour', () => {
  const editor = read('admin-station-product-media-editor.js');
  assert.match(editor, /createOutlinedField\(document, \{ name: 'video-url', label: 'Video URL', value: product\.videoUrl, required: true \}\)/);
  assert.match(editor, /name: 'hero-image', label: 'Hero image'/);
  assert.match(editor, /name: 'gallery-images', label: 'Gallery images'[^}]*addText: 'Gallery images', clearText: 'Clear gallery', multiple: true/);
  assert.match(editor, /section\.dataset\.formId = 'media';/);
  assert.match(editor, /publishable: current\.video\.trim\(\) !== '' && current\.hero\.length > 0,/);
  assert.match(editor, /keepFieldStatus\(section, scopeId\);\s*void restoreFormConfiguration\(section, formConfigurationAdapterFor\(shell\)\);/);
});

test('Image field: list look, icon only Remove, icon and label actions, picking left to the host, empty in the Form Editor', () => {
  const field = read('admin-station-image-field.js');
  assert.match(field, /wex-admin-field-repeater wex-admin-image-field/);
  assert.match(field, /wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small/);
  assert.match(field, /action\('plus', addText,/);
  assert.match(field, /action\('x', clearText, clearText\)/);
  assert.match(field, /new CustomEvent\(ADMIN_MEDIA_PICK_EVENT, \{ bubbles: true, cancelable: true, detail: \{ field: name, multiple \} \}\)\);\s*if \(open\) chooser\.click\(\);/);
  const css = read('admin-station-product-editor-fields.css');
  assert.match(css, /\[aria-pressed="true"\]\) \.wex-admin-image-field__images \{\s*display: none;/);
});

test('add actions choose images from the device: many for the gallery, one hero, offered only while there is none', async () => {
  const { createImageField, imageFieldImages, ADMIN_MEDIA_FILES_EVENT } = await import('../src/admin-station-image-field.js');
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.events = {}; this.dataset = {}; this.sent = []; this.files = []; this.opened = 0; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes[name] = value; }
    toggleAttribute(name, on) { if (on) this.attributes[name] = ''; else delete this.attributes[name]; }
    addEventListener(name, handler) { this.events[name] = handler; }
    dispatchEvent(event) { this.sent.push(event.type); return !event.defaultPrevented; }
    click() { this.opened += 1; }
  }
  const document = { createElement: (tag) => new Element(tag), createElementNS: (_ns, tag) => new Element(tag), defaultView: { URL: { createObjectURL: (file) => `blob:${file.name}` } } };
  const files = [{ name: 'a.png', type: 'image/png' }, { name: 'b.jpg', type: 'image/jpeg' }, { name: 'c.txt', type: 'text/plain' }];
  for (const multiple of [true, false]) {
    const box = createImageField(document, { name: 'f', label: 'F', images: [], addText: 'F', multiple });
    const [, , actions, chooser] = box.children;
    assert.equal(chooser.multiple, multiple);
    assert.equal(chooser.accept, 'image/*');
    actions.children[0].events.click();
    assert.equal(chooser.opened, 1);
    assert.equal('data-image-filled' in box.attributes, false);
    chooser.files = files;
    chooser.events.change({ stopPropagation() {} });
    assert.deepEqual(imageFieldImages(box).map((image) => image.src), multiple ? ['blob:a.png', 'blob:b.jpg'] : ['blob:a.png']);
    assert.equal('data-image-filled' in box.attributes, !multiple);
    assert.ok(box.sent.includes(ADMIN_MEDIA_FILES_EVENT));
    assert.ok(box.sent.includes('input'));
  }
  assert.match(read('admin-station-product-editor-fields.css'), /\.wex-admin-image-field\[data-image-filled\] > \.wex-admin-image-field__actions,\s*\.wex-admin-image-field > input\[hidden\] \{\s*display: none;/);
});

test('Media presentation rows follow their field\'s Off status', () => {
  assert.match(read('admin-station-product-media.js'), /\['Video URL', 'video-url'\], \['Hero image', 'hero-image'\], \['Gallery images', 'gallery-images'\]/);
  assert.match(read('admin-station-field-status.css'), /\.wex-admin-product-media \[data-presentation-field\]\[data-field-status="off"\]/);
});
