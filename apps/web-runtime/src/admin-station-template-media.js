import { parsePropertySize, WEX_TEMPLATE_ALT_MAX, wexMediaIn, WexTemplateImageSchema } from '@weerax/schemas';
import { sourceOf, storedMediaOf } from './admin-station-media-shown.js';
import { registeredElement } from './admin-station-element-registration.js';
import { ADMIN_MEDIA_FILES_EVENT, ADMIN_MEDIA_PICK_EVENT, createImageField, imageFieldImages } from './admin-station-image-field.js';
import { createTextBox } from './admin-station-property-controls.js';
import { BUSINESS_LOGO, businessLogo } from './business-logo.js';
import { createSystemIcon, systemIconNames } from './admin-station-system-icons.js';
import { createPlaceholderPicture } from './admin-station-template-placeholder-picture.js';
import { templateElementType } from './admin-station-template-elements.js';
import { endTyping, trackPropertyChange, trackTyping } from './admin-station-template-history.js';

/**
 * The Image and Icon elements (Owner-directed, 26 December 2026; ADR 0046). An Image's picture and its description are content,
 * the same on all devices, kept together on the element as `data-template-image`, so choosing a picture is one step back. The
 * field is the service Media editor's, used unchanged. WEX stores no files: a picture from the device is shown, but only one
 * the host has stored, with a web address, is saved. `admin-station-template-media.css` draws their settings.
 * @typedef {{ src: string, alt: string }} Picture
 */
export const TEMPLATE_IMAGE = 'data-template-image';

/** @param {Element} field */
export const holdsImage = (field) => registeredElement(templateElementType(field))?.content === 'image';

/** @param {Element} field @returns {Picture | null} */
export function templateImage(field) {
  const kept = field.getAttribute(TEMPLATE_IMAGE);
  return kept === null ? null : JSON.parse(kept);
}

/** Whether it shows the business's logo and not a picture of its own (ADR 0060). @param {Element} field */
export const showsBusinessLogo = (field) => field.getAttribute('data-template-image-source') === BUSINESS_LOGO;

/** @param {Picture} picture */
export const imageValue = ({ src, alt }) => JSON.stringify({ src, alt });

/** The picture as it can be saved, or null: one that is only on this device has no web address. @param {Element} field */
export function storableImage(field) {
  const parsed = WexTemplateImageSchema.safeParse(templateImage(field));
  return parsed.success ? parsed.data : null;
}

/** The picture, and once there is one its description. @param {Document} document @param {Element} field */
export function createImageContent(document, field) {
  const box = document.createElement('div');
  box.className = 'wex-admin-template-image-content';
  /** @param {Picture | null} picture */
  const choose = (picture) => {
    trackPropertyChange(field, TEMPLATE_IMAGE, picture && imageValue(picture));
    draw();
  };
  const draw = () => {
    const picture = templateImage(field);
    const image = createImageField(document, { name: 'template-image', label: 'Image', addText: 'Image', images: picture ? [picture] : [] });
    image.addEventListener('input', (event) => {
      if (event.target !== image) return;
      const [chosen] = imageFieldImages(image);
      // A file's name is no description.
      choose(chosen ? { src: chosen.src, alt: '' } : null);
    });
    // The host answers with the picture it has, from its library or once it stored the file.
    for (const name of [ADMIN_MEDIA_PICK_EVENT, ADMIN_MEDIA_FILES_EVENT]) {
      image.addEventListener(name, (event) => {
        if (!(event instanceof CustomEvent)) return;
        event.detail.choose = (/** @type {unknown} */ given) => {
          const parsed = WexTemplateImageSchema.safeParse(given);
          if (!parsed.success) return false;
          // What was described while the file was being stored is kept.
          choose({ src: parsed.data.src, alt: parsed.data.alt || (name === ADMIN_MEDIA_FILES_EVENT ? templateImage(field)?.alt ?? '' : '') });
          return true;
        };
      });
    }
    showAsPreview(image, picture);
    box.replaceChildren(image);
    if (!picture) return;
    if (!storableImage(field)) {
      const note = document.createElement('p');
      note.className = 'wex-admin-template-image-content__note wex-type-body-small-regular';
      note.textContent = 'This image is only on this device. It is not saved until it is in the media library.';
      box.append(note);
    }
    void storedMediaOf(document)?.find(picture.src).then((asset) => {
      if (!wexMediaIn(picture.src) || (asset && !asset.binned) || !image.isConnected) return;
      const note = document.createElement('p');
      note.className = 'wex-admin-template-image-content__note wex-type-body-small-regular';
      note.textContent = asset ? 'This image is in the Bin. Restore it in Media, or choose another one.' : 'This image is not in your media library. Choose another one before you publish.';
      image.after(note);
    }, () => {});
    const alt = createTextBox(document, {
      label: 'Alt text', value: picture.alt, maxLength: WEX_TEMPLATE_ALT_MAX,
      onType: (value) => {
        const now = templateImage(field);
        if (now) trackTyping(field, TEMPLATE_IMAGE, imageValue({ src: now.src, alt: value }));
      },
      onTyped: () => endTyping(field),
    });
    box.append(alt);
  };
  draw();
  return box;
}

