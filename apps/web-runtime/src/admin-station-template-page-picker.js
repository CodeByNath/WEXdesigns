import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplatePicker } from './admin-station-template-picker.js';
import { createTemplateForm } from './admin-station-template-shelf.js';

/**
 * The page picker (Owner-directed, 26 December 2026): in the Editor, above the layer picker, every page and template of the website. The one
 * chosen opens in the same place, so the layer picker under it has its layers at once. ADR 0049.
 * @typedef {{ title: string, items: ReadonlyArray<{ id: string, name: string }>, pages?: boolean }} PageGroup
 * @param {Document} document @param {{ open: (id: string) => void, add: (name: string) => void }} on
 */
export function createTemplatePagePicker(document, on) {
  const picker = createTemplatePicker(document, 'Pages and templates');
  const { element, menu, setOpen } = picker;
  element.classList.add('wex-admin-template-page-picker');
  /** @param {boolean | undefined} pages */
  const iconOf = (pages) => createSystemIcon(document, pages ? 'document' : 'layers');

  /** New page: its name, in the menu itself. */
  const newPage = () => {
    const root = document.createElement('div');
    root.className = 'wex-admin-template-add';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'wex-dropdown-menu__item--default';
    toggle.setAttribute('role', 'menuitem');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.append(createSystemIcon(document, 'plus'), 'New page');
    const form = createTemplateForm(document, { button: 'Create', placeholder: 'Page name', submit: (name) => { setOpen(false); on.add(name); } });
    form.element.hidden = true;
    toggle.addEventListener('click', () => {
      form.element.hidden = !form.element.hidden;
      toggle.setAttribute('aria-expanded', String(!form.element.hidden));
      if (!form.element.hidden) form.focus();
    });
    root.append(toggle, form.element);
    return root;
  };

  /** @param {ReadonlyArray<PageGroup>} groups @param {string | null} open the open one @param {string} name what it is called */
  const show = (groups, open, name) => {
    setOpen(false);
    menu.replaceChildren();
    for (const { title, items, pages } of groups) {
      if (!items.length && !pages) continue;
      const heading = document.createElement('p');
      heading.className = 'wex-admin-template-page-picker__group wex-type-body-small-regular';
      heading.textContent = title;
      menu.append(heading);
      for (const { id, name: label } of items) picker.row(id === open, iconOf(pages), label, () => { if (id !== open) on.open(id); });
      if (pages) menu.append(newPage());
    }
    picker.showChosen('Page', iconOf(groups.some(({ items, pages }) => pages && items.some(({ id }) => id === open))), name);
  };
  return { element, show };
}
