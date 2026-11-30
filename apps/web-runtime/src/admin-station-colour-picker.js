import { hexToHsv, hsvToHex, parseHex } from './admin-station-colour-math.js';
import { createSystemIcon } from './admin-station-system-icons.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const ARROW_STEPS = /** @type {Record<string, readonly [number, number]>} */ ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] });
let pickerCount = 0;
/** The HEX field shows the six digits; its # is printed beside them. @param {string} hex */
const digits = (hex) => hex.slice(1).toUpperCase();

/** @param {Document} document @param {string} name @param {Record<string, string>} [attributes] */
function svgNode(document, name, attributes = {}) {
  const node = document.createElementNS(SVG_NAMESPACE, name);
  Object.entries(attributes).forEach(([attribute, value]) => node.setAttribute(attribute, value));
  return node;
}

/** @param {Document} document @param {string} id @param {boolean} vertical @param {Array<[offset: string, colour: string, opacity: string]>} stops */
function gradient(document, id, vertical, stops) {
  const node = svgNode(document, 'linearGradient', { id, x1: '0', y1: '0', x2: vertical ? '0' : '1', y2: vertical ? '1' : '0' });
  node.append(...stops.map(([offset, colour, opacity]) => svgNode(document, 'stop', { offset, 'stop-color': colour, 'stop-opacity': opacity })));
  return node;
}

/** The ring that marks the chosen point; its centre shows that colour. @param {Document} document */
function createHandle(document) {
  const edge = svgNode(document, 'circle', { class: 'wex-admin-colour-picker__handle-edge' });
  const handle = svgNode(document, 'circle', { class: 'wex-admin-colour-picker__handle' });
  return {
    nodes: [edge, handle],
    /** @param {string} cx @param {string} cy @param {string} fill */
    place(cx, cy, fill) {
      for (const node of [edge, handle]) { node.setAttribute('cx', cx); node.setAttribute('cy', cy); }
      handle.setAttribute('fill', fill);
    },
  };
}

/** @param {Document} document @param {string} label @param {'eye-dropper' | 'square-2-stack'} icon */
function iconButton(document, label, icon) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small';
  button.setAttribute('aria-label', label); button.title = label;
  button.append(createSystemIcon(document, icon));
  return button;
}

/**
 * Follows a pointer across a surface, and the arrow keys, as positions from 0 to 1.
 * @param {SVGElement} surface
 * @param {(x: number, y: number) => void} move
 * @param {(x: number, y: number) => void} nudge Arrow steps, as -1, 0 or 1 on each axis.
 * @param {() => void} done One finished gesture or key press.
 */
function track(surface, move, nudge, done) {
  const at = (/** @type {PointerEvent} */ event) => {
    const box = surface.getBoundingClientRect();
    const within = (/** @type {number} */ value) => Math.min(1, Math.max(0, value));
    move(within((event.clientX - box.left) / box.width), within((event.clientY - box.top) / box.height));
  };
  let dragging = false;
  surface.addEventListener('pointerdown', (event) => { dragging = true; surface.setPointerCapture(event.pointerId); surface.focus(); event.preventDefault(); at(event); });
  surface.addEventListener('pointermove', (event) => { if (dragging) at(event); });
  const end = () => { if (dragging) { dragging = false; done(); } };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);
  surface.addEventListener('keydown', (event) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault(); nudge(step[0], step[1]); done();
  });
}

/**
 * The Foundation colour picker: saturation and brightness area, hue bar, HEX field, screen eyedropper
 * (where the browser offers one) and copy. It holds no business data; the caller supplies the colour,
 * records changes and offers Undo and Reset.
 * @param {Document} document
 * @param {{ name: string, onInput: (hex: string) => void, onCommit: () => void }} options
 */
