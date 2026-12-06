/** Product sections supplied by the Owner's reference. All eleven sections have preview content. */
export const productSections = [
  { id: 'overview', label: 'Overview' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'description', label: 'Description' },
  { id: 'media', label: 'Media' },
  { id: 'snapshot', label: 'Snapshot' },
  { id: 'meeting', label: 'Meeting' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'info', label: 'Info' },
  { id: 'product-keywords', label: 'Keywords' },
  { id: 'faq-booking', label: 'FAQs' },
  { id: 'booking', label: 'Booking' },
];

/** The numbered name of a section, as the navigation prints it. @param {string} id */
export function productSectionHeading(id) {
  const index = productSections.findIndex((section) => section.id === id);
  return `${index + 1}. ${productSections[index]?.label ?? ''}`;
}

/**
 * A section heading: the name, with its step count ("1 / 11") in the same count badge the Promotions heading uses, on
 * the same line, space between. Shared by the product sections and the template sections.
 * @param {Document} document @param {string} label @param {number} place @param {number} total @param {string} [className]
 */
export function createSectionHead(document, label, place, total, className = '') {
  const head = document.createElement('div');
  head.className = `wex-admin-product-section-head ${className}`.trim();
  const name = document.createElement('h3');
  name.className = 'wex-admin-product-section-head__name wex-type-navigation-small-semibold';
  name.textContent = label;
  const count = document.createElement('span');
  count.className = 'wex-admin-product-section-head__count wex-type-body-small-regular';
  count.textContent = `${place} / ${total}`;
  head.append(name, count);
  return head;
}

/**
 * The heading of a product section as the reference prints it.
 * @param {Document} document @param {string} id @param {string} [className]
 */
export function createProductSectionHead(document, id, className = '') {
  const index = productSections.findIndex((section) => section.id === id);
  return createSectionHead(document, productSections[index]?.label ?? '', index + 1, productSections.length, className);
}

/** @typedef {{ id: string, label: string, text?: string }} SectionNavEntry */

/**
 * The Full-mode section navigation, shared by the product sections (service Drawer) and the template sections (Modal
 * Editor): hovering or focusing an item previews its section in the main content shell, leaving returns to the
 * selected one, clicking selects it.
 * @param {HTMLElement} body
 * @param {readonly SectionNavEntry[]} entries
 * @param {{ label: string, nextButton?: HTMLButtonElement, previousButton?: HTMLButtonElement, onShow?: (id: string) => void }} options
 */
export function createSectionNav(body, entries, { label, nextButton, previousButton, onShow }) {
  const document = body.ownerDocument;
  const sections = entries;
  const nav = document.createElement('nav');
  nav.className = 'wex-admin-product-sections';
  nav.setAttribute('aria-label', label);
  const list = document.createElement('ol');
  list.className = 'wex-admin-product-sections__list';
  const first = sections[0]?.id ?? '';
  body.dataset.adminProductSection = first;
  /* The selected section stays readable while another one is previewed (the section editors follow it). */
  body.dataset.adminProductSelected = first;
  /** The selected section; the one in the main content shell follows it, or the hovered or focused one while previewing (same as the Drawer Sidebar tabs). */
  let selected = first;
  /** @param {string} id */
  const select = (id) => {
    selected = id;
    body.dataset.adminProductSelected = id;
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(sections[index]?.id === id)));
    if (nextButton) nextButton.disabled = sections.at(-1)?.id === selected;
    if (previousButton) previousButton.disabled = sections[0]?.id === selected;
    show(id);
  };
  /** @param {string} id */
  const show = (id) => {
    body.dataset.adminProductSection = id;
    if (id === selected) delete body.dataset.adminProductPreview;
    else body.dataset.adminProductPreview = '';
    onShow?.(id);
  };
  /** @type {HTMLButtonElement[]} */
  const buttons = [];
  entries.forEach((entry) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wex-admin-product-sections__tab';
    button.textContent = entry.text ?? entry.label;
    button.setAttribute('aria-pressed', String(entry.id === selected));
    const enter = () => show(entry.id);
    button.addEventListener('pointerenter', enter);
    button.addEventListener('focus', enter);
    button.addEventListener('click', () => select(entry.id));
    item.append(button);
    list.append(item);
    buttons.push(button);
  });
  /** @param {HTMLButtonElement | undefined} control @param {number} direction */
  const bindStep = (control, direction) => {
    if (!control) return;
    control.hidden = false;
    control.onclick = () => {
      if (control.disabled) return;
      const index = sections.findIndex((section) => section.id === selected) + direction;
      const section = sections[index];
      if (!section) return;
      select(section.id);
      buttons[index]?.focus();
    };
  };
  bindStep(previousButton, -1);
  bindStep(nextButton, 1);
  select(selected);
  /* The selected section returns only when the pointer or focus leaves the whole list, not each item, so crossing the gap between two items never flashes the selected section. */
  list.addEventListener('pointerleave', () => show(selected));
  list.addEventListener('focusout', (event) => {
    const next = /** @type {Node | null} */ (/** @type {FocusEvent} */ (event).relatedTarget);
    if (next !== null && list.contains(next)) return;
    show(selected);
  });
  nav.append(list);
  return nav;
}

/** Full-mode product navigation. Other Drawer modes retain the original Presentation.
 * @param {HTMLElement} body @param {HTMLButtonElement} [nextButton] @param {HTMLButtonElement} [previousButton] */
export function createProductSections(body, nextButton, previousButton) {
  return createSectionNav(body, productSections.map((section) => ({ ...section, text: productSectionHeading(section.id) })),
    { label: 'Product sections', nextButton, previousButton });
}