/** The field as one wide preview, after the Owner's Elementor reference (26 December 2026): its add action holds the picture, or
 * the placeholder's, and chooses another; Remove stands at the end of its name. @param {HTMLElement} image @param {Picture | null} picture */
function showAsPreview(image, picture) {
  const { ownerDocument: document } = image;
  const title = image.querySelector('.wex-admin-field-repeater__title');
  if (title) {
    title.className = 'wex-admin-template-image-content__name wex-type-body-small-regular';
    title.textContent = 'Choose image';
  }
  const add = image.querySelector('[data-image-add]');
  if (!add) return;
  add.className = 'wex-admin-template-image-content__preview';
  add.setAttribute('aria-label', picture ? 'Choose another image' : 'Choose image');
  if (!picture) { add.replaceChildren(createPlaceholderPicture(document)); return; }
  const shown = document.createElement('img');
  shown.src = picture.src;
  shown.alt = '';
  add.replaceChildren(shown);
}

/** The typed sizes of an Image and an Icon, each with what it is handed to the stylesheet as; without one there is no property. */
const SIZES = /** @type {const} */ ([
  ['data-template-image-width', '--wex-admin-template-image-width'], ['data-template-image-height', '--wex-admin-template-image-height'],
  ['data-template-icon-size', '--wex-admin-template-icon-size'], ['data-template-icon-rotate', '--wex-admin-template-icon-rotate'],
]);

/** @param {Element} field */
function showSizes(field) {
  const { style } = /** @type {HTMLElement} */ (field);
  for (const [attribute, handed] of SIZES) {
    const size = parsePropertySize(field.getAttribute(attribute));
    if (size) style.setProperty(handed, `${size.amount}${size.unit === 'pct' ? '%' : size.unit}`);
    else style.removeProperty(handed);
  }
}

/** Shows every Image's picture and every Icon's icon. @param {Element} editor */
export function showTemplateMedia(editor) {
  for (const field of editor.querySelectorAll('[data-template-element]')) {
    const document = field.ownerDocument;
    if (holdsImage(field)) {
      showSizes(field);
      const picture = showsBusinessLogo(field) ? businessLogo() : templateImage(field);
      let shown = field.querySelector(':scope > .wex-admin-template-picture');
      if (!picture) { shown?.remove(); continue; }
      if (!shown) {
        shown = document.createElement('img');
        shown.className = 'wex-admin-template-picture';
        shown.setAttribute('draggable', 'false');
        field.append(shown);
      }
      if (sourceOf(shown) !== picture.src) shown.setAttribute('src', picture.src);
      shown.setAttribute('alt', picture.alt);
    } else if (templateElementType(field) === 'icon') {
      showSizes(field);
      const chosen = field.getAttribute('data-template-icon') ?? 'star';
      const holder = field.querySelector(':scope > .wex-admin-template-body-element__placeholder');
      if (!holder || (holder.getAttribute('data-icon') ?? 'star') === chosen || !systemIconNames.has(chosen)) continue;
      holder.setAttribute('data-icon', chosen);
      holder.replaceChildren(createSystemIcon(document, /** @type {import('./admin-station-system-icons.js').SystemIconName} */ (chosen)));
    }
  }
}