export function createColourPicker(document, { name, onInput, onCommit }) {
  const id = `wex-admin-colour-picker-${pickerCount += 1}`;
  const view = document.defaultView;
  const picker = document.createElement('div');
  picker.className = 'wex-admin-colour-picker';
  picker.setAttribute('role', 'group'); picker.setAttribute('aria-label', `${name} colour`);
  let colour = { h: 0, s: 0, v: 0 };

  const area = svgNode(document, 'svg', { class: 'wex-admin-colour-picker__area', role: 'slider', tabindex: '0', 'aria-label': 'Saturation and brightness', 'aria-valuemin': '0', 'aria-valuemax': '100' });
  const white = hsvToHex({ h: 0, s: 0, v: 1 });
  const black = hsvToHex({ h: 0, s: 0, v: 0 });
  const hueStop = svgNode(document, 'stop', { offset: '1' });
  const saturation = gradient(document, `${id}-saturation`, false, [['0', white, '1']]);
  saturation.append(hueStop);
  const defs = svgNode(document, 'defs');
  defs.append(saturation, gradient(document, `${id}-brightness`, true, [['0', black, '0'], ['1', black, '1']]));
  const areaHandle = createHandle(document);
  area.append(defs, ...['saturation', 'brightness'].map((part) => svgNode(document, 'rect', { class: 'wex-admin-colour-picker__surface', width: '100%', height: '100%', fill: `url(#${id}-${part})` })), ...areaHandle.nodes);

  const hue = svgNode(document, 'svg', { class: 'wex-admin-colour-picker__hue', role: 'slider', tabindex: '0', 'aria-label': 'Hue', 'aria-valuemin': '0', 'aria-valuemax': '360' });
  const hueDefs = svgNode(document, 'defs');
  hueDefs.append(gradient(document, `${id}-hue`, false, [0, 1, 2, 3, 4, 5, 6].map((sector) => [`${sector / 6}`, hsvToHex({ h: sector * 60, s: 1, v: 1 }), '1'])));
  const hueHandle = createHandle(document);
  hue.append(hueDefs, svgNode(document, 'rect', { class: 'wex-admin-colour-picker__surface', width: '100%', height: '100%', fill: `url(#${id}-hue)` }), ...hueHandle.nodes);

  const field = document.createElement('label'); field.className = 'wex-search-input wex-search-input--small';
  const hash = document.createElement('span'); hash.textContent = '#'; hash.setAttribute('aria-hidden', 'true');
  const input = document.createElement('input'); input.type = 'text'; input.maxLength = 7; input.spellcheck = false; input.setAttribute('aria-label', 'HEX colour');
  field.append(hash, input);

  const row = document.createElement('div'); row.className = 'wex-admin-colour-picker__row';
  row.append(field);
  const copy = iconButton(document, 'Copy HEX', 'square-2-stack');
  const EyeDropper = view ? Reflect.get(view, 'EyeDropper') : undefined;
  if (typeof EyeDropper === 'function') {
    const screen = iconButton(document, 'Pick a colour from the screen', 'eye-dropper');
    screen.addEventListener('click', async () => {
      try {
        const picked = parseHex((await new EyeDropper().open()).sRGBHex);
        if (picked) { choose(picked); onCommit(); }
      } catch { /* The person cancelled the screen pick. */ }
    });
    row.append(screen);
  }
  row.append(copy);
  picker.append(area, hue, row);

  /** Draws the controls from the current colour; the HEX field is left alone while it is typed in. */
  function draw() {
    const hex = hsvToHex(colour);
    const pure = hsvToHex({ h: colour.h, s: 1, v: 1 });
    const percent = (/** @type {number} */ value) => `${value * 100}%`;
    hueStop.setAttribute('stop-color', pure);
    areaHandle.place(percent(colour.s), percent(1 - colour.v), hex);
    hueHandle.place(percent(colour.h / 360), '50%', pure);
    area.setAttribute('aria-valuenow', String(Math.round(colour.s * 100)));
    area.setAttribute('aria-valuetext', `Saturation ${Math.round(colour.s * 100)}%, brightness ${Math.round(colour.v * 100)}%`);
    hue.setAttribute('aria-valuenow', String(Math.round(colour.h)));
    if (document.activeElement !== input) input.value = digits(hex);
  }

  /** A change made in the picker. @param {{ h: number, s: number, v: number }} next */
  function apply(next) { colour = next; draw(); onInput(hsvToHex(colour)); }
  /** @param {string} hex */
  function choose(hex) { apply(hexToHsv(hex)); }
  const limit = (/** @type {number} */ value, /** @type {number} */ max) => Math.min(max, Math.max(0, value));

  track(area, (x, y) => apply({ ...colour, s: x, v: 1 - y }), (x, y) => apply({ ...colour, s: limit(colour.s + x / 100, 1), v: limit(colour.v + y / 100, 1) }), onCommit);
  track(hue, (x) => apply({ ...colour, h: x * 360 }), (x, y) => apply({ ...colour, h: limit(colour.h + x + y, 360) }), onCommit);
  // Only a full six-digit value applies while typing; leaving the field also accepts the short form.
  input.addEventListener('input', () => { const hex = parseHex(input.value); if (hex && input.value.replace('#', '').length === 6) choose(hex); });
  input.addEventListener('change', () => { const hex = parseHex(input.value); if (hex) choose(hex); input.value = digits(hsvToHex(colour)); onCommit(); });
  copy.addEventListener('click', () => { void view?.navigator.clipboard?.writeText(hsvToHex(colour).toUpperCase()).catch(() => {}); });

  return {
    element: picker,
    focus: () => area.focus(),
    /** Shows the recorded colour. @param {string} hex */
    sync(hex) {
      if (hex !== hsvToHex(colour)) { colour = hexToHsv(hex); input.value = digits(hex); }
      draw();
    },
  };
}
