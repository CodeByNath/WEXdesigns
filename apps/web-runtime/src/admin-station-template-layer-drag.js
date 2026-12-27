import { allowedPlace, canLeaveTemplate, holdsTemplateElements, isMainWrapper, isOwnPlace, templateElementsIn, templateSiblings } from './admin-station-template-elements.js';

/**
 * Dragging a layer in the Layers tree (Owner-directed, 26 December 2026), by the same move rules and with the same marks as in the
 * body shell: the line where it lands, the outline of what takes it in, the rest at 50%. The row itself is dragged; a press
 * without a move stays a click. Not by touch, which scrolls the list: Move is there for that. ADR 0049.
 * @typedef {{ field: Element, item: HTMLElement, open: () => void }} LayerRow
 * @typedef {{ parent: Element, before: Element | null }} LayerPlace
 */

/** A press that moves less than this is a click, as in the body shell. */
const DRAG_START = 3;
/** How long a closed layer is held over before it opens, in milliseconds. */
const OPEN_AFTER = 600;
/** The part of a row, at each end, that is beside a layer that can also take the moved one in. */
const ROW_EDGE = 0.25;
/** How near the ends of the scrolling area the list scrolls, and by how much each frame, in pixels. */
const SCROLL_EDGE = 40;
const SCROLL_STEP = 8;

/**
 * Where `field` lands on the row of `over`: before it, after it or inside it. On a layer that is `open` the lower end is the place before
 * what it holds, which is what comes next in the list. Null where it cannot go or is already.
 * @param {Element} field @param {Element} over @param {number} at how far down the row, 0 to 1 @param {boolean} open
 * @returns {LayerPlace | null}
 */
export function layerLanding(field, over, at, open) {
  if (field.contains(over) || !over.parentElement) return null;
  const siblings = templateSiblings(over);
  const after = () => ({ parent: /** @type {Element} */ (over.parentElement), before: siblings[siblings.indexOf(over) + 1] ?? null });
  const before = () => ({ parent: /** @type {Element} */ (over.parentElement), before: over });
  /** @returns {LayerPlace | null} */
  const place = () => {
    if (isMainWrapper(field)) return isMainWrapper(over) ? (at < 0.5 ? before() : after()) : null;
    if (!holdsTemplateElements(over)) return at < 0.5 ? before() : after();
    const [first] = templateElementsIn(over);
    if (at < ROW_EDGE && !isMainWrapper(over)) return before();
    if (at > 1 - ROW_EDGE) {
      if (open && first) return { parent: over, before: first };
      if (!isMainWrapper(over)) return after();
    }
    return { parent: over, before: null };
  };
  const found = allowedPlace(field, place());
  return found && !isOwnPlace(field, found) ? found : null;
}

/**
 * @param {HTMLElement} tree @param {ReadonlyMap<Element, LayerRow>} rows each by its row @param {(field: Element, at: LayerPlace) => void} onDrop
 */
