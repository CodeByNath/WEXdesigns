import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

/**
 * Add New: the wireframe of every kind of template, apart from what was made (Owner-directed, 28 December 2026, after the Owner's
 * theme builder reference; ADR 0049). A click on one starts a blank template of that kind; Back returns to the templates.
 */

/** @param {Document} document @param {string} name @param {(name: string) => void} create */
function wireframeCard(document, name, create) {
  const item = document.createElement('li');
  item.className = 'wex-admin-template-card';
  const head = document.createElement('div');
  head.className = 'wex-admin-template-card__head wex-admin-template-new__head';
  const title = document.createElement('span');
  title.className = 'wex-admin-template-card__title wex-type-navigation-small-semibold';
  title.textContent = name;
  head.append(title);
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'wex-admin-template-card__open wex-admin-template-new__open';
  open.dataset.adminTemplateCreate = name;
  open.setAttribute('aria-label', `Add New ${name}`);
  // The Drawer header's icon tile: the primary tone in a circle. The whole wireframe is the button.
  const plus = document.createElement('span');
  plus.className = 'wex-action-button-icon-only--default wex-action-button-icon-only--circular wex-admin-shell__drawer-header-icon wex-admin-template-new__plus';
  plus.setAttribute('aria-hidden', 'true');
  plus.append(createSystemIcon(document, 'plus'));
  open.append(createTemplateWireframe(document, name), plus);
  open.addEventListener('click', () => create(name));
  item.append(head, open);
  return item;
}

/** @param {Document} document @param {readonly string[]} kinds @param {{ create: (name: string) => void, back: () => void }} on */
export function createTemplateAddNew(document, kinds, on) {
  // The Templates header's own button, in place of the three dots.
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wex-button wex-button--small wex-button--primary wex-admin-template-new__trigger';
  button.append(createSystemIcon(document, 'plus'), 'Add New');

  const view = document.createElement('section');
  view.className = 'wex-admin-drawer-section wex-admin-template-new';
  view.setAttribute('aria-label', 'Add New');
  view.hidden = true;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'wex-button wex-button--small wex-button--borderless wex-admin-template-new__back';
  back.append(createSystemIcon(document, 'chevron-left'), 'Back');
  back.addEventListener('click', on.back);
  const head = document.createElement('div');
  head.className = 'wex-admin-product-section-head';
  const heading = document.createElement('h3');
  heading.className = 'wex-admin-product-section-head__name wex-type-navigation-small-semibold';
  heading.textContent = 'Add New';
  head.append(heading);
  const list = document.createElement('ul');
  list.className = 'wex-admin-template-cards';
  list.append(...kinds.map((name) => wireframeCard(document, name, on.create)));
  view.append(back, head, list);
  return {
    button,
    view,
    /** @param {boolean} shown @param {boolean} [canGoBack] Back is there only when Add New was opened from a section. */
    show(shown, canGoBack = true) {
      view.hidden = !shown;
      button.hidden = shown;
      back.hidden = !canGoBack;
    },
    /** For the keyboard, once the button that opened it is gone. */
    focus: () => (back.hidden ? list.querySelector('button') : back)?.focus(),
  };
}
