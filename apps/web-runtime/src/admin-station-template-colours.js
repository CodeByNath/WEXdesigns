import { WEX_ADDED_COLOUR_PREFIX, WexFoundationColourNameSchema } from '@weerax/schemas';
import { inkFor } from './admin-station-colour-math.js';
import { foundationProfileStoreFor, swatchKey } from './admin-station-foundation-profile.js';

/**
 * The business's own colours in the template editor (ADR 0047): those it changed on the Foundation page and those it added,
 * as that page shows them. They reach only the elements in the body shell, never the Studio's own colours: each is handed to the
 * stylesheet as a property, as the device's width is, and `admin-station-template-properties.css` and `-text.css` draw it in place of its
 * WEX token. With nothing changed there is no property and the token is drawn.
 */
const CHANGED = '--wex-admin-template-colour-';
/** The properties that may have an added colour, each with what its own colour is handed over as. */
export const TEMPLATE_ADDED_COLOURS = /** @type {const} */ ([
  ['background', '--wex-admin-template-added-background'], ['border-color', '--wex-admin-template-added-border'],
  ['text-color', '--wex-admin-template-added-text'], ['icon-color', '--wex-admin-template-added-icon'],
  ['icon-hover-color', '--wex-admin-template-added-icon-hover'],
]);

/** @param {HTMLElement} shell @param {HTMLElement} main the body shell */
export function createTemplateColours(shell, main) {
  const store = foundationProfileStoreFor(shell);
  const added = () => [...store.swatches('base'), ...store.swatches('system')]
    .map(({ id, name, value }) => ({ code: `${WEX_ADDED_COLOUR_PREFIX}${id}`, name, value, kept: store.isKept(swatchKey(id)) }));
  return {
    load: store.load,
    /** The added colours, as choices: only saved ones, so a saved template never names one a reload would lose. */
    choices: () => added().filter(({ kept }) => kept).map(({ code, name }) => ({ code, name })),
    /** Shows `editor`'s elements in the business's colours, for the values they have now; `surface` hands over the changed ones.
     * @param {Element} editor @param {HTMLElement} [surface] */
    show(editor, surface = main) {
      for (const name of WexFoundationColourNameSchema.options) {
        const value = store.value(name);
        if (value) surface.style.setProperty(`${CHANGED}${name}`, value);
        else surface.style.removeProperty(`${CHANGED}${name}`);
      }
      const values = new Map(added().map(({ code, value }) => [code, value]));
      for (const field of editor.querySelectorAll('.wex-admin-template-canvas, [data-template-element]')) {
        if (!(field instanceof HTMLElement)) continue;
        for (const [property, handed] of TEMPLATE_ADDED_COLOURS) {
          const value = values.get(field.getAttribute(`data-template-${property}`) ?? '');
          if (value) field.style.setProperty(handed, value);
          else field.style.removeProperty(handed);
        }
        // Its name stays readable on a colour of the business's own.
        const background = field.getAttribute('data-template-background') ?? '';
        const own = values.get(background) ?? WexFoundationColourNameSchema.options.filter((name) => name === background).map(store.value)[0];
        if (own) field.setAttribute('data-template-ink', inkFor(own));
        else field.removeAttribute('data-template-ink');
      }
    },
  };
}

/** @typedef {ReturnType<typeof createTemplateColours>} TemplateColours */
