import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { createTemplateElementMenu } from './admin-station-template-element-menu.js';
import { allowedPlace, canLeaveTemplate, canSwapTemplateElements, holdsTemplateElements, isMainWrapper, isOwnPlace, moveTemplateElement, placeBeside, removeTemplateElement, templateElementsIn, templateLayerName, templateSiblings, templateWrappersIn } from './admin-station-template-elements.js';
import { createTemplateMenuPreview, menuOfButton, showTemplateMenuButtons } from './admin-station-template-menus.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * Working on the canvas itself (Owner-directed, 24 December 2026), after Elementor's: pointing at an element outlines it,
 * a click selects it, and a small tab at the top centre of its outline adds an element inside it (only where it
 * may hold one), moves it or removes it.
 * The only Main wrapper just adds. The tab, the outline and the drop line lie over the page, never in it, so the template and
 * its change history hold elements only. Their places are runtime measures, handed to the stylesheet as properties.
 * @typedef {{ frame: HTMLElement, tab: HTMLElement, add: HTMLButtonElement, move: HTMLButtonElement,
 *   remove: HTMLButtonElement, menu: HTMLElement, field: Element | null }} Control
 */
const PLACE = '--wex-admin-template-control-';
const OVERLAY = '.wex-admin-template-control, .wex-admin-template-drop, .wex-admin-template-outside';
/** A press that moves less than this is a click, as the Editor's handle. */
const DRAG_START = 3;
/** How near a Div's edge drops beside it, though its own elements cover that edge; the rest of it drops into it. */
const OUTER_EDGE = 4;

/** The Direction chosen for what `parent` holds. @param {Element | null} parent */
const directionOf = (parent) => parent?.getAttribute('data-template-direction') ?? '';
/** Its elements stand last to first. @param {Element | null} parent */
const isReversed = (parent) => directionOf(parent).endsWith('reverse');

/** Two elements share a line when one stands beside the other, or when their Direction says so. @param {Element} field */
const besideOthers = (field) => {
  if (directionOf(field.parentElement).startsWith('row')) return true;
  const at = field.getBoundingClientRect();
  return templateElementsIn(field.parentElement ?? field).some((other) => {
    const box = other.getBoundingClientRect();
    return other !== field && box.top < at.bottom && at.top < box.bottom;
  });
};

/** How far a point is from the edges of `field` that come before and after it, in the order of the elements.
 * @param {Element} field @param {number} x @param {number} y @returns {readonly [number, number]} */
const fromEnds = (field, x, y) => {
  const at = field.getBoundingClientRect();
  const [start, end] = besideOthers(field) ? [x - at.left, at.right - x] : [y - at.top, at.bottom - y];
  return isReversed(field.parentElement) ? [end, start] : [start, end];
};

/** The Div around `inside` whose edge the point is at, and which end. The outermost Div has the outermost strip, and each
 * Div within it the next one, so where their edges meet every one can still be reached.
 * @param {Element} inside @param {number} x @param {number} y @returns {{ div: Element, end: boolean } | null} */
export function filledDivEdge(inside, x, y) {
  /** @type {Element[]} */
  const around = [];
  for (let at = inside.parentElement; at?.hasAttribute('data-template-element'); at = at.parentElement) around.unshift(at);
  for (const [depth, div] of around.entries()) {
    const [start, end] = fromEnds(div, x, y);
    if (Math.min(start, end) < OUTER_EDGE * (depth + 1)) return { div, end: end < start };
  }
  return null;
}

/** Where the tab goes for an element it would cover, as an Icon: outside it, touching it so the pointer can go across, and the
 * element itself is still clicked (Owner-directed, 26 December 2026). Beside it; under it when others stand beside it, whose place
 * that is. `in` is its usual place, at the element's top centre.
 * @param {{ width: number, height: number }} element @param {{ width: number, height: number }} tab @param {boolean} inRow
 * @returns {'in' | 'beside' | 'under'} */
