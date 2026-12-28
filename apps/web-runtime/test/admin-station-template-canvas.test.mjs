import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { holdsTemplateElements, moveTemplateElement } from '../src/admin-station-template-elements.js';
import { filledDivEdge, tabPlace } from '../src/admin-station-template-canvas.js';
import { systemIconNames } from '../src/admin-station-system-icons.js';

const read = (name) => readFileSync(new URL(`../src/admin-station-template-${name}`, import.meta.url), 'utf8');
const canvas = read('canvas.js');
const css = read('canvas.css');

/** Just enough of an element to be moved: its parent, its children and its shared row. */
function element(name, ...children) {
  const attributes = new Map([['data-template-element', 'div']]);
  const self = {
    name, parentElement: null, children: [], childNodes: [],
    getAttribute: (key) => attributes.get(key) ?? null,
    hasAttribute: (key) => attributes.has(key),
    setAttribute: (key, value) => attributes.set(key, value),
    removeAttribute: (key) => attributes.delete(key),
    querySelector: () => null,
    closest: () => null,
    contains: (other) => { for (let at = other; at; at = at.parentElement) if (at === self) return true; return false; },
    insertBefore: (child, before) => {
      if (child.parentElement) child.parentElement.children = child.parentElement.children.filter((other) => other !== child);
      self.children.splice(before ? self.children.indexOf(before) : self.children.length, 0, child);
      child.parentElement = self;
    },
  };
  children.forEach((child) => self.insertBefore(child, null));
  return self;
}
const names = (parent) => parent.children.map((child) => child.name).join();

test('an element moves within its parent and into another, never into itself or onto its own place', () => {
  const inner = element('inner');
  const [a, b, c] = [element('a', inner), element('b'), element('c')];
  const root = element('root', a, b, c);
  assert.equal(moveTemplateElement(a, root, b), false);
  assert.equal(moveTemplateElement(a, root, a), false);
  assert.equal(moveTemplateElement(c, root, null), false);
  assert.equal(moveTemplateElement(a, inner, null), false);
  assert.equal(names(root), 'a,b,c');
  assert.equal(moveTemplateElement(c, root, a), true);
  assert.equal(names(root), 'c,a,b');
  assert.equal(moveTemplateElement(b, a, inner), true);
  assert.equal(names(root), 'c,a');
  assert.equal(names(a), 'b,inner');
});

