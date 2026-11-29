import { createSystemIcon } from './admin-station-system-icons.js';

/** @typedef {{ src: string, alt: string }} FieldImage */
/** @typedef {{ name: string, label: string, images: ReadonlyArray<FieldImage>, addText: string, clearText?: string, multiple?: boolean }} ImageFieldOptions */

export const ADMIN_MEDIA_PICK_EVENT = 'wex:admin-media-pick';
export const ADMIN_MEDIA_FILES_EVENT = 'wex:admin-media-files';

/** @type {WeakMap<Element, { read: () => FieldImage[], write: (images: ReadonlyArray<FieldImage>) => void }>} */
const fields = new WeakMap();

/**
 * Image field (Media editor, Owner-directed 30 November 2026): one field (`data-field-name`) built like a list, so
 * the heading, dividers, gaps and Form Editor behaviour are the shared ones: a heading like the section's, each
 * image in the presentation's frame with an icon only Remove beside it, then the icon and label action that adds
 * (and, with `clearText`, one that clears them all). The add action opens the device's image chooser (many files for
 * `multiple`, one otherwise) and shows what is chosen; a single image field offers it only while it has no image.
 * A host with its own media library may cancel `wex:admin-media-pick` and answer with `setImageFieldImages`; the
 * chosen files are announced as `wex:admin-media-files` for the host to store, as WEX stores nothing. Add and
 * Remove are content changes (input events), never Form configuration changes. Not a registered Global Component.
 * @param {Document} document @param {ImageFieldOptions} options
 */
export function createImageField(document, { name, label, images, addText, clearText, multiple = false }) {
  const box = document.createElement('div');
  box.className = `wex-admin-field-repeater wex-admin-image-field${multiple ? '' : ' wex-admin-image-field--single'}`;
  box.dataset.fieldName = name;
  box.dataset.fieldLabel = label;
  box.setAttribute('role', 'group');
  const title = document.createElement('h4');
  title.className = 'wex-admin-field-repeater__title wex-type-navigation-small-semibold';
  title.id = `wex-admin-field-${name}-label`;
  title.textContent = label;
  box.setAttribute('aria-labelledby', title.id);
  const list = document.createElement('ul');
  list.className = 'wex-admin-image-field__images';
  /** @type {FieldImage[]} */
  let current = [];
  const changed = () => box.dispatchEvent(new Event('input', { bubbles: true }));
  /** @param {ReadonlyArray<FieldImage>} next */
  const write = (next) => {
    current = next.map((image) => ({ src: image.src, alt: image.alt }));
    list.hidden = current.length === 0;
    /* A single image field that is filled offers no add action. */
    box.toggleAttribute('data-image-filled', !multiple && current.length > 0);
    list.replaceChildren(...current.map((image, index) => {
      const item = document.createElement('li');
      item.className = 'wex-admin-image-field__item';
      const frame = document.createElement('div');
      frame.className = 'wex-admin-product-summary__image wex-admin-product-media__image';
      const picture = document.createElement('img');
      picture.src = image.src;
      picture.alt = image.alt;
      picture.loading = 'lazy';
      frame.append(picture);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small';
      const removeLabel = `Remove ${label.toLowerCase()} ${multiple ? index + 1 : ''}`.trim();
      remove.setAttribute('aria-label', removeLabel);
      remove.title = removeLabel;
      remove.append(createSystemIcon(document, 'x'));
      remove.addEventListener('click', () => {
        write(current.filter((_, at) => at !== index));
        changed();
      });
      item.append(frame, remove);
      return item;
    }));
  };
  const actions = document.createElement('div');
  actions.className = 'wex-admin-image-field__actions';
  /** @param {import('./admin-station-system-icons.js').SystemIconName} icon @param {string} text @param {string} aria */
  const action = (icon, text, aria) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-button wex-button--small wex-button--neutral wex-admin-field-repeater__action';
    button.setAttribute('aria-label', aria);
    button.append(createSystemIcon(document, icon), text);
    actions.append(button);
    return button;
  };
  const add = action('plus', addText, `Add ${addText.toLowerCase()}`);
  add.dataset.imageAdd = '';
  const chooser = document.createElement('input');
  chooser.type = 'file';
  chooser.accept = 'image/*';
  chooser.multiple = multiple;
  chooser.hidden = true;
  chooser.addEventListener('change', (event) => {
    /* The chooser is not a value of its own: only the images it adds are announced as a change. */
    event.stopPropagation();
    const files = [...(chooser.files ?? [])].filter((file) => file.type.startsWith('image/'));
    chooser.value = '';
    const view = document.defaultView;
    if (!files.length || !view) return;
    const chosen = files.map((file) => ({ src: view.URL.createObjectURL(file), alt: file.name }));
    write(multiple ? [...current, ...chosen] : chosen.slice(0, 1));
    box.dispatchEvent(new CustomEvent(ADMIN_MEDIA_FILES_EVENT, { bubbles: true, detail: { field: name, files } }));
    changed();
  });
  chooser.addEventListener('input', (event) => event.stopPropagation());
  add.addEventListener('click', () => {
    const open = box.dispatchEvent(new CustomEvent(ADMIN_MEDIA_PICK_EVENT, { bubbles: true, cancelable: true, detail: { field: name, multiple } }));
    if (open) chooser.click();
  });
  if (clearText) {
    const clear = action('x', clearText, clearText);
    clear.dataset.imageClear = '';
    clear.addEventListener('click', () => {
      if (!current.length) return;
      write([]);
      changed();
    });
  }
  write(images);
  fields.set(box, { read: () => current.map((image) => ({ ...image })), write });
  box.append(title, list, actions, chooser);
  return box;
}

/** @param {Element} box @returns {FieldImage[]} */
export function imageFieldImages(box) {
  return fields.get(box)?.read() ?? [];
}

/** The host's answer to a pick, and Discard. @param {Element} box @param {ReadonlyArray<FieldImage>} images */
export function setImageFieldImages(box, images) {
  fields.get(box)?.write(images);
}
