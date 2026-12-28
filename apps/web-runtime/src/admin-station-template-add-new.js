import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateWireframe } from './admin-station-template-wireframes.js';

/**
 * Add New: the wireframe of every kind of template, apart from what was made (Owner-directed, 28 December 2026, after the Owner's
 * theme builder reference; ADR 0049). A click on one starts a blank template of that kind. One button in the
 * Templates header opens it and, while it is shown, is Back to the templates.
 */

/** One kind's wireframe, which starts a template of that kind: in Add New, and among the templates for a kind that has none yet
 * (Owner-directed, 28 December 2026). @param {Document} document @param {string} name @param {(name: string) => void} create */
export function createWireframeCard(document, name, create) {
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
  open.className = 'wex-admin-template-card__open';
  open.dataset.adminTemplateCreate = name;
  open.setAttribute('aria-label', `Add New ${name}`);
  open.append(createTemplateWireframe(document, name));
  open.addEventListener('click', () => create(name));
  item.append(head, open);
  return item;
}

/** @param {Document} document @param {readonly string[]} kinds @param {{ create: (name: string) => void, add: () => void, back: () => void }} on */
export function createTemplateAddNew(document, kinds, on) {
  // The Templates header's own button, in place of the three dots.
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wex-button wex-button--small wex-button--neutral wex-admin-template-new__trigger';

  const view = document.createElement('section');
  view.className = 'wex-admin-drawer-section wex-admin-template-new';
  view.setAttribute('aria-label', 'Add New');
  view.hidden = true;
  const head = document.createElement('div');
  head.className = 'wex-admin-product-section-head';
  const heading = document.createElement('h3');
  heading.className = 'wex-admin-product-section-head__name wex-type-navigation-small-semibold';
  heading.textContent = 'Add New';
  head.append(heading);
  const list = document.createElement('ul');
  list.className = 'wex-admin-template-cards';
  list.append(...kinds.map((name) => createWireframeCard(document, name, on.create)));
  view.append(head, list);
  /** @param {boolean} shown */
  const show = (shown) => {
    view.hidden = !shown;
    button.replaceChildren(createSystemIcon(document, shown ? 'chevron-left' : 'plus'), shown ? 'Back' : 'Add New');
  };
  show(false);
  button.addEventListener('click', () => { if (view.hidden) on.add(); else on.back(); });
  return { button, view, show };
}
