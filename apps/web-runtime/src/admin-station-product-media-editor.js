import { createOutlinedField } from './admin-station-outlined-field.js';
import { createImageField, imageFieldImages, setImageFieldImages } from './admin-station-image-field.js';
import { setAdminDrawerActionState } from './admin-station-drawer-footer.js';
import { keepFieldStatus, syncContentFieldStatus } from './admin-station-field-status.js';
import { formConfigurationAdapterFor, restoreFormConfiguration } from './admin-station-form-configuration.js';
import { productEditorsState, registerProductEditor } from './admin-station-product-editors.js';
import { productMediaFixture } from './admin-station-product-media.js';
import { productSummaryFixture } from './admin-station-product-summary.js';

/**
 * The Media editor (Owner-directed, 30 November 2026), the presentation's three values, built like the other
 * section editors: Video URL (outlined field), Hero image (one image) and Gallery images (many, with Clear
 * gallery). Media has no combo tabs, as its presentation has none. Video URL and Hero image are required; the
 * gallery may be empty. Choosing images belongs to the host (`wex:admin-media-pick`); values are preview content:
 * nothing is persisted.
 * @param {HTMLElement} shell
 * @param {import('./admin-station-product-media.js').ProductMedia} [product]
 * @param {string} [scopeId]
 */
export function createProductMediaEditor(shell, product = productMediaFixture, scopeId = productSummaryFixture.id) {
  const document = shell.ownerDocument;
  const section = document.createElement('section');
  section.className = 'wex-admin-product-editor';
  section.dataset.adminProductEditor = 'media';
  section.setAttribute('aria-label', 'Media editor');
  section.dataset.formId = 'media';
  section.dataset.formScope = scopeId;

  const video = createOutlinedField(document, { name: 'video-url', label: 'Video URL', value: product.videoUrl, required: true });
  const hero = createImageField(document, { name: 'hero-image', label: 'Hero image', images: product.hero.src ? [product.hero] : [], addText: 'Hero image' });
  const gallery = createImageField(document, { name: 'gallery-images', label: 'Gallery images', images: product.gallery, addText: 'Gallery images', clearText: 'Clear gallery', multiple: true });
  section.append(video, hero, gallery);

  const input = () => video.querySelector('textarea');
  const values = () => ({ video: input()?.value ?? '', hero: imageFieldImages(hero), gallery: imageFieldImages(gallery) });
  let initial = values();
  const mark = () => {
    syncContentFieldStatus(section);
    const box = input();
    box?.setAttribute('aria-invalid', String(box.value.trim() === ''));
  };
  registerProductEditor(section, {
    state: () => {
      const current = values();
      return {
        dirty: JSON.stringify(current) !== JSON.stringify(initial),
        publishable: current.video.trim() !== '' && current.hero.length > 0,
      };
    },
    discard: () => {
      const box = input();
      if (box) {
        box.value = initial.video;
        if (box.parentElement) box.parentElement.dataset.value = initial.video;
      }
      setImageFieldImages(hero, initial.hero);
      setImageFieldImages(gallery, initial.gallery);
      mark();
      section.dispatchEvent(new Event('input', { bubbles: true }));
    },
    /* Publish: the published values become the starting values (Discard then returns to them). */
    publish: () => {
      initial = values();
    },
  });
  keepFieldStatus(section, scopeId);
  void restoreFormConfiguration(section, formConfigurationAdapterFor(shell));
  section.addEventListener('input', () => {
    mark();
    setAdminDrawerActionState(shell, productEditorsState(shell));
  });
  return section;
}
