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
export function scrollHeaders(view) {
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
export function hoverHeaderMenus(view, bar) {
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