export function dragTemplateLayers(tree, rows, onDrop) {
  const document = tree.ownerDocument;
  const view = document.defaultView;
  /** @type {{ row: HTMLElement, field: Element, pointer: number, from: { x: number, y: number }, x: number, y: number, moved: boolean, at: LayerPlace | null, over: Element | null, timer: number, area: HTMLElement | null } | null} */
  let drag = null;
  /** The click that follows a drag chooses nothing. */
  let dragged = false;
  /** @param {Element | null | undefined} field */
  const rowOf = (field) => [...rows].find(([, row]) => row.field === field);

  const clear = () => {
    for (const name of ['data-layer-drop', 'data-layer-landing']) tree.querySelectorAll(`[${name}]`).forEach((marked) => marked.removeAttribute(name));
  };
  /** @param {Element} field @param {LayerPlace | null} at */
  const showPlace = (field, at) => {
    clear();
    if (!at) return;
    rowOf(at.parent)?.[0].setAttribute('data-layer-landing', '');
    const last = (isMainWrapper(field) ? templateSiblings(field) : templateElementsIn(at.parent)).filter((other) => other !== field).at(-1);
    rowOf(at.before ?? last)?.[1].item.setAttribute('data-layer-drop', at.before ? 'before' : 'after');
  };

  /** What is under the pointer answers. */
  const point = () => {
    if (!drag) return;
    const hit = document.elementFromPoint(drag.x, drag.y)?.closest('.wex-admin-template-layer') ?? null;
    const over = hit && rows.get(hit);
    if (hit !== drag.over) {
      view?.clearTimeout(drag.timer);
      drag.over = hit;
      if (over && hit.getAttribute('aria-expanded') === 'false' && holdsTemplateElements(over.field) && !drag.field.contains(over.field) && view) {
        drag.timer = view.setTimeout(() => { over.open(); point(); }, OPEN_AFTER);
      }
    }
    const box = hit?.getBoundingClientRect();
    drag.at = over && box ? layerLanding(drag.field, over.field, (drag.y - box.top) / box.height, hit.getAttribute('aria-expanded') === 'true') : null;
    showPlace(drag.field, drag.at);
  };
  /** The list scrolls while the pointer is at one of its ends. */
  const scroll = () => {
    if (!drag?.moved || !view) return;
    const { area, y } = drag;
    if (area) {
      const box = area.getBoundingClientRect();
      const was = area.scrollTop;
      if (y < box.top + SCROLL_EDGE) area.scrollTop -= SCROLL_STEP;
      else if (y > box.bottom - SCROLL_EDGE) area.scrollTop += SCROLL_STEP;
      if (area.scrollTop !== was) point();
    }
    view.requestAnimationFrame(scroll);
  };
  const scrollArea = () => {
    for (let area = tree.parentElement; area && view; area = area.parentElement) {
      if (/auto|scroll/.test(view.getComputedStyle(area).overflowY)) return area;
    }
    return null;
  };

  /** Escape leaves the layer where it was, and closes nothing else. @param {KeyboardEvent} event */
  const onKey = (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    end();
  };
  const end = () => {
    if (!drag) return;
    view?.clearTimeout(drag.timer);
    drag.row.removeAttribute('data-layer-moving');
    tree.removeAttribute('data-layer-dragging');
    document.removeEventListener('keydown', onKey, true);
    drag = null;
    clear();
  };

  tree.addEventListener('pointerdown', (event) => {
    dragged = false;
    const target = event.target instanceof Element ? event.target : null;
    const row = target?.closest('.wex-admin-template-layer');
    const held = row && rows.get(row);
    // A row's buttons, and the forms in its menu, are their own.
    if (event.button !== 0 || event.pointerType === 'touch' || !(row instanceof HTMLElement) || !held || target?.closest('button, .wex-admin-template-layer__more')) return;
    if (!canLeaveTemplate(held.field)) return;
    const from = { x: event.clientX, y: event.clientY };
    drag = { row, field: held.field, pointer: event.pointerId, from, ...from, moved: false, at: null, over: null, timer: 0, area: null };
  });
  tree.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    // Let go where this could not see it.
    if (!event.buttons) { end(); return; }
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (!drag.moved) {
      if (Math.hypot(drag.x - drag.from.x, drag.y - drag.from.y) < DRAG_START) return;
      drag.moved = true;
      dragged = true;
      drag.area = scrollArea();
      tree.setPointerCapture(event.pointerId);
      tree.setAttribute('data-layer-dragging', '');
      drag.row.setAttribute('data-layer-moving', '');
      document.addEventListener('keydown', onKey, true);
      view?.requestAnimationFrame(scroll);
    }
    point();
  });
  tree.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { field, at, moved } = drag;
    end();
    if (moved && at) onDrop(field, at);
  });
  tree.addEventListener('pointercancel', end);
  tree.addEventListener('lostpointercapture', end);
  tree.addEventListener('click', (event) => {
    if (!dragged) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
