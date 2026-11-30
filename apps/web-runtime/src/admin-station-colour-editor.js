/**
 * The colour record editor shown in the Admin Modal Editor, in one column: the picker, then the presets. It
 * works on one colour of the business Foundation profile and never writes a token.
 */
import { inkFor, parseHex } from './admin-station-colour-math.js';
import { createColourPicker } from './admin-station-colour-picker.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/** @typedef {import('./admin-station-foundation-profile.js').ColourName} ColourName */
/** @typedef {import('./admin-station-foundation-profile.js').FoundationProfileStore} FoundationProfileStore */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** The WEX value of a colour, read from the root token by an element on the page. @param {Element} element @param {ColourName} colour */
function rootColour(element, colour) {
  return parseHex(element.ownerDocument.defaultView?.getComputedStyle(element).getPropertyValue(`--wex-color-${colour}`) ?? '');
}

/** A chosen colour as a fill, since no inline CSS is used. @param {Document} document @param {string} className @param {string} hex */
function createFill(document, className, hex) {
  const fill = document.createElementNS(SVG_NAMESPACE, 'svg'); fill.setAttribute('class', className); fill.setAttribute('aria-hidden', 'true');
  const rect = document.createElementNS(SVG_NAMESPACE, 'rect'); rect.setAttribute('width', '100%'); rect.setAttribute('height', '100%'); rect.setAttribute('fill', hex);
  fill.append(rect);
  return fill;
}

/**
 * A colour block with its HEX: the root token fill, covered by the business value when there is one.
 * @param {Document} document @param {ColourName} colour
 */
export function createColourBlock(document, colour) {
  const square = document.createElement('div'); square.className = `wex-admin-foundation__square wex-admin-foundation__square--${colour}`;
  const value = document.createElement('span'); value.className = 'wex-admin-foundation__hex wex-type-navigation-default-semibold';
  square.append(value);

  /** @param {string | null} own The business value. */
  function paint(own) {
    square.querySelector('svg')?.remove();
    if (own) square.prepend(createFill(document, 'wex-admin-foundation__fill', own));
    const shown = own ?? rootColour(square, colour);
    value.textContent = shown ? shown.slice(1).toUpperCase() : '';
    if (shown) square.dataset.foundationInk = inkFor(shown);
  }
  return { element: square, paint };
}

/** @param {Document} document @param {string} text */
function heading(document, text) {
  const node = document.createElement('span'); node.className = 'wex-admin-colour-editor__heading wex-type-body-small-regular'; node.textContent = text;
  return node;
}

/**
 * @param {Document} document
 * @param {{ store: FoundationProfileStore, colour: ColourName, name: string,
 *   presets: ReadonlyArray<readonly [colour: ColourName, name: string]>, onChange: () => void }} options
 */
export function createColourEditor(document, { store, colour, name, presets, onChange }) {
  const element = document.createElement('div'); element.className = 'wex-admin-colour-editor';
  /** The value when the current picker gesture began. @type {string | null} */
  let before = store.value(colour);
  /** The WEX value of the colour being edited. */
  const rootValue = () => rootColour(element, colour);
  /** @param {string} hex Recorded as null when it is the WEX value. */
  const recorded = (hex) => (hex === rootValue() ? null : hex);

  const swatches = presets.map(([preset, label]) => {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'wex-admin-colour-editor__preset';
    button.setAttribute('aria-label', label); button.title = label; button.setAttribute('aria-pressed', 'false');
    return { preset, button, hex: /** @type {string | null} */ (null) };
  });

  /** The business palette as it stands when the editor opens, so a preset keeps its colour while editing. */
  function paintPresets() {
    for (const swatch of swatches) {
      swatch.hex = store.value(swatch.preset) ?? rootColour(element, swatch.preset);
      swatch.button.replaceChildren(...(swatch.hex ? [createFill(document, 'wex-admin-colour-editor__preset-fill', swatch.hex)] : []));
      if (swatch.hex) swatch.button.dataset.foundationInk = inkFor(swatch.hex);
    }
  }

  /** Ticks the first preset that matches the colour shown. @param {string | null} shown */
  function markPreset(shown) {
    const chosen = swatches.find(({ hex }) => hex === shown);
    for (const swatch of swatches) {
      const pressed = swatch === chosen;
      swatch.button.setAttribute('aria-pressed', String(pressed));
      const tick = swatch.button.querySelector('.wex-admin-colour-editor__preset-tick');
      if (!pressed) tick?.remove();
      else if (!tick) {
        const icon = createSystemIcon(document, 'check'); icon.classList.add('wex-admin-colour-editor__preset-tick');
        swatch.button.append(icon);
      }
    }
  }

  /** Redraws the picker and presets, and tells the requester. */
  function update() {
    const shown = store.value(colour) ?? rootValue();
    if (shown) picker.sync(shown);
    markPreset(shown);
    onChange();
  }
  /** Records the gesture in progress as one undo step. */
  function finish() { store.commit(colour, before); before = store.value(colour); update(); }
  /** @param {() => void} change A recorded change, after the one in progress. */
  function step(change) { finish(); change(); before = store.value(colour); update(); }

  const picker = createColourPicker(document, {
    name,
    onInput: (hex) => { store.preview(colour, recorded(hex)); update(); },
    onCommit: finish,
  });
  const list = document.createElement('div'); list.className = 'wex-admin-colour-editor__presets';
  list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Presets');
  list.append(...swatches.map(({ button }) => button));
  for (const swatch of swatches) {
    swatch.button.addEventListener('click', () => {
      const { hex } = swatch;
      if (!hex) return;
      step(() => { const prior = store.value(colour); store.preview(colour, recorded(hex)); store.commit(colour, prior); });
    });
  }
  element.append(heading(document, 'Custom colour'), picker.element, heading(document, 'Presets'), list);

  return {
    element,
    /** Shows the record once the editor is on the page, and again when the profile has loaded. */
    show() {
      paintPresets(); update();
      void store.load().then(() => { before = store.value(colour); paintPresets(); update(); });
    },
    focus: () => picker.focus(),
    close: finish,
    actions: {
      state: () => ({
        canUndo: store.canUndo(colour) || store.value(colour) !== before,
        dirty: store.isDirty(colour),
        publishable: store.isPublishable(colour),
        resettable: store.value(colour) !== null,
      }),
      undo: () => step(() => store.undo(colour)),
      /** @param {'publish' | 'save' | 'reset'} action */
      async run(action) {
        if (action === 'reset') { step(() => store.reset(colour)); return; }
        finish();
        await store[action](colour);
        update();
      },
    },
  };
}