export const tabPlace = (element, tab, inRow) => {
  if (element.width >= tab.width * 2 || element.height >= tab.height * 2) return 'in';
  return inRow ? 'under' : 'beside';
};

/**
 * @param {Document} document @param {HTMLElement} main the body shell, which scrolls
 * @param {{ selected: () => Element | null, device: () => import('./admin-station-template-responsive.js').TemplateDevice, choose: (field: Element, settings: boolean) => void }} editor `choose` selects
 *   `field` and draws the Editor again; with `settings` it shows the field's settings, else the Layers.
 */
export function createTemplateCanvas(document, main, editor) {
  /** @param {Element | null} target the element of the open template at `target` */
  const fieldAt = (target) => {
    const field = menuOfButton(target) ?? target?.closest('[data-template-element], .wex-admin-template-canvas') ?? null;
    const form = editor.selected()?.closest('[data-admin-template-editor]');
    return field && form?.contains(field) ? field : null;
  };
  const isRoot = isMainWrapper;
  const menus = createTemplateMenuPreview(document, main);

  /** Focuses the first action the tab shows. @param {Control} control */
  const focusTab = ({ add, move }) => (add.hidden ? move : add).focus({ preventScroll: true });

  /** @param {'hover' | 'selected'} kind @returns {Control} */
  const createControl = (kind) => {
    const frame = document.createElement('div');
    frame.className = 'wex-admin-template-control';
    frame.dataset.templateControl = kind;
    frame.hidden = true;
    const tab = document.createElement('div');
    tab.className = 'wex-admin-template-control__tab';
    tab.setAttribute('role', 'group');
    /** @param {'plus' | 'move' | 'x'} icon */
    const button = (icon) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'wex-admin-template-control__button';
      item.append(createSystemIcon(document, icon));
      tab.append(item);
      return item;
    };
    const add = button('plus');
    add.setAttribute('aria-haspopup', 'menu');
    add.setAttribute('aria-expanded', 'false');
    const move = button('move');
    move.dataset.templateMove = '';
    move.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown');
    const remove = button('x');
    /** @type {Control} */
    const control = { frame, tab, add, move, remove, menu: tab, field: null };
    control.menu = createTemplateElementMenu(document, () => control.field, add, frame, {
      opened: () => { if (control.field) editor.choose(control.field, false); place(control); frame.scrollIntoView({ block: 'nearest' }); },
      // The new element is the selected one (Owner-directed).
      added: (element) => { editor.choose(element, false); focusTab(control); },
    });
    frame.append(tab, control.menu);
    main.append(frame);
    return control;
  };

  const drop = document.createElement('div');
  drop.className = 'wex-admin-template-drop';
  drop.hidden = true;
  // The outline of the element it lands in (Owner-directed).
  const holder = document.createElement('div');
  holder.className = 'wex-admin-template-drop';
  holder.dataset.templateDrop = 'holder';
  holder.hidden = true;
  // What is being moved, its icon over its name as in the element dropdown, following the pointer (Owner-directed).
  const carried = document.createElement('div');
  carried.className = 'wex-admin-template-drop wex-button wex-button--small wex-button--borderless wex-action-button-editor wex-action-button-editor--stacked';
  carried.dataset.templateDrop = 'carried';
  carried.setAttribute('aria-hidden', 'true');
  carried.hidden = true;

  /** @param {HTMLElement} box @param {{ x: number, y: number, width: number, height: number }} at from the window's corner */
  const setPlace = (box, at) => {
    const shell = main.getBoundingClientRect();
    const values = { x: at.x - shell.x + main.scrollLeft, y: at.y - shell.y + main.scrollTop, width: at.width, height: at.height };
    for (const [name, value] of Object.entries(values)) box.style.setProperty(`${PLACE}${name}`, `${value}px`);
  };

  /** Lays the control over its field; its tab (but see `tabPlace`), and the outline its dropdown opens in, are centred on it and never pass the
   * body shell's sides while it is in view.
   * @param {Control} control */
  const place = (control) => {
    const { frame, tab, menu, field } = control;
    frame.hidden = !field?.isConnected;
    if (!field || frame.hidden) return;
    const label = templateLayerName(field);
    tab.setAttribute('aria-label', `${label} actions`);
    for (const [button, text] of /** @type {const} */ ([[control.add, 'Add New to'], [control.move, 'Move'], [control.remove, 'Delete']])) {
      button.setAttribute('aria-label', `${text} ${label}`);
      button.title = `${text} ${label}`;
    }
    // Only what holds elements has a plus (Owner-directed).
    control.add.hidden = !holdsTemplateElements(field);
    control.move.hidden = !canLeaveTemplate(field);
    control.remove.hidden = !canLeaveTemplate(field);
    const at = field.getBoundingClientRect();
    // One in a closed menu is not in view.
    frame.hidden = !at.width && !at.height;
    if (frame.hidden) return;
    const shell = main.getBoundingClientRect();
    setPlace(frame, at);
    // Never wider than what shows of a wider page, so all its choices are in view.
    const openWidth = Math.min(main.clientWidth, Math.max(at.width, menu.offsetWidth));
    const size = { width: tab.offsetWidth, height: tab.offsetHeight };
    // With its dropdown open the outline is as wide as that, so the tab has its usual place.
    const where = isRoot(field) || !menu.hidden ? 'in' : tabPlace(at, size, besideOthers(field));
    frame.style.setProperty(`${PLACE}tab-y`, `${where === 'under' ? at.height : 0}px`);
    for (const [name, width] of /** @type {const} */ ([['tab', tab.offsetWidth], ['open', openWidth]])) {
      const centred = at.x - shell.x + (at.width - width) / 2;
      const right = at.right - shell.x;
      const wanted = name === 'tab' && where === 'beside' ? (right + width > main.clientWidth ? at.x - shell.x - width : right) : centred;
      const inView = at.right > shell.x && at.x < shell.x + main.clientWidth;
      const start = inView ? Math.max(0, Math.min(wanted, main.clientWidth - width)) : wanted;
      frame.style.setProperty(`${PLACE}${name}-x`, `${start + main.scrollLeft}px`);
    }
    frame.style.setProperty(`${PLACE}open-width`, `${openWidth}px`);
  };

  const chosen = createControl('selected');
  const hovered = createControl('hover');
  main.append(holder, drop, carried);

  /** Points at `field`. The selected element keeps its own tab, and where the two tabs would meet only its tab shows.
   * @param {Element | null} field */
  const hover = (field) => {
    if (field === hovered.field && field) return;
    hovered.field = field === chosen.field ? null : field;
    hovered.frame.removeAttribute('data-template-control-plain');
    place(hovered);
    if (hovered.frame.hidden || chosen.frame.hidden) return;
    const a = hovered.tab.getBoundingClientRect();
    const b = chosen.tab.getBoundingClientRect();
    const meet = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    hovered.frame.toggleAttribute('data-template-control-plain', meet);
  };

  /** Tells the stylesheet how deep each element is, as its Layers level, to indent its icon and name.
   * @param {Element} parent @param {number} level */
  const setLevels = (parent, level) => {
    for (const element of templateElementsIn(parent)) {
      if (element instanceof HTMLElement) element.style.setProperty('--wex-admin-template-level', String(level));
      setLevels(element, level + 1);
    }
  };

  /** The selected element or its place changed. */
  const refresh = () => {
    const field = editor.selected();
    const form = field?.closest('[data-admin-template-editor]') ?? null;
    showTemplateMenuButtons(form, editor.device());
    const wrappers = templateWrappersIn(form);
    chosen.field = field && wrappers.length ? field : null;
    wrappers.forEach((wrapper) => setLevels(wrapper, 1));
    place(chosen);
    hover(null);
    wrappers.forEach((wrapper) => observer?.observe(wrapper));
  };
  const View = document.defaultView;
  const observer = View && 'ResizeObserver' in View ? new View.ResizeObserver(() => { place(chosen); hover(null); }) : null;
  observer?.observe(main);
  // The page can be wider than the body shell: scrolled sideways, the tabs stay where they can be seen.
  main.addEventListener('scroll', () => { place(chosen); place(hovered); });

  main.addEventListener('pointermove', (event) => {
    if (placing) { pointPlacing(event); return; }
    if (drag || event.pointerType === 'touch' || !chosen.menu.hidden || !(event.target instanceof Element) || event.target.closest(OVERLAY)) return;
    hover(fieldAt(event.target));
  });
  main.addEventListener('pointerleave', () => { if (placing) { showPlacing(null, null); carried.hidden = true; } else if (!drag) hover(null); });
  main.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || event.target.closest(OVERLAY) || menus.isPreviewing()) return;
    if (placing) { pointPlacing(event); answerPlacing(); return; }
    const field = fieldAt(event.target);
    if (field) editor.choose(field, true);
  });

  /** Where `field` lands at a point: a parent and the element it goes before, or none for its end.
   * @param {Element} field @param {number} x @param {number} y @returns {{ parent: Element, before: Element | null } | null} */
  const landing = (field, x, y) => allowedPlace(field, pointedPlace(field, x, y));
  /** @param {Element} field @param {number} x @param {number} y @returns {{ parent: Element, before: Element | null } | null} */
  const pointedPlace = (field, x, y) => {
    const under = document.elementsFromPoint(x, y).find((node) => !node.closest(OVERLAY)) ?? null;
    const form = editor.selected()?.closest('[data-admin-template-editor]');
    const wrappers = templateWrappersIn(form);
    // The empty room under the page belongs to its last Main wrapper.
    const target = fieldAt(under) ?? (under && main.contains(under) ? wrappers.at(-1) : null);
    if (!target || !form) return null;
    if (isRoot(field)) {
      const over = target.closest('.wex-admin-template-canvas');
      if (!over || over === field) return null;
      const rest = wrappers.filter((other) => other !== field);
      const at = over.getBoundingClientRect();
      return { parent: form, before: y < at.top + at.height / 2 ? over : rest[rest.indexOf(over) + 1] ?? null };
    }
    const others = (/** @type {Element} */ parent) => templateElementsIn(parent).filter((other) => other !== field);
    const edge = filledDivEdge(field.contains(target) ? field : target, x, y);
    if (edge?.div.parentElement) {
      const row = others(edge.div.parentElement);
      return { parent: edge.div.parentElement, before: edge.end ? row[row.indexOf(edge.div) + 1] ?? null : edge.div };
    }
    if (field.contains(target)) return null;
    const holds = holdsTemplateElements(target);
    if (!isRoot(target) && target.parentElement) {
      const [start, end] = fromEnds(target, x, y);
      if (start < (holds ? OUTER_EDGE : end)) return { parent: target.parentElement, before: target };
      if (!holds || end < OUTER_EDGE) {
        const row = others(target.parentElement);
        return { parent: target.parentElement, before: row[row.indexOf(target) + 1] ?? null };
      }
    }
    const before = others(target).find((other) => {
      const at = other.getBoundingClientRect();
      if (directionOf(target)) {
        // On one line only the place along it counts; wrapped, the line comes first.
        const [start, end] = fromEnds(other, x, y);
        if (!directionOf(target).startsWith('row') || !target.hasAttribute('data-template-wrap')) return start < end;
        return y < at.top || (y <= at.bottom && start < end);
      }
      if (y < at.top) return true;
      return y <= at.bottom && (besideOthers(other) ? x < at.left + at.width / 2 : y < at.top + at.height / 2);
    });
    return { parent: target, before: before ?? null };
  };

  /** Marks the element the moved one would land in; the stylesheet brings it back to full, never what it already holds
   * (Owner-directed). @param {Element | null} field */
  const focusLanding = (field) => {
    main.querySelector('[data-template-landing]')?.removeAttribute('data-template-landing');
    field?.setAttribute('data-template-landing', '');
  };

  /** A thick bar on the edge where it lands and the outline of the element that holds it, or the whole of an empty element. @param {Element} field @param {ReturnType<typeof landing>} at */
  const showDrop = (field, at) => {
    const wrapper = isRoot(field);
    focusLanding(wrapper ? null : at?.parent ?? null);
    drop.hidden = !at;
    holder.hidden = !at;
    if (!at) return;
    const others = (wrapper ? templateWrappersIn(at.parent) : templateElementsIn(at.parent)).filter((other) => other !== field);
    const beside = at.before ?? others.at(-1);
    const box = (beside ?? at.parent).getBoundingClientRect();
    const across = beside ? besideOthers(beside) : false;
    drop.dataset.templateDrop = beside ? (across ? 'column' : 'row') : 'into';
    holder.hidden = !beside || wrapper;
    setPlace(holder, at.parent.getBoundingClientRect());
    // The bar lies inside the edge of the element it lands beside, so the last one's is never cut off.
    drop.toggleAttribute('data-template-drop-end', Boolean(beside) && Boolean(at.before) === isReversed(at.parent));
    setPlace(drop, box);
  };

  /** Draws the tile of `field`. @param {Element} field */
  const carry = (field) => {
    const name = document.createElement('span');
    name.textContent = templateLayerName(field);
    carried.replaceChildren(createTemplateElementIcon(document, isRoot(field) ? 'root' : field.getAttribute('data-template-element') ?? 'div'), name);
    carried.hidden = false;
  };
  /** Keeps the tile beside the pointer, off the bar it points at, on whichever side has room in the body shell.
   * @param {number} x @param {number} y */
  const placeCarried = (x, y) => {
    const shell = main.getBoundingClientRect();
    const size = carried.offsetWidth;
    const gap = size / 4;
    const from = (/** @type {number} */ at, /** @type {number} */ room) => Math.max(0, at + gap + size > room ? at - gap - size : at + gap);
    carried.style.setProperty(`${PLACE}x`, `${from(x - shell.x, main.clientWidth) + main.scrollLeft}px`);
    carried.style.setProperty(`${PLACE}y`, `${from(y - shell.y, main.clientHeight) + main.scrollTop}px`);
  };

  /**
   * Choosing a place by a click (Owner-directed, 26 December 2026): nothing is held down. What is under the pointer answers as while
   * an element is dragged, and a click settles it.
   * @type {{ action: 'move' | 'swap' | 'add', field: Element, pick: (at: { parent: Element, before: Element | null } | Element) => void,
   *   at: ReturnType<typeof landing>, other: Element | null } | null}
   */
  let placing = null;
  /** @param {ReturnType<typeof landing>} at @param {Element | null} other the one it would change places with */
  const showPlacing = (at, other) => {
    if (!placing) return;
    placing.at = at;
    placing.other = other;
    showDrop(placing.field, at);
    if (!other) return;
    focusLanding(other);
    holder.hidden = false;
    setPlace(holder, other.getBoundingClientRect());
  };
  /** Where a click puts `field`: never where it is already, but on the other side of what is pointed at.
   * @param {Element} field @param {MouseEvent} event */
  const newPlace = (field, { target, clientX, clientY }) => {
    const at = landing(field, clientX, clientY);
    if (!at || !isOwnPlace(field, at)) return at;
    let over = target instanceof Element ? fieldAt(target) : null;
    while (over && over.parentElement !== at.parent) over = over.parentElement?.closest('[data-template-element], .wex-admin-template-canvas') ?? null;
    return over && over !== field ? placeBeside(field, over) : null;
  };
  /** @param {MouseEvent} event */
  const pointPlacing = (event) => {
    if (!placing) return;
    if (placing.action === 'swap') {
      let other = event.target instanceof Element ? fieldAt(event.target) : null;
      while (other && !canSwapTemplateElements(placing.field, other)) other = isRoot(other) ? null : other.parentElement;
      showPlacing(null, other);
    } else showPlacing(newPlace(placing.field, event), null);
    carried.hidden = false;
    placeCarried(event.clientX, event.clientY);
  };
  const answerPlacing = () => {
    const answer = placing?.other ?? placing?.at;
    if (answer) placing?.pick(answer);
  };
  const stopPlacing = () => {
    if (!placing) return;
    placing.field.removeAttribute('data-template-moving');
    placing = null;
    main.removeAttribute('data-template-placing');
    main.removeAttribute('data-template-dragging');
    focusLanding(null);
    for (const box of [drop, holder, carried]) box.hidden = true;
    place(chosen);
  };
  /** `field` may be new, in no template yet. @param {'move' | 'swap' | 'add'} action @param {Element} field @param {string | null} name
   * @param {NonNullable<typeof placing>['pick']} pick */
  const startPlacing = (action, field, name, pick) => {
    stopPlacing();
    placing = { action, field, pick, at: null, other: null };
    field.setAttribute('data-template-moving', '');
    main.setAttribute('data-template-placing', action);
    main.setAttribute('data-template-dragging', '');
    hover(null);
    carry(field);
    if (name) carried.lastElementChild?.replaceChildren(name);
    // It is shown once the pointer is over the body shell.
    carried.hidden = true;
  };

  /** @type {{ field: Element, x: number, y: number, moved: boolean, at: ReturnType<typeof landing> } | null} */
  let drag = null;
  const endDrag = () => {
    drag?.field.removeAttribute('data-template-moving');
    main.removeAttribute('data-template-dragging');
    focusLanding(null);
    drop.hidden = true;
    carried.hidden = true;
    holder.hidden = true;
    drag = null;
    place(chosen);
    place(hovered);
  };
  for (const control of [chosen, hovered]) {
    control.move.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !control.field) return;
      drag = { field: control.field, x: event.clientX, y: event.clientY, moved: false, at: null };
      control.move.setPointerCapture(event.pointerId);
      // The browser's own hint would lie over the tile; `endDrag` puts it back.
      control.move.removeAttribute('title');
    });
    control.move.addEventListener('pointermove', (event) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_START) return;
      if (!drag.moved) carry(drag.field);
      drag.moved = true;
      drag.field.setAttribute('data-template-moving', '');
      main.setAttribute('data-template-dragging', '');
      drag.at = landing(drag.field, event.clientX, event.clientY);
      showDrop(drag.field, drag.at);
      placeCarried(event.clientX, event.clientY);
    });
    control.move.addEventListener('pointerup', () => {
      if (!drag) return;
      const { field, at, moved } = drag;
      endDrag();
      if (moved && at) moveTemplateElement(field, at.parent, at.before);
      editor.choose(field, false);
    });
    control.move.addEventListener('pointercancel', endDrag);
    // The keyboard moves it among the elements beside it.
    control.move.addEventListener('keydown', (event) => {
      const field = control.field;
      const parent = field?.parentElement;
      if (!field || !parent || !['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.key)) return;
      const back = (event.key === 'ArrowUp' || event.key === 'ArrowLeft') !== isReversed(parent);
      event.preventDefault();
      event.stopPropagation();
      const row = templateSiblings(field);
      const index = row.indexOf(field);
      if (back ? index === 0 : index === row.length - 1) return;
      moveTemplateElement(field, parent, (back ? row[index - 1] : row[index + 2]) ?? null);
      editor.choose(field, false);
    });
    control.remove.addEventListener('click', () => {
      const field = control.field;
      const selected = editor.selected();
      const next = field && (isRoot(field) ? templateSiblings(field).find((other) => other !== field) : field.parentElement);
      if (!field || !next || !selected) return;
      removeTemplateElement(field);
      editor.choose(field.contains(selected) ? next : selected, false);
      focusTab(chosen);
    });
  }
  // The pointed-at element is selected first, then the selected element's own dropdown opens.
  hovered.add.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    if (!hovered.field) return;
    editor.choose(hovered.field, false);
    chosen.add.click();
  }, true);
  // Escape drops the element where it was; it leaves nothing else to close.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !drag) return;
    event.preventDefault();
    event.stopPropagation();
    endDrag();
  }, true);

  return { refresh, startPlacing, stopPlacing };
}
