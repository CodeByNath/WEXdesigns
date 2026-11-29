import assert from 'node:assert/strict';
import test from 'node:test';

test('combo tabs are produced from the names: renamed, added and removed, each combo keeping its own content', async () => {
  const { createComboTabs, setComboTabs } = await import('../src/admin-station-product-combo-tabs.js');
  class Element {
    constructor() { this.children = []; this.attributes = {}; this.events = {}; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, handler) { this.events[name] = handler; }
  }
  const document = { createElement: () => new Element() };
  const groups = [{ label: 'A' }, { label: 'B' }];
  const { tabs, panel } = createComboTabs(document, { tabsClass: 't', label: 'Combo test groups', panelClass: 'p', groups, content: (group) => [{ of: group.label }] });
  const root = { querySelectorAll: () => [tabs] };
  const names = () => tabs.children.map((button) => button.textContent);
  assert.deepEqual(names(), ['A', 'B']);

  setComboTabs(root, [{ key: '0', name: 'Reef' }, { key: '1', name: '  ' }, { key: 'new-9', name: 'Third' }, { key: 'new-10', name: '' }], ['A', 'B']);
  assert.deepEqual(names(), ['Reef', 'B', 'Third']);
  assert.equal(panel.attributes['aria-label'], 'Reef');

  tabs.children[2].events.click();
  assert.deepEqual(panel.children, [], 'a new combo has no content yet');
  assert.deepEqual(tabs.children.map((button) => button.attributes['aria-pressed']), ['false', 'false', 'true']);

  setComboTabs(root, [{ key: '1', name: 'Balloon' }], ['A', 'B']);
  assert.deepEqual(names(), ['Balloon']);
  assert.deepEqual(panel.children, [{ of: 'B' }], 'the remaining combo keeps its own content');
});

test('an editor follows the chosen combo, the combos and Type', async () => {
  const { createComboTabs, setComboTabs } = await import('../src/admin-station-product-combo-tabs.js');
  class Element {
    constructor() { this.children = []; this.attributes = {}; this.events = {}; }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, handler) { this.events[name] = handler; }
  }
  const changes = [];
  const { tabs } = createComboTabs({ createElement: () => new Element() }, { tabsClass: 't', label: 'Combo test groups', panelClass: 'p', groups: [{ label: 'A' }, { label: 'B' }], content: () => [], onChange: ({ selected, combos, isCombo }) => changes.push([selected, combos.length, isCombo]) });
  tabs.children[1].events.click();
  setComboTabs({ querySelectorAll: () => [tabs] }, [{ key: '0', name: 'A' }], ['A', 'B'], false);
  assert.deepEqual(changes, [['0', 2, true], ['1', 2, true], ['0', 1, false]]);
});
