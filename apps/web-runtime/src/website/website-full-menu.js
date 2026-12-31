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
export const buttonBubbles = (view) => readyBubbles(view.document, '[data-wex-bubble]', 'data-wex-bubble-popped');

/** Readies every full screen menu of a page, until what it returns is called. @param {Window} view */
export function fullMenus(view) {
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
