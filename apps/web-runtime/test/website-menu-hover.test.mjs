import assert from 'node:assert/strict';
import test from 'node:test';

import { hoverHeaderMenus } from '../src/website/website-scroll.js';

class Target extends EventTarget {
  marks = new Map();
  focused = false;
  rect = { left: 100, right: 124, top: 300, bottom: 324 };
  getAttribute(name) { return this.marks.get(name) ?? null; }
  setAttribute(name, value) { this.marks.set(name, value); }
  removeAttribute(name) { this.marks.delete(name); }
  contains(target) { return target === this; }
  matches(selector) { return selector === ':focus-visible' ? this.focused : this.open; }
  querySelector() { return this.focused ? this : null; }
  getBoundingClientRect() { return this.rect; }
}

function fixture({ hover = true, small = true, fallback = false } = {}) {
  const document = new Target();
  const media = new Target();
  media.matches = hover;
  const bar = new Target();
  bar.small = small;
  bar.hasAttribute = () => bar.small;
  const opener = new Target();
  const panel = new Target();
  panel.rect = { left: 80, right: 400, top: 100, bottom: 292 };
  panel.open = false;
  panel.showPopover = ({ source }) => { assert.equal(source, opener); panel.open = true; panel.dispatchEvent(new Event('toggle')); };
  panel.hidePopover = () => { panel.open = false; panel.dispatchEvent(new Event('toggle')); };
  const full = new Target();
  full.open = false;
  const menu = { querySelector: (selector) => (selector === ':scope > [data-wex-full]' ? full : panel) };
  const details = new Target();
  details.open = false;
  details.parentElement = menu;
  opener.tagName = fallback ? 'SUMMARY' : 'BUTTON';
  opener.parentElement = fallback ? details : menu;
  bar.querySelectorAll = () => [opener];
  const view = { document, matchMedia: (query) => { assert.equal(query, '(hover: hover) and (pointer: fine)'); return media; } };
  const stop = hoverHeaderMenus(view, bar);
  const send = (target, type, fields = {}) => target.dispatchEvent(Object.assign(new Event(type), fields));
  const enter = (pointerType = 'mouse') => send(opener, 'pointerenter', { pointerType });
  const move = (clientX, clientY, pointerType = 'mouse') => send(document, 'pointermove', { clientX, clientY, pointerType });
  return { opener, panel, full, document, media, bar, details, send, enter, move, stop };
}

test('hover opens only the shrunk plus for a mouse on a hover-capable fine pointer device', () => {
  for (const options of [{ hover: false }, { small: false }, {}]) {
    const f = fixture(options);
    for (const pointer of ['touch', 'pen']) { f.enter(pointer); assert.equal(f.panel.open, false); }
    f.enter();
    assert.equal(f.panel.open, options.hover !== false && options.small !== false);
    assert.equal(f.opener.focused, false);
    f.stop();
  }
});

test('the pointer can cross the existing gap in both directions; leaving closes the native panel', () => {
  const f = fixture();
  for (const rect of [f.panel.rect, { left: 80, right: 400, top: 332, bottom: 500 }]) {
    f.panel.rect = rect;
    f.enter();
    f.move(110, rect.top < 300 ? 296 : 328);
    assert.equal(f.panel.open, true);
    f.move(200, rect.top + 10);
    assert.equal(f.panel.open, true);
    f.move(500, 600);
    assert.equal(f.panel.open, false);
    assert.equal(f.opener.getAttribute('aria-expanded'), 'false');
  }
  f.stop();
});

test('keyboard focus retains a hovered panel until focus and the pointer have both left', () => {
  const f = fixture();
  f.enter();
  f.panel.focused = true;
  f.move(500, 600);
  assert.equal(f.panel.open, true);
  f.panel.focused = false;
  f.send(f.document, 'focusout', { relatedTarget: null });
  assert.equal(f.panel.open, false);
  f.stop();
});

test('clicking hands dismissal to the browser; native Escape closure permits another hover', () => {
  const f = fixture();
  f.enter();
  f.send(f.opener, 'click');
  f.move(500, 600);
  assert.equal(f.panel.open, true);
  f.panel.hidePopover();
  f.enter();
  assert.equal(f.panel.open, true);
  assert.equal(f.opener.getAttribute('aria-expanded'), 'true');
  f.stop();
});

test('leaving the document, losing hover capability and cleanup close only a hover-owned panel', () => {
  for (const leave of [(f) => f.send(f.document, 'pointerleave'), (f) => { f.media.matches = false; f.send(f.media, 'change'); }, (f) => { f.bar.small = false; f.move(110, 310); }]) {
    const f = fixture();
    f.enter(); leave(f);
    assert.equal(f.panel.open, false);
    f.stop();
  }
  const f = fixture();
  f.enter(); f.stop();
  assert.equal(f.panel.open, false);
  assert.equal(f.opener.getAttribute('aria-expanded'), null);
  f.enter(); assert.equal(f.panel.open, false);
});

test('the full screen menu opened from a hovered panel stays while the pointer moves over it, and the panel goes after it', () => {
  const f = fixture();
  f.enter();
  // More is in the panel, so closing the panel would close the full screen menu with it.
  f.full.open = true;
  f.move(500, 600);
  f.send(f.document, 'pointerleave');
  f.send(f.document, 'focusout', { relatedTarget: null });
  assert.equal(f.panel.open, true);
  f.full.open = false;
  f.move(500, 600);
  assert.equal(f.panel.open, false);
  f.stop();
});

test('the older browser details fallback also opens on mouse hover and closes outside', () => {
  const f = fixture({ fallback: true });
  f.enter(); assert.equal(f.details.open, true);
  f.move(500, 600); assert.equal(f.details.open, false);
  f.stop();
});
