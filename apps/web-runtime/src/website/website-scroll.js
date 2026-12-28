/**
 * What a published Header does while its page is scrolled (ADR 0057). With `website-full-menu.js` the one script a website gets from WEX: a fixed file of the
 * Studio release, the same for every website. This part reads only the marks of the Main wrapper and sets its state as marks. The website CSS draws
 * each state. It has no import, so that `scripts/website-script.mjs` can make that file from it as it stands.
 */

/** From where on, in pixels past its own place: it shrinks, it goes to the bottom, and it comes back to the top. */
const SHRINK = 8;
const DOWN = 440;
const UP = 360;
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
  /** @param {string} name */
  const does = (name) => bar.hasAttribute(`data-wex-scroll-${name}`);
  /** @param {string} name */
  const is = (name) => bar.hasAttribute(`data-wex-${name}`);
  /** @param {string} name @param {boolean} on */
  const set = (name, on) => { bar.toggleAttribute(`data-wex-${name}`, on); };
  // Stands in its place while it is fixed, so that the page does not move.
  const space = document.createElement('div');
  space.setAttribute('data-wex-scroll-space', '');
  /** On its way to the other end of the window. @type {Animation | null} */
  let moving = null;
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
    const past = top() - (is('fixed') ? space : bar).getBoundingClientRect().top;
    const small = does('shrink') && past > SHRINK;
    const fixed = does('shrink') ? small : past > 0;
    const footer = footerTop();
    return {
      small, fixed,
      bottom: fixed && does('bottom') && footer >= view.innerHeight && past > (is('bottom') ? UP : DOWN),
      // Never while the keyboard is in it.
      away: fixed && does('hide') && footer <= top() + bar.offsetHeight + (small ? EDGE : 0) && !bar.querySelector(':focus-visible'),
    };
  };

  /** A menu does not stay open while the bar around it changes. */
  const closeMenus = () => {
    for (const panel of bar.querySelectorAll('[popover]')) if (/** @type {HTMLElement} */ (panel).hidePopover) try { /** @type {HTMLElement} */ (panel).hidePopover(); } catch { /* It was not open. */ }
    for (const opened of bar.querySelectorAll('details[open]')) opened.removeAttribute('open');
  };

  const stopMoving = () => { moving?.cancel(); moving = null; };

  /** Out at the end it is at, and in at the other. */
  const move = () => {
    const at = bar.getBoundingClientRect();
    const out = is('bottom') ? view.innerHeight - at.top : -at.bottom;
    closeMenus();
    moving = bar.animate([{ translate: '0 0' }, { translate: `0 ${out}px` }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    moving.onfinish = () => {
      stopMoving();
      set('bottom', !is('bottom'));
      const to = bar.getBoundingClientRect();
      moving = bar.animate([{ translate: `0 ${is('bottom') ? view.innerHeight - to.top : -to.bottom}px` }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' });
      moving.onfinish = () => { moving = null; ask(); };
    };
  };

  /** @param {boolean} animated */
  const update = (animated) => {
    const next = wanted();
    if (next.fixed !== is('fixed') || next.small !== is('small')) {
      stopMoving();
      closeMenus();
      const from = bar.getBoundingClientRect();
      if (next.fixed && !is('fixed')) { space.style.blockSize = `${from.height}px`; bar.after(space); }
      if (!next.fixed) space.remove();
      set('fixed', next.fixed);
      set('small', next.small);
      set('bottom', next.bottom);
      const to = bar.getBoundingClientRect();
      if (animated && !isStill() && from.width !== to.width) {
        const same = { maxInlineSize: 'none', marginInline: 'auto' };
        bar.animate([{ ...same, inlineSize: `${from.width}px` }, { ...same, inlineSize: `${to.width}px` }], { duration: 300, easing: 'ease-out' });
      }
    } else if (next.bottom !== is('bottom') && !moving) {
      if (animated && !isStill()) move();
      else { closeMenus(); set('bottom', next.bottom); }
    }
    if (next.away && !is('away')) closeMenus();
    set('away', next.away);
  };

  const ask = () => { if (!asked) asked = view.requestAnimationFrame(() => { asked = 0; update(true); }); };
  /** The Header as it was made, in its place. */
  const settle = () => { stopMoving(); for (const name of ['fixed', 'small', 'bottom', 'away']) set(name, false); space.remove(); };
  // Another width is another Header, whose own height is measured again; a phone's address bar only changes the height.
  const resized = () => {
    if (view.innerWidth !== width) { width = view.innerWidth; settle(); update(false); } else ask();
  };
  view.addEventListener('scroll', ask, { passive: true });
  view.addEventListener('resize', resized);
  update(false);
  return () => {
    view.removeEventListener('scroll', ask);
    view.removeEventListener('resize', resized);
    if (asked) view.cancelAnimationFrame(asked);
    settle();
  };
}
