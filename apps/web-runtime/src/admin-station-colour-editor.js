/**
 * The colour record editor shown in the Admin Modal Editor, in one column: the picker, then the presets. It
 * works on one record of the business Foundation profile, a root colour or an added swatch (which also has
 * a Name field above the picker), and never writes a token.
 */
import { inkFor, parseHex } from './admin-station-colour-math.js';
import { createColourPicker } from './admin-station-colour-picker.js';
import { swatchKey } from './admin-station-foundation-profile.js';
import { createOutlinedField } from './admin-station-outlined-field.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/** @typedef {import('./admin-station-foundation-profile.js').ColourName} ColourName */
/** @typedef {import('./admin-station-foundation-profile.js').FoundationProfileStore} FoundationProfileStore */
/** @typedef {import('@weerax/schemas').WexFoundationSwatchGroup} SwatchGroup */
/** @typedef {{ id: string, group: SwatchGroup, startHex: () => string | null }} AddedSwatch */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** The WEX value of a colour, read from the root token by an element on the page. @param {Element} element @param {ColourName | null} colour */
export function rootColour(element, colour) {
  if (!colour) return null;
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
 * An added swatch has no root token, so it names none and always shows its own value.
 * @param {Document} document @param {ColourName | null} [colour]
 */
export function createColourBlock(document, colour = null) {
  const square = document.createElement('div'); square.className = colour ? `wex-admin-foundation__square wex-admin-foundation__square--${colour}` : 'wex-admin-foundation__square';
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
 * A root colour: recorded only while it differs from the WEX value.
 * @param {FoundationProfileStore} store @param {ColourName} colour @param {() => Element} anchor
 */
function rootSubject(store, colour, anchor) {
  const rootValue = () => rootColour(anchor(), colour);
  return {
    key: colour,
    nameField: null,
    snapshot: () => store.value(colour),
    shown: () => store.value(colour) ?? rootValue(),
    /** @param {string} hex */
    write: (hex) => store.preview(colour, hex === rootValue() ? null : hex),
    reload: () => {},
    complete: () => true,
    resettable: () => store.value(colour) !== null,
    reset: () => store.reset(colour),
    removable: () => false,
    remove: () => Promise.resolve(false),
  };
}

/**
 * An added swatch: its name and colour are one record, which exists once it has a name. An emptied name
 * keeps the last one recorded. It has no WEX value, so there is nothing to reset to.
 * @param {Document} document @param {FoundationProfileStore} store @param {AddedSwatch} added
 */
function swatchSubject(document, store, { id, group, startHex }) {
  const key = swatchKey(id);
  /** @type {string | null} */
  let hex = null;
  const nameField = createOutlinedField(document, { name: 'swatch-name', label: 'Name', value: store.swatch(key)?.name ?? '', required: true });
  const input = /** @type {HTMLTextAreaElement} */ (nameField.querySelector('textarea'));
  const shown = () => store.swatch(key)?.value ?? hex ?? startHex();
  const record = () => {
    const name = input.value.trim();
    const value = shown();
    if (name && value) store.preview(key, { id, group, name, value });
  };
  /** Shows the recorded name; an unrecorded one keeps its colour for the next entry. */
  const reload = () => {
    const name = store.swatch(key)?.name ?? '';
    input.value = name;
    const control = input.parentElement;
    if (control) control.dataset.value = name;
  };
  return {
    key,
    nameField: { box: nameField, input, record },
    snapshot: () => store.swatch(key),
    shown,
    /** @param {string} next */
    write(next) {
      hex = next;
      const held = store.swatch(key);
      if (held) store.preview(key, { ...held, value: next });
      else record();
    },
    reload,
    complete: () => input.value.trim() !== '',
    resettable: () => false,
    reset: () => {},
    removable: () => store.swatch(key) !== null,
    remove: () => store.remove(key),
  };
}

/**
 * @param {Document} document
 * @param {{ store: FoundationProfileStore, colour?: ColourName, added?: AddedSwatch, name: string,
 *   presets: ReadonlyArray<readonly [colour: ColourName, name: string]>, onChange: () => void,
 *   onRemoved?: () => void }} options
 *   Give either `colour`, a root colour, or `added`, a business's own swatch, which can be removed.
 */
export function createColourEditor(document, { store, colour, added, name, presets, onChange, onRemoved }) {
  const element = document.createElement('div'); element.className = 'wex-admin-colour-editor';
  const subject = added ? swatchSubject(document, store, added) : rootSubject(store, /** @type {ColourName} */ (colour), () => element);
  const { key, nameField } = subject;
  /** The record when the current gesture began. */
  let before = subject.snapshot();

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
    const shown = subject.shown();
    if (shown) picker.sync(shown);
    markPreset(shown);
    onChange();
  }
  /** Records the gesture in progress as one undo step. */
  function finish() { store.commit(key, before); before = subject.snapshot(); update(); }
  /** @param {() => void} change A recorded change, after the one in progress. */
  function step(change) { finish(); change(); before = subject.snapshot(); update(); }

  const picker = createColourPicker(document, {
    name,
    onInput: (hex) => { subject.write(hex); update(); },
    onCommit: finish,
  });
  const list = document.createElement('div'); list.className = 'wex-admin-colour-editor__presets';
  list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Presets');
  list.append(...swatches.map(({ button }) => button));
  for (const swatch of swatches) {
    swatch.button.addEventListener('click', () => {
      const { hex } = swatch;
      if (!hex) return;
      step(() => { const prior = subject.snapshot(); subject.write(hex); store.commit(key, prior); });
    });
  }
  element.append(heading(document, 'Custom colour'), picker.element, heading(document, 'Presets'), list);
  if (nameField) {
    element.dataset.colourEditorNamed = '';
    element.prepend(nameField.box);
    nameField.input.addEventListener('input', () => { nameField.record(); update(); });
    nameField.input.addEventListener('change', finish);
    // A name is one line.
    nameField.input.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); finish(); } });
  }

  return {
    element,
    /** Shows the record once the editor is on the page, and again when the profile has loaded. */
    show() {
      paintPresets(); update();
      void store.load().then(() => { before = subject.snapshot(); subject.reload(); paintPresets(); update(); });
    },
    focus: () => (nameField && !nameField.input.value ? nameField.input.focus() : picker.focus()),
    close: finish,
    actions: {
      state: () => ({
        canUndo: store.canUndo(key) || subject.snapshot() !== before,
        dirty: store.isDirty(key),
        // Nothing can be saved or published while a required name is empty.
        saveable: subject.complete(),
        publishable: subject.complete() && store.isPublishable(key),
      }),
      undo: () => step(() => { store.undo(key); subject.reload(); }),
      /** The header's options: Reset for a root colour, Remove for an added swatch. */
      menu: () => (added
        ? [{ action: /** @type {const} */ ('remove'), disabled: !subject.removable() }]
        : [{ action: /** @type {const} */ ('reset'), disabled: !subject.resettable() }]),
      /** @param {'publish' | 'save' | 'discard' | 'reset' | 'remove'} action */
      async run(action) {
        if (action === 'reset') { step(subject.reset); return; }
        if (action === 'discard') { step(() => { store.discard(key); subject.reload(); }); return; }
        if (action === 'remove') {
          if (!await subject.remove()) return;
          // Closing records the gesture in progress, so there must be none.
          before = subject.snapshot();
          onChange();
          onRemoved?.();
          return;
        }
        finish();
        await store[action](key);
        update();
      },
    },
  };
}
