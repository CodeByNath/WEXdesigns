(() => {
'use strict';
/**
 * What a published Header does while its page is scrolled (ADR 0057). With `website-full-menu.js` the one script a website gets from WEX: a fixed file of the
 * Studio release, the same for every website. This part reads only the marks of the Main wrapper and sets its state as marks. The website CSS draws
 * each state. It has no import, so that `scripts/website-script.mjs` can make that file from it as it stands.
 */

/** From where on, in pixels past its own place, it goes to the bottom, and it comes back to the top. */
const DOWN = 440;
const UP = 360;
/** A Header that shrinks goes away with the page. How far past its own end the bar comes in, and where it leaves again on the way back. */
const COME = 140;
const LEAVE = 100;
/** How long the bar takes to come in and to leave, in milliseconds. */
const IN = { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
const OUT = { duration: 260, easing: 'ease-in' };
/** The room around a Header that has shrunk, as the website CSS has it. */
const EDGE = 16;

/** Follows every Header of a page that stays on screen, until what it returns is called. @param {Window} view */
function scrollHeaders(view) {
  const stops = [...view.document.querySelectorAll('[data-wex-template][data-wex-scroll-stay]')].map((bar) => followHeader(view, /** @type {HTMLElement} */ (bar)));
  return () => stops.forEach((stop) => stop());
}

/** @param {Window} view @param {HTMLElement} bar the Main wrapper @returns {() => void} */
function followHeader(view, bar) {
  const { document } = view;
  const stopHover = hoverHeaderMenus(view, bar);
  /** @param {string} name */
  const does = (name) => bar.hasAttribute(`data-wex-scroll-${name}`);
  /** @param {string} name */
  const is = (name) => bar.hasAttribute(`data-wex-${name}`);
  /** @param {string} name @param {boolean} on */
  const set = (name, on) => { bar.toggleAttribute(`data-wex-${name}`, on); };
  // Stands in its place while it is fixed, so that the page does not move.
  const space = document.createElement('div');
  space.setAttribute('data-wex-scroll-space', '');
  /** On its way in or out of the window. @type {Animation | null} */
  let moving = null;
  let leaving = false;
  let width = view.innerWidth;
  let asked = 0;
  const isStill = () => view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = () => Number.parseFloat(view.getComputedStyle(bar).getPropertyValue('--wex-website-top')) || 0;

  /** The top of the website's footer in the window: what the website marks as it, or else the last one of the page. */
  const footerTop = () => {
    const footer = document.querySelector('[data-wex-website-footer]')
      ?? [...document.querySelectorAll('footer')].filter((each) => !bar.closest('[data-wex-part]')?.contains(each)).pop();
    return footer ? footer.getBoundingClientRect().top : Infinity;
  };

  const wanted = () => {
    const place = is('fixed') ? space : bar;
    const past = top() - place.getBoundingClientRect().top;
    const height = place.offsetHeight;
    const fixed = does('shrink') ? past > height + (is('fixed') ? LEAVE : COME) : past > 0;
    const footer = footerTop();
    return {
      fixed,
      // The Header's own place is in the window: nothing may be in its way.
      back: past <= height,
      bottom: fixed && does('bottom') && footer >= view.innerHeight && past > (is('bottom') ? UP : DOWN),
      // Never while the keyboard is in it.
      away: fixed && does('hide') && footer <= top() + bar.offsetHeight + (does('shrink') ? EDGE : 0) && !bar.querySelector(':focus-visible'),
    };
  };

  /** A menu does not stay open while the bar around it changes. */
  const closeMenus = () => {
    for (const panel of bar.querySelectorAll('[popover]')) if (/** @type {HTMLElement} */ (panel).hidePopover) try { /** @type {HTMLElement} */ (panel).hidePopover(); } catch { /* It was not open. */ }
    for (const opened of bar.querySelectorAll('details[open]')) opened.removeAttribute('open');
  };

  const stopMoving = () => { moving?.cancel(); moving = null; leaving = false; };

  /** The Header as it was made, in its place. */
  const settle = () => { stopMoving(); for (const name of ['fixed', 'small', 'bottom', 'away']) set(name, false); space.remove(); };

  /** @param {boolean} bottom */
  const fix = (bottom) => {
    if (!is('fixed')) { space.style.blockSize = `${bar.getBoundingClientRect().height}px`; bar.after(space); }
    set('fixed', true);
    set('small', does('shrink'));
    set('bottom', bottom);
  };

  /** Just outside the window, at the end it is at. It must not be moving. */
  const outside = () => { const at = bar.getBoundingClientRect(); return `0 ${is('bottom') ? view.innerHeight - at.top : -at.bottom}px`; };

  const comeIn = () => {
    moving = bar.animate([{ translate: outside() }, { translate: '0 0' }], IN);
    moving.onfinish = () => { moving = null; ask(); };
  };

  /** Out from where it is now, which may be halfway in; then in again at the end it is wanted at, if it still is. */
  const goOut = () => {
    closeMenus();
    const now = view.getComputedStyle(bar).translate;
    stopMoving();
    leaving = true;
    moving = bar.animate([{ translate: now === 'none' ? '0 0' : now }, { translate: outside() }], { ...OUT, fill: 'forwards' });
    moving.onfinish = () => {
      const next = wanted();
      if (!next.fixed) { settle(); return; }
      stopMoving();
      fix(next.bottom);
      comeIn();
    };
  };

  /** @param {boolean} scrolled */
  const update = (scrolled) => {
    const next = wanted();
    const animated = scrolled && !isStill();
    if (next.fixed && !is('fixed')) {
      closeMenus();
      fix(next.bottom);
      if (animated && does('shrink')) comeIn();
    } else if (!next.fixed && is('fixed')) {
      if (!animated || !does('shrink') || next.back) { closeMenus(); settle(); return; }
      if (!leaving) goOut();
    } else if (next.bottom !== is('bottom') && !leaving) {
      if (animated) goOut();
      else { closeMenus(); set('bottom', next.bottom); }
    }
    if (next.away && !is('away')) closeMenus();
    set('away', next.away);
  };

  const ask = () => { if (!asked) asked = view.requestAnimationFrame(() => { asked = 0; update(true); }); };
  // Another width is another Header, whose own height is measured again; a phone's address bar only changes the height.
  const resized = () => {
    if (view.innerWidth !== width) { width = view.innerWidth; settle(); update(false); } else ask();
  };
  view.addEventListener('scroll', ask, { passive: true });
  view.addEventListener('resize', resized);
  update(false);
  return () => {
    stopHover();
    view.removeEventListener('scroll', ask);
    view.removeEventListener('resize', resized);
    if (asked) view.cancelAnimationFrame(asked);
    settle();
  };
}

/** The shrunk Header's plus opens on a mouse hover too (Owner, 29 December 2026). Native click/tap and keyboard opening stay in charge.
 * The space between the button and its panel stays traversable, with no new delay or visual values.
 * @param {Window} view @param {HTMLElement} bar @returns {() => void} */
function hoverHeaderMenus(view, bar) {
  const stops = [...bar.querySelectorAll('[data-wex-menu-behind] > button[data-wex-menu-plus], [data-wex-menu-behind] > details > summary[data-wex-menu-plus]')].map((element) => {
    const opener = /** @type {HTMLElement} */ (element);
    const details = opener.tagName === 'SUMMARY' ? /** @type {HTMLDetailsElement} */ (opener.parentElement) : null;
    const menu = details?.parentElement ?? opener.parentElement;
    const panel = /** @type {HTMLElement | null} */ (menu?.querySelector(':scope > [popover]:not([data-wex-full])'));
    if (!panel || (!details && !panel.showPopover)) return () => {};
    // More opens it from inside the panel, so the browser closes it with the panel.
    const full = /** @type {HTMLElement | null} */ (menu?.querySelector(':scope > [data-wex-full]'));
    const media = view.matchMedia('(hover: hover) and (pointer: fine)');
    let owned = false;
    let outside = false;
    const expanded = opener.getAttribute('aria-expanded');
    const covered = () => Boolean(!details && full?.matches(':popover-open'));
    const open = () => details ? details.open : panel.matches(':popover-open');
    /** @param {Node | null} target */
    const holds = (target) => Boolean(target && (opener.contains(target) || panel.contains(target)));
    const focused = () => Boolean(opener.matches(':focus-visible') || panel.querySelector(':focus-visible'));
    const close = () => {
      if (!owned) return;
      owned = false;
      if (!open()) return;
      if (details) details.open = false; else panel.hidePopover();
    };
    /** @param {Event} event */
    const enter = (event) => {
      if (/** @type {PointerEvent} */ (event).pointerType !== 'mouse' || !media.matches || !bar.hasAttribute('data-wex-small') || open()) return;
      [owned, outside] = [true, false];
      // Pass the native invoker so Escape restores its focus as on a click; no focus is moved on hover.
      if (details) details.open = true; else panel.showPopover({ source: opener });
    };
    /** Mouse movement is followed across the actual gap, whether the panel is above or below the Header. @param {Event} event */
    const moved = (event) => {
      if (!owned || covered() || /** @type {PointerEvent} */ (event).pointerType !== 'mouse') return;
      if (!media.matches || !bar.hasAttribute('data-wex-small')) { close(); return; }
      const { clientX: x, clientY: y } = /** @type {PointerEvent} */ (event);
      const a = opener.getBoundingClientRect();
      const b = panel.getBoundingClientRect();
      outside = !holds(/** @type {Node | null} */ (event.target)) && !(x >= Math.min(a.left, b.left) && x <= Math.max(a.right, b.right) && y >= Math.min(a.top, b.top) && y <= Math.max(a.bottom, b.bottom));
      if (outside && !focused()) close();
    };
    const left = () => { outside = true; if (!focused() && !covered()) close(); };
    /** Click and keyboard activation hand the lifetime back to the browser. */
    const clicked = () => { owned = false; };
    /** @param {Event} event */
    const blurred = (event) => { if (outside && !covered() && !holds(/** @type {Node | null} */ (/** @type {FocusEvent} */ (event).relatedTarget))) close(); };
    const changed = () => { if (!media.matches) close(); };
    const toggled = () => {
      if (!details) opener.setAttribute('aria-expanded', String(open()));
      if (!open()) owned = false;
    };
    const toggleTarget = details ?? panel;
    opener.addEventListener('pointerenter', enter);
    opener.addEventListener('click', clicked);
    toggleTarget.addEventListener('toggle', toggled);
    view.document.addEventListener('pointermove', moved);
    view.document.addEventListener('pointerleave', left);
    view.document.addEventListener('focusout', blurred);
    media.addEventListener('change', changed);
    return () => {
      close();
      opener.removeEventListener('pointerenter', enter);
      opener.removeEventListener('click', clicked);
      toggleTarget.removeEventListener('toggle', toggled);
      view.document.removeEventListener('pointermove', moved);
      view.document.removeEventListener('pointerleave', left);
      view.document.removeEventListener('focusout', blurred);
      media.removeEventListener('change', changed);
      if (expanded === null) opener.removeAttribute('aria-expanded'); else opener.setAttribute('aria-expanded', expanded);
    };
  });
  return () => stops.forEach((stop) => stop());
}

/**
 * The full screen menu of a published Menu (ADR 0058): its tabs, its groups and its button to close it. It is in the website's one script with
 * `website-scroll.js`, and like it reads only marks, sets its state as marks and has no import. The website CSS draws it. Until it has run
 * the Menu has no More, and everything is in what the menu button opens.
 */

/** How long a tab's own scrolling is not taken for the reader's, in milliseconds. */
const SETTLE = 700;

/** The part of the screen's height, from its bottom, that a group too high for the screen is given from its first content on (Owner, 31 December 2026). */
const TALL = 0.6;

/** The bubble over a picture (ADR 0059) or in a button (ADR 0061) pops when it is pressed, and may rise again once the pointer and the keyboard have left it. A link is not
 * held back for it. The website CSS draws the bubble. @param {ParentNode} within @param {string} selector those with a bubble
 * @param {string} POPPED their mark once it has popped @returns {() => void} */
function readyBubbles(within, selector, POPPED) {
  const cards = [...within.querySelectorAll(selector)];
  /** Those the pointer is on, by its own coming and going: in the Studio's Preview, a frame, `:hover` does not say it to a script. @type {Set<Element>} */
  const over = new Set();
  /** @param {Event} event */
  const enter = ({ currentTarget }) => { over.add(/** @type {Element} */ (currentTarget)); };
  /** @param {Event} event */
  const pop = ({ currentTarget }) => /** @type {Element} */ (currentTarget).setAttribute(POPPED, '');
  /** Not while the drops still fly. @param {Event} event */
  const leave = ({ currentTarget, type }) => {
    const card = /** @type {Element} */ (currentTarget);
    if (type === 'pointerleave') over.delete(card);
    const flying = card.getAnimations({ subtree: true }).some((each) => /** @type {CSSAnimation} */ (each).animationName?.endsWith('-burst'));
    if (!flying && !over.has(card) && !card.matches(':focus-visible')) card.removeAttribute(POPPED);
  };
  const LEAVES = ['pointerleave', 'blur', 'animationend'];
  for (const card of cards) { card.addEventListener('pointerenter', enter); card.addEventListener('click', pop); for (const name of LEAVES) card.addEventListener(name, leave); }
  return () => cards.forEach((card) => {
    card.removeEventListener('pointerenter', enter);
    card.removeEventListener('click', pop);
    for (const name of LEAVES) card.removeEventListener(name, leave);
    card.removeAttribute(POPPED);
  });
}

/** Readies every button that fills with a bubble, until what it returns is called. @param {Window} view */
const buttonBubbles = (view) => readyBubbles(view.document, '[data-wex-bubble]', 'data-wex-bubble-popped');

/** Readies every full screen menu of a page, until what it returns is called. @param {Window} view */
function fullMenus(view) {
  const stops = [...view.document.querySelectorAll('[data-wex-full]')].map((full) => readyFullMenu(view, /** @type {HTMLElement} */ (full)));
  return () => stops.forEach((stop) => stop());
}

/** @param {Window} view @param {HTMLElement} full @returns {() => void} */
function readyFullMenu(view, full) {
  const { document } = view;
  const menus = full.closest('[data-wex-menus]');
  const bar = full.querySelector('[data-wex-full-tabs]');
  const holder = full.querySelector('[data-wex-full-groups]');
  const cross = full.querySelector('[data-wex-full-close]');
  const groups = /** @type {HTMLDetailsElement[]} */ ([...full.querySelectorAll('[data-wex-full-group]')]);
  if (!menus || !bar || !holder || !cross || !full.showPopover) return () => {};
  /** Until when scrolling is a tab's. */
  let settled = 0;
  /** Whether the pointer has moved since it opened: one that only rests where the menu came up lights nothing. */
  let moved = false;
  /** Whether the pointer is on the groups. */
  let over = false;

  const button = () => { const made = document.createElement('button'); made.type = 'button'; return made; };
  /** @param {Element} group */
  const head = (group) => /** @type {HTMLElement} */ (group.querySelector('[data-wex-full-head]'));
  /** On a small device the chosen group comes to the top; on a wide one the page goes to it. The website CSS says which. */
  const moves = () => view.getComputedStyle(full).getPropertyValue('--wex-template-full-moves').trim() === '1';
  /** @returns {ScrollBehavior} */
  const how = () => (view.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  const tabs = groups.map((group) => {
    const tab = button();
    tab.setAttribute('data-wex-full-tab', '');
    // Its words as the heading has them, without the icon.
    tab.append(...[...head(group).children].filter((each) => each.getAttribute('data-wex-type') !== 'icon').map((each) => each.cloneNode(true)));
    tab.addEventListener('click', () => choose(group));
    return tab;
  });

  /** One group is lit and the website CSS dims the others, for a mouse only; with none lit, none is dim. @param {Element | null | undefined} group */
  const light = (group) => { for (const each of groups) if (each === group) each.setAttribute('data-wex-full-lit', ''); else each.removeAttribute('data-wex-full-lit'); };
  /** The light goes along with what is read or has the keyboard, but never comes back by itself. @param {Element | null | undefined} group */
  const follow = (group) => { if (group && groups.some((each) => each.hasAttribute('data-wex-full-lit'))) light(group); };

  /** @param {Element} group @param {ScrollBehavior} [behavior] */
  const mark = (group, behavior = how()) => {
    const chosen = tabs[groups.indexOf(/** @type {HTMLDetailsElement} */ (group))];
    for (const tab of tabs) if (tab === chosen) tab.setAttribute('aria-current', 'true'); else tab.removeAttribute('aria-current');
    if (chosen) bar.scrollTo({ left: chosen.offsetLeft - (bar.clientWidth - chosen.offsetWidth) / 2, behavior });
    if (!over) follow(group);
  };

  /** An opened group comes into sight, and one that is wholly in sight stays. Cut off below, its last item comes to the bottom; cut off above, its heading comes under
   * the tabs. One too high for the screen has its first content brought to the middle, unless that is higher already. @param {Element} group */
  const bring = (group) => {
    const { bottom, height } = full.getBoundingClientRect();
    const top = (bar.parentElement ?? bar).getBoundingClientRect().bottom;
    const box = group.getBoundingClientRect();
    let by = 0;
    if (box.height > bottom - top) {
      const from = (head(group).nextElementSibling ?? group).getBoundingClientRect().top - (bottom - height * TALL);
      if (from > 0 || box.top < top) by = from;
    } else if (box.top < top) by = box.top - top;
    else if (box.bottom > bottom) by = box.bottom - bottom;
    if (by) full.scrollBy({ top: by, behavior: how() });
  };

  /** A heading opens or folds its group where it is. Done here and not by the browser, so that the opened group can be measured. @param {Event} event */
  const pressed = (event) => {
    const group = groups.find((each) => head(each).contains(/** @type {Node} */ (event.target)));
    if (!group) return;
    event.preventDefault();
    group.open = !group.open;
    if (group.open) bring(group);
  };

  /** A tab: its group is shown, wherever it was. @param {HTMLDetailsElement} group */
  const choose = (group) => {
    settled = view.performance.now() + SETTLE;
    if (moves()) {
      holder.prepend(group);
      for (const each of groups) each.open = each === group;
      full.scrollTo({ top: 0 });
    } else {
      group.open = true;
      bring(group);
    }
    mark(group);
  };

  const shown = () => /** @type {HTMLDetailsElement[]} */ ([...holder.children]).filter((group) => group.getClientRects().length > 0);

  /** As it is each time it opens: in its own order, the first group open on a small device and all on a wide one. */
  const begin = () => {
    holder.append(...groups);
    groups.forEach((group, at) => { /** @type {HTMLElement} */ (tabs[at]).hidden = !group.getClientRects().length; });
    const [first] = shown();
    for (const group of groups) group.open = !moves() || group === first;
    full.scrollTo({ top: 0 });
    [moved, over] = [false, false];
    light(first);
    if (first) mark(first, 'auto');
    close.focus();
  };

  /** Scrolling moves nothing: only the tab of the group that is read is marked. */
  const read = () => {
    if (view.performance.now() < settled) return;
    const line = (bar.parentElement ?? bar).getBoundingClientRect().bottom + 1;
    const all = shown();
    const ended = full.scrollTop > 0 && full.scrollTop + full.clientHeight >= full.scrollHeight - 1;
    const group = ended ? all.at(-1) : all.filter((each) => each.getBoundingClientRect().top <= line).at(-1) ?? all[0];
    if (group && !tabs[groups.indexOf(group)]?.hasAttribute('aria-current')) mark(group);
  };

  const close = button();
  close.setAttribute('aria-label', 'Close menu');
  close.append(...cross.childNodes);
  close.addEventListener('click', () => {
    full.hidePopover();
    // And what More is in, which would be open under it.
    for (const panel of menus.querySelectorAll('[popover]:popover-open')) /** @type {HTMLElement} */ (panel).hidePopover();
    for (const opened of menus.querySelectorAll('[data-wex-menu] > details[open]')) opened.removeAttribute('open');
  });

  /** @param {Event} event */
  const groupAt = (event) => /** @type {Element} */ (event.target).closest('[data-wex-full-group]');
  /** The pointer on a group, also when scrolling brought the group to it. @param {Event} event */
  const pointed = (event) => {
    const { movementX, movementY } = /** @type {PointerEvent} */ (event);
    moved ||= Boolean(movementX || movementY);
    const group = groupAt(event);
    if (moved && group) { over = true; light(group); }
  };
  const left = () => { over = false; if (moved) light(null); };
  /** @param {Event} event */
  const focused = (event) => follow(groupAt(event));

  /** @param {Event} event */
  const toggled = (event) => { if (/** @type {ToggleEvent} */ (event).newState === 'open') begin(); };
  /** The keyboard stays in it while it covers the page. @param {KeyboardEvent} event */
  const kept = (event) => {
    if (event.key !== 'Tab') return;
    const all = /** @type {HTMLElement[]} */ ([...full.querySelectorAll('button, a[href], summary')]).filter((each) => each.checkVisibility?.({ visibilityProperty: true }) ?? true);
    const [first, last] = [all[0], all.at(-1)];
    if (document.activeElement !== (event.shiftKey ? first : last)) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };

  /** The menu button opens it at once where that is chosen, but not once its Header has shrunk. @param {Event} event */
  const direct = (event) => {
    const opener = /** @type {Element} */ (event.target).closest('[data-wex-menu-direct]');
    if (!opener || opener.closest('[data-wex-small]')) return;
    event.preventDefault();
    full.showPopover();
  };

  bar.append(...tabs);
  cross.append(close);
  full.setAttribute('role', 'dialog');
  full.setAttribute('aria-label', 'Menu');
  full.addEventListener('toggle', toggled);
  full.addEventListener('keydown', kept);
  full.addEventListener('scroll', read, { passive: true });
  holder.addEventListener('click', pressed);
  holder.addEventListener('pointermove', pointed);
  holder.addEventListener('pointerover', pointed);
  holder.addEventListener('pointerleave', left);
  holder.addEventListener('focusin', focused);
  menus.addEventListener('click', direct);
  menus.setAttribute('data-wex-full-ready', '');
  const stopBubbles = readyBubbles(menus, '[data-wex-cards-bubble] [data-wex-card]', 'data-wex-card-popped');
  return () => {
    stopBubbles();
    menus.removeEventListener('click', direct);
    menus.removeAttribute('data-wex-full-ready');
    full.removeEventListener('toggle', toggled);
    full.removeEventListener('keydown', kept);
    full.removeEventListener('scroll', read);
    holder.removeEventListener('click', pressed);
    holder.removeEventListener('pointermove', pointed);
    holder.removeEventListener('pointerover', pointed);
    holder.removeEventListener('pointerleave', left);
    holder.removeEventListener('focusin', focused);
    light(null);
    cross.append(...close.childNodes);
    close.remove();
    tabs.forEach((tab) => tab.remove());
  };
}

scrollHeaders(window);
fullMenus(window);
buttonBubbles(window);
})();
