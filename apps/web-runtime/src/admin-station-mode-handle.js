/**
 * The Admin mode handle behaviour, shared by the Drawer and the Modal Editor: drag, elastic pull and arrow
 * keys that jump one approved mode at a time. The owner supplies its modes and what closing means; this
 * module holds no mode list, size or content of its own.
 */

/** Pointer travel (px) that jumps one mode, either way, whatever the screen size. Capped at how far the edge moves on small screens. */
const MODE_TRAVEL = 96;
/** Most the edge stretches (px) while the pointer pulls toward a jump. */
const STRETCH_MAX = 40;
/** Time (ms) the surface takes to spring back when released short of a jump. */
const SPRING_BACK = 200;

/**
 * Dragging left (`decrease`) stretches to a wider mode and dragging right (`increase`) collapses to a
 * narrower one. Narrower than the narrowest mode closes.
 * @template {string} Mode
 * @param {HTMLButtonElement} handle
 * @param {{ surface: HTMLElement, isOpen: () => boolean, mode: () => Mode, setMode: (mode: Mode) => void,
 *   modeAfter: (mode: Mode, direction: 'decrease' | 'increase') => Mode, widthOf: (mode: Mode) => number,
 *   close: () => void, edges?: 1 | 2 }} options `edges` is how many of the surface's sides move with its
 *   width: 1 for a docked surface, 2 for a centred one, which grows evenly while the handle stays under the pointer.
 */
export function mountModeHandle(handle, { surface, isOpen, mode: currentMode, setMode, modeAfter, widthOf, close, edges = 1 }) {
  /** One step toward wider (`decrease`) or narrower (`increase`). @param {'decrease' | 'increase'} direction */
  const changeMode = (direction) => {
    const mode = currentMode();
    const next = modeAfter(mode, direction);
    if (next === mode && direction === 'increase') close();
    else setMode(next);
  };
  /** @type {{ pointerId: number, anchorX: number, closing: boolean } | null} */
  let drag = null;
  // The elastic pull is a Web Animations width on the surface, not inline CSS.
  // restWidth is the surface width in its current mode.
  let restWidth = 0;
  /** @type {Animation | null} */
  let pullAnimation = null;
  let pullDelta = 0;
  const reduceMotion = () => handle.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
  /** Stretch the surface so its edge moves `delta` px (wider when positive). @param {number} delta */
  const setPull = (delta) => {
    if (reduceMotion()) return;
    pullAnimation?.cancel();
    pullDelta = delta * edges;
    pullAnimation = surface.animate({ inlineSize: `${restWidth + pullDelta}px` }, { duration: 0, fill: 'forwards' });
  };
  /** Drop the pull; spring back to the mode width unless it is jumping or closing. @param {boolean} spring */
  const releasePull = (spring) => {
    const held = pullAnimation;
    pullAnimation = null;
    if (!held) return;
    if (spring) surface.animate({ inlineSize: [`${restWidth + pullDelta}px`, `${restWidth}px`] }, { duration: SPRING_BACK, easing: 'ease-out' });
    held.cancel();
  };
  /** Elastic stretch for a pull of `travel` px toward a jump at `limit` px: eases out so it resists. @param {number} travel @param {number} limit */
  const stretchFor = (travel, limit) => {
    const t = Math.min(Math.abs(travel) / limit, 1);
    return STRETCH_MAX * (1 - (1 - t) * (1 - t));
  };
  const stopDrag = (spring = true) => {
    releasePull(spring);
    drag = null;
    delete handle.dataset.adminDrawerModeControlDragging;
  };
  handle.addEventListener('pointerdown', (event) => {
    if (!isOpen() || event.button !== 0) return;
    drag = { pointerId: event.pointerId, anchorX: event.clientX, closing: false };
    restWidth = surface.getBoundingClientRect().width;
    handle.setPointerCapture(event.pointerId);
    handle.dataset.adminDrawerModeControlDragging = '';
  });
  /** How far the edge moves between two modes. @param {Mode} a @param {Mode} b */
  const widthGap = (a, b) => Math.abs(widthOf(a) - widthOf(b)) / edges;
  // Every mode switches only after a fixed MODE_TRAVEL of pointer travel from
  // where the pointer stood when that mode began (the grab or the last jump),
  // so the drag length never grows with the screen. One mode per move. Left
  // stretches, right collapses. The same travel to the right from the narrowest
  // mode arms the close, which happens on release, never while the handle is
  // still held.
  handle.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    // A move with no button held is a hover, never a drag. It clears a drag
    // whose release was lost, for example when the surface closed under it.
    if (event.buttons === 0) {
      stopDrag();
      return;
    }
    const travel = event.clientX - drag.anchorX;
    if (travel === 0) return;
    const direction = travel < 0 ? 'decrease' : 'increase';
    const mode = currentMode();
    // Mode widths are measured from the real mode rules, so the pull is lifted first.
    pullAnimation?.cancel();
    const next = modeAfter(mode, direction);
    drag.closing = false;
    if (next === mode) {
      drag.closing = direction === 'increase' && travel >= MODE_TRAVEL;
      setPull(direction === 'increase' ? -stretchFor(travel, MODE_TRAVEL) : 0);
      return;
    }
    const limit = Math.min(MODE_TRAVEL, widthGap(mode, next));
    if (Math.abs(travel) < limit) {
      setPull((direction === 'decrease' ? 1 : -1) * stretchFor(travel, limit));
      return;
    }
    releasePull(false);
    setMode(next);
    restWidth = surface.getBoundingClientRect().width;
    drag.anchorX = event.clientX;
  });
  // A close armed by the drag happens on release. Nothing else happens on
  // release: a jump needs its full MODE_TRAVEL while the handle is held.
  const endDrag = (/** @type {PointerEvent} */ event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const closing = event.type === 'pointerup' && drag.closing;
    if (closing) close();
    stopDrag(!closing);
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
  handle.addEventListener('keydown', (event) => {
    if (!isOpen() || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    changeMode(event.key === 'ArrowLeft' ? 'decrease' : 'increase');
  });
  handle.addEventListener('click', (event) => event.stopPropagation());
}