test('only the Main wrapper and a Div hold elements, so only they have a plus, on the canvas and in Layers', () => {
  const div = element('div');
  const leaves = ['text', 'image', 'icon'].map((type) => {
    const leaf = element(type);
    leaf.setAttribute('data-template-element', type);
    return leaf;
  });
  const root = element('root', ...leaves, div);
  root.removeAttribute('data-template-element');
  for (const leaf of leaves) {
    assert.equal(holdsTemplateElements(leaf), false);
    assert.equal(moveTemplateElement(div, leaf, null), false);
  }
  assert.equal(names(root), 'text,image,icon,div');
  for (const holder of [root, div]) assert.equal(holdsTemplateElements(holder), true);
  assert.match(canvas, /control\.add\.hidden = !holdsTemplateElements\(field\);/);
  assert.match(canvas, /\(add\.hidden \? move : add\)\.focus/);
  assert.match(css, /__button:nth-child\(1 of :not\(\[hidden\]\)\) \{\s*padding-inline-start/);
  assert.match(read('layers.js'), /let add = null;\s*if \(holdsTemplateElements\(field\)\) \{/);
  // Dropping on the canvas follows the same rule.
  assert.match(canvas, /const holds = holdsTemplateElements\(target\);/);
  // Only a Div's outer 4 pixels drop beside it, empty or filled; the rest of it drops into it.
  assert.match(canvas, /if \(start < \(holds \? OUTER_EDGE : end\)\)[\s\S]*?if \(!holds \|\| end < OUTER_EDGE\)/);
});

test('only an empty Div has its icon, by a rule and never by a change to it', () => {
  for (const file of ['elements.js', 'history.js']) assert.doesNotMatch(read(file), /placeholder/i);
  assert.doesNotMatch(read('editor.css'), /__placeholder\[hidden\]/);
  assert.match(read('properties.css'), /:has\(> \.wex-admin-template-body-element\) > \.wex-admin-template-body-element__placeholder \{\s*display: none;/);
});

test('at a filled Div\'s edge a drop lands beside it, though its own elements cover that edge', () => {
  const at = (field, top, bottom, left = 0, right = 100) => Object.assign(field, { getBoundingClientRect: () => ({ top, bottom, left, right }) });
  const [a, b, c] = [at(element('a'), 0, 20), at(element('b'), 20, 40), at(element('c'), 40, 60)];
  const inner = at(element('inner', a), 0, 20);
  const outer = at(element('outer', inner, b), 0, 40);
  const root = at(element('root', outer, c), 0, 60);
  root.removeAttribute('data-template-element');
  const found = (inside, x, y) => { const edge = filledDivEdge(inside, x, y); return edge && `${edge.end ? 'after' : 'before'} ${edge.div.name}`; };
  // Where two Divs' edges meet, each has its own strip; past them the drop stays inside.
  assert.equal(found(a, 50, 2), 'before outer');
  assert.equal(found(a, 50, 6), 'before inner');
  assert.equal(found(a, 50, 10), null);
  assert.equal(found(b, 50, 30), null);
  assert.equal(found(b, 50, 38), 'after outer');
  // An element of the Main wrapper has no Div around it.
  assert.equal(found(c, 50, 41), null);
  // Beside another element, the Div's sides are its edges.
  at(outer, 0, 40, 0, 50);
  at(c, 0, 40, 50, 100);
  assert.equal(found(b, 2, 30), 'before outer');
  assert.equal(found(b, 48, 30), 'after outer');
  assert.equal(found(b, 25, 38), null);
  // Alone in a div whose elements stand side by side its sides are its edges too; reversed, the last comes first.
  at(c, 40, 60);
  at(outer, 0, 40);
  root.setAttribute('data-template-direction', 'row');
  assert.equal(found(b, 2, 30), 'before outer');
  root.setAttribute('data-template-direction', 'row-reverse');
  assert.equal(found(b, 2, 30), 'after outer');
});

test('while an element is dragged, the element that receives it has the blue outline', () => {
  assert.match(canvas, /setPlace\(holder, at\.parent\.getBoundingClientRect\(\)\);/);
  assert.match(canvas, /holder\.hidden = true;\s*drag = null;/);
  assert.match(css, /\[data-template-drop="holder"\] \{\s*outline: var\(--wex-outer-ring-width\) solid var\(--wex-outer-ring-color\);/);
});

test('where a dragged element lands is a thick bar inside that edge, at the start or the end', () => {
  for (const [kind, axis] of [['row', 'block'], ['column', 'inline']]) {
    const bar = 'var\\(--wex-space-8\\) solid var\\(--wex-outer-ring-color\\);';
    assert.match(css, new RegExp(`\\[data-template-drop="${kind}"\\] \\{\\s*border-${axis}-start: ${bar}`));
    assert.match(css, new RegExp(`\\[data-template-drop="${kind}"\\]\\[data-template-drop-end\\] \\{\\s*border-${axis}-start: 0;\\s*border-${axis}-end: ${bar}`));
  }
  assert.match(canvas, /drop\.toggleAttribute\('data-template-drop-end', Boolean\(beside\) && Boolean\(at\.before\) === isReversed\(at\.parent\)\);\s*setPlace\(drop, box\);/);
});

test('the others are at 50% once an element is selected, and the Div it is moved over returns to full', () => {
  assert.match(css, /:has\(\.wex-admin-template-body-element:is\(\[data-form-builder-selected\], \[data-template-moving\]\)\) \.wex-admin-template-body-element > :not\(\.wex-admin-template-body-element\),\n[^{]*\{\s*opacity: 0\.5;/);
  // A selected Main wrapper dims what the other ones hold, but the one pointed at.
  assert.match(css, /\.wex-admin-template-canvas:not\(\[data-form-builder-selected\], \[data-template-landing\]\) \.wex-admin-template-body-element > /);
  // Itself, what it holds and the Divs around it stay at full.
  assert.match(css, /:not\(\[data-template-dragging\]\) \.wex-admin-template-body-element:is\(\[data-form-builder-selected\], \[data-form-builder-selected\] \*, :has\(\[data-form-builder-selected\]\)\)/);
  // Only the receiving Div and those around it, never what it already holds.
  assert.match(css, /:is\(\[data-template-landing\], :has\(\[data-template-landing\]\)\) > :not\(\.wex-admin-template-body-element\) \{\s*opacity: 1;/);
  assert.match(canvas, /focusLanding\(wrapper \? null : at\?\.parent \?\? null\);/);
  assert.match(canvas, /removeAttribute\('data-template-dragging'\);\s*focusLanding\(null\);/);
});

test('the tabs and the browser hint are out of the way while an element moves', () => {
  assert.match(css, /\[data-template-dragging\] > \.wex-admin-template-control \{\s*opacity: 0;/);
  assert.match(canvas, /control\.move\.removeAttribute\('title'\);/);
  assert.match(canvas, /drag = null;\s*place\(chosen\);\s*place\(hovered\);/);
});

test('the Main wrapper and a Div show only their icon, indented by its Layers level; Text sample words, Image a picture', () => {
  assert.match(read('elements.js'), /wrapper\.append\(createTemplateStandIn\(document, 'root'\)\);/);
  assert.match(read('element-icons.js'), /if \(type === 'text'\) standIn\.append\(TEMPLATE_TEXT_STAND_IN\);\s*else standIn\.append\(type === 'image' \? createPlaceholderPicture\(document\) : createTemplateElementIcon\(document, type\)\);/);
  assert.match(read('media.css'), /\[data-template-element="image"\] > \.wex-admin-template-body-element__placeholder \{[^}]*background: var\(--wex-color-light-grey\);/);
  assert.match(canvas, /wrappers\.forEach\(\(wrapper\) => setLevels\(wrapper, 1\)\);/);
  assert.match(read('editor.css'), /padding-inline-start: calc\(var\(--wex-admin-template-level\) \* var\(--wex-editor-layers-indent\)\);/);
  assert.match(read('preview.css'), /\.wex-admin-template-canvas > \.wex-admin-template-body-element__placeholder \{\s*display: none;/);
  assert.match(read('preview.css'), /__placeholder \{\s*padding-inline-start: 0;/);
});

test('a small square tile with the moved element\'s icon and name follows the pointer', () => {
  assert.match(canvas, /createTemplateElementIcon\(document, isRoot\(field\) \? 'root' : field\.getAttribute\('data-template-element'\)/);
  assert.match(canvas, /if \(!drag\.moved\) carry\(drag\.field\);/);
  assert.match(canvas, /placeCarried\(event\.clientX, event\.clientY\);/);
  assert.match(canvas, /carried\.hidden = true;\s*holder\.hidden = true;\s*drag = null;/);
  assert.match(css, /\[data-template-drop="carried"\] \{\s*--wex-admin-template-control-width: var\(--wex-space-64\);\s*--wex-admin-template-control-height: var\(--wex-space-64\);/);
});

test('a shared row ends when one of its two fields moves away or something lands between them', () => {
  const [a, b, c] = [element('a'), element('b'), element('c')];
  a.setAttribute('data-field-row', 'first');
  b.setAttribute('data-field-row', 'second');
  const root = element('root', a, b, c);
  moveTemplateElement(c, root, a);
  assert.equal(a.getAttribute('data-field-row'), 'first');
  moveTemplateElement(c, root, b);
  assert.equal(a.getAttribute('data-field-row'), null);
  assert.equal(b.getAttribute('data-field-row'), null);
});

test('the canvas tab adds, moves and removes with the Layers\' own actions; the only Main wrapper just adds', () => {
  assert.match(canvas, /createTemplateElementMenu\(document, \(\) => control\.field, add, frame, /);
  assert.match(canvas, /control\.move\.hidden = !canLeaveTemplate\(field\);\s*control\.remove\.hidden = !canLeaveTemplate\(field\);/);
  for (const icon of ['plus', 'move', 'x']) assert.ok(systemIconNames.has(icon), icon);
  // A click selects and shows the settings; the same press on the tab never does.
  assert.match(canvas, /if \(field\) editor\.choose\(field, true\);/);
  // Everything else done on the canvas shows Layers: opening the plus, adding, moving and removing (Owner-directed).
  assert.match(read('form-editor.js'), /showTab\(settings \? 'general' : 'layers'\);/);
  assert.match(canvas, /opened: \(\) => \{ if \(control\.field\) editor\.choose\(control\.field, false\);/);
  assert.equal((canvas.match(/editor\.choose\([^;]*, true\);/g) ?? []).length, 1);
  // Keyboard: the arrows move it, Escape drops a dragged one where it was.
  assert.match(canvas, /event\.key === 'ArrowUp' \|\| event\.key === 'ArrowLeft'/);
  assert.match(canvas, /if \(event\.key !== 'Escape' \|\| !drag\) return;/);
});

test('a collapsed Editor opens on Editor from a click on an element, and on Layers from its handle', () => {
  const editor = read('form-editor.js');
  assert.match(editor, /if \(settings && !closedByPress\) setCollapsed\(false\);/);
  // The handle, dragged (before its rows are measured) or clicked.
  assert.match(editor, /if \(collapsed\) showTab\('layers'\);\s*const held/);
  assert.match(editor, /if \(collapsed\) showTab\('layers'\);\s*setCollapsed\(!collapsed\);/);
});

test('while an element is edited, the heading says so and its own tabs replace the Editor\'s, in the same WEX mode', () => {
  const editor = read('form-editor.js');
  assert.match(editor, /= \/\*\* @type \{const\} \*\/ \(\[\['settings', 'Settings'\], \['advanced', 'Advanced'\]\]\)/);
  assert.match(editor, /tabs\.hidden = key === 'general' \|\| key === 'conditions';\s*editingTabs\.hidden = key !== 'general';/);
  assert.match(editor, /name\.textContent = !conditions\.element\.hidden \? 'Display Conditions' : editing \? `Editing \$\{templateLayerName\(selected\)\}` : label;/);
  // The heading takes the full width: a back chevron that returns to Layers, then the label at the end.
  assert.match(editor, /editing \? 'Back to Layers' : 'Close editor'\);\s*back\.append\(createSystemIcon\(document, editing \? 'chevron-left' : 'x'\)\);\s*if \(editing\) \{\s*back\.addEventListener\('click', \(event\) => \{\s*showTab\('layers'\);/);
  // Not editing, an x is there that closes the editor, as Cancel does (Owner-directed, 28 December 2026).
  assert.match(editor, /\} else back\.addEventListener\('click', leave\);/);
  assert.match(read('editor.js'), /leaveEditor = \(\) => \{[\s\S]*?leave\(\);\s*addNew\.button\.focus\(\);\s*if \(id\) toCard\(id\);/);
  assert.match(editor, /back\.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';/);
  assert.match(editor, /heading\.append\(back, name\);/);
  assert.match(read('editor.css'), /\.wex-admin-template-editing-heading \{\s*inline-size: 100%;\s*justify-content: space-between;/);
  // The chevron's circle starts on the content line, with the tabs: nothing shifts it.
  assert.doesNotMatch(read('editor.css'), /\.wex-admin-template-editing-heading > \.wex-button/);
  // One builder makes both rows, so they never differ; no layout of its own.
  assert.equal((editor.match(/= editorTabs\(document, /g) ?? []).length, 2);
  // Layout and Advanced sections stay out; their styles are kept.
  assert.doesNotMatch(editor, /createFieldOptions|wex-admin-accordion/);
  assert.match(read('editor.css'), /:is\(\.wex-admin-accordion__header, \.wex-admin-accordion__panel\)/);
});

test('while an element is edited, a dropdown under the heading holds the whole layer tree and edits the layer chosen', () => {
  const editor = read('form-editor.js');
  const picker = read('layer-picker.js') + read('picker.js');
  assert.match(editor, /unit\.append\(header, pagePicker\.element, picker\.element, tabs, editingTabs, panels\);/);
  assert.match(editor, /for \(const \{ element \} of \[pagePicker, picker\]\) element\.hidden = key !== 'general';/);
  assert.match(editor, /createTemplateLayerPicker\(document, \(field\) => \{ choose\(field\); showTab\('general'\); \}\)/);
  // The whole tree, every level.
  assert.match(picker, /for \(const child of templateElementsIn\(field\)\) add\(child, depth \+ 1\);/);
  // The existing select and its menu.
  assert.match(picker, /'wex-admin-outlined-field wex-admin-choice-field wex-admin-template-layer-picker'/);
  assert.match(picker, /'wex-dropdown-menu--default wex-admin-choice-field__menu'/);
  // What holds elements has Layers' plus there too, and the element added is edited.
  assert.match(picker, /if \(holdsTemplateElements\(field\)\) row\.append\(\.\.\.plusFor\(field, label, row\)\);/);
  assert.match(picker, /createTemplateElementMenu\(document, \(\) => field, plus, row,/);
  assert.match(picker, /onPick\(element\);/);
  // Escape closes only the elements, then the dropdown.
  assert.match(read('element-menu.js'), /event\.preventDefault\(\); toggle\.focus\(\); close\(\);/);
  assert.match(picker, /menu\.hidden \|\| event\.defaultPrevented/);
  assert.match(read('layer-picker.css'), /inline-size: 100%;/);
  assert.match(read('layer-picker.css'), /background: var\(--wex-search-input-default-background\);/);
  // The layer it shows is the selected layer's blue, not its chevron.
  assert.match(read('layer-picker.css'), /__trigger > :not\(:last-child\) \{\s*color: var\(--wex-editor-layers-selected-foreground\);/);
  // The heading has 8px above it and below it.
  assert.match(read('layer-picker.css'), /padding-block-end: var\(--wex-space-8\);/);
  assert.match(read('layer-picker.css'), /padding-block-start: var\(--wex-space-8\);/);
  // The tabs stay the full width strip, which divides the Editor by itself; the one line is above the picker.
  assert.equal((read('layer-picker.css').match(/border-block/g) ?? []).length, 1);
  assert.match(read('layer-picker.css'), /> \.wex-admin-quick-actions__header \{[^}]*border-block-end: var\(--wex-border-width-default\) solid var\(--wex-color-border-subtle\);/);
});

test('a new element is the selected one, added on the canvas or from Layers', () => {
  assert.match(read('element-menu.js'), /const element = target \? addTemplateElement\(target, type, label\) : null;\s*close\(\);\s*if \(element\) on\.added\(element\);/);
  assert.match(canvas, /added: \(element\) => \{ editor\.choose\(element, false\);/);
  assert.match(read('layers.js'), /added: onSelect \}/);
});

test('the selected layer ends with a pencil that shows its settings, whatever its other actions fold into', () => {
  const layers = read('layers.js');
  assert.match(layers, /row\.append\(createTemplateActions\([^;]*;[^;]*?if \(field === selected && !placing\) \{[\s\S]*?createSystemIcon\(document, 'pencil-square'\)[\s\S]*?onEdit\(\);[\s\S]*?row\.append\(edit\);/);
  assert.equal((read('layers.css').match(/icon-only--small:not\(\.wex-admin-template-layer__edit\) \{\s*display: none;/g) ?? []).length, 2);
  assert.match(read('form-editor.js'), /showTab\('general'\);/);
});

test('the tab answers as one shape, and its dropdown opens inside the outline, which grows to hold it', () => {
  // The state colours the shape's two halves; no button in it has a background of its own.
  assert.match(css, /__tab:has\(> \.wex-admin-template-control__button:hover:not\(:active, \[aria-expanded="true"\]\)\)::after \{\s*background: var\(--wex-color-background-accent-hover\);/);
  assert.doesNotMatch(css, /__button[^{,]*\{[^}]*background: var/);
  assert.match(css, /__button:focus-visible \{\s*outline: 0;/);
  // At rest it is the outline's own blue, by the same token (Owner-directed).
  assert.match(css, /border-end-end-radius: var\(--wex-radius-small\);\s*background: var\(--wex-outer-ring-color\);/);
  // Both halves round both lower corners, so neither pokes out of the other.
  assert.match(css, /border-end-start-radius: var\(--wex-radius-small\);\s*border-end-end-radius: var\(--wex-radius-small\);/);
  assert.match(css, /:has\(> \.wex-admin-template-element-menu:not\(\[hidden\]\)\) \{[^}]*block-size: auto;\s*min-block-size: var\(--wex-admin-template-control-height\);/);
});

test('on the canvas the dropdown has no border of its own and its elements stand four in a row', () => {
  assert.match(css, /template-control > \.wex-admin-template-element-menu \{[^}]*border-color: transparent;\s*background: transparent;\s*box-shadow: none;/);
  // The overlay is the top bar's dark blue, solid, with white icons and labels.
  assert.match(css, /min-block-size: var\(--wex-admin-template-control-height\);[^}]*background:[^;}]*var\(--wex-color-background-accent-hover\);/);
  // Its gloss is white at the Overlay Glass tint, from both lower corners.
  assert.match(css, /control-shine:\s*color-mix\(in srgb, var\(--wex-color-on-accent\) var\(--wex-overlay-glass-tint\), transparent\),/);
  // It keeps to the sides, never behind the icons or labels.
  assert.match(css, /radial-gradient\(farthest-side at bottom left, [^;]* left \/ var\(--wex-admin-template-control-side\) 100% no-repeat,\s*radial-gradient\(farthest-side at bottom right, [^;]* right \/ var\(--wex-admin-template-control-side\) 100% no-repeat,/);
  assert.match(css, /element-menu \.wex-button \{[^}]*--wex-button-foreground-default: var\(--wex-color-on-accent\);/);
  assert.match(css, /element-menu > \.wex-admin-template-element-grid \{\s*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(read('layers.css'), /element-grid \{[^}]*repeat\(3, minmax\(0, 1fr\)\)/);
});

test('every element opens the one shared frame at its full size, however narrow the element is', () => {
  // One frame for all: the selected element's; a pointed-at one is selected first and opens the same.
  assert.equal((canvas.match(/createTemplateElementMenu\(/g) ?? []).length, 1);
  assert.match(canvas, /editor\.choose\(hovered\.field, false\);\s*chosen\.add\.click\(\);/);
  // The dropdown keeps its own width, which the frame grows to; never the other way round.
  assert.match(css, /template-control > \.wex-admin-template-element-menu \{[^}]*inline-size: var\(--wex-admin-shell-sidebar-expanded\);/);
  assert.doesNotMatch(css, /template-control > \.wex-admin-template-element-menu \{[^}]*max-inline-size/);
  assert.match(canvas, /Math\.max\(at\.width, menu\.offsetWidth\)/);
  assert.match(read('layers.css'), /\.wex-dropdown-menu--default\.wex-admin-template-element-menu:focus-visible \{ outline: 0; \}/);
});

test('the canvas controls lie over the page, take their colours and sizes from tokens, and are gone in preview', () => {
  assert.match(canvas, /main\.append\(frame\);/);
  assert.match(css, /> :is\(\.wex-admin-template-control, \.wex-admin-template-drop\) \{\s*position: absolute;[^}]*pointer-events: none;/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b[1-9]\d*(px|rem|deg)\b/);
  assert.match(css, /:has\(\[data-template-previewing\]\) \.wex-admin-template-main > \.wex-admin-template-control \{\s*display: none;/);
  assert.match(css, /:has\(\[data-template-previewing\]\) \.wex-admin-template-main > \.wex-admin-product-editor \{\s*pointer-events: none;/);
});

test('while an element is dragged, a filled Div and the Main wrapper show their icon without taking room', () => {
  const rule = /\.wex-admin-template-main\[data-template-dragging\] [^{]*__placeholder \{([^}]*)\}/.exec(read('properties.css'))[1];
  for (const part of [/position: absolute;/, /display: flex;/, /pointer-events: none;/]) assert.match(rule, part);
});

test('the tab never covers an element as small as an Icon, so a click still opens its settings', () => {
  const tab = { width: 72, height: 24 };
  assert.equal(tabPlace({ width: 24, height: 24 }, tab, false), 'beside');
  assert.equal(tabPlace({ width: 24, height: 24 }, tab, true), 'under');
  // One with room to be clicked beside or below the tab keeps it at its top centre.
  assert.equal(tabPlace({ width: 780, height: 36 }, tab, false), 'in');
  assert.equal(tabPlace({ width: 64, height: 64 }, tab, false), 'in');
});
