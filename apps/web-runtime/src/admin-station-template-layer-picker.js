import { createSystemIcon } from './admin-station-system-icons.js';
import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { createTemplateElementMenu } from './admin-station-template-element-menu.js';
import { holdsTemplateElements, isMainWrapper, templateElementsIn, templateLayerName } from './admin-station-template-elements.js';
import { createTemplatePicker } from './admin-station-template-picker.js';

/**
 * The layer picker (Owner-directed, 25 December 2026): while an element is edited, a full width dropdown under the heading
 * shows it and opens the whole layer tree, every level of it, so any layer can be edited without going back to Layers. Each row of
 * the dropdown (`admin-station-template-picker.js`) has the layer's indent, icon and name, as in Layers. The Main wrapper and a Div
 * have Layers' plus at the end of their row too (Owner-directed, 26 December 2026): it opens the same elements under that row,
 * and the one added is then edited.
 * @param {Document} document @param {(field: Element) => void} onPick
 */
export function createTemplateLayerPicker(document, onPick) {
  const picker = createTemplatePicker(document, 'Layers');
  const { element: box, menu, trigger, setOpen } = picker;

  /** Layers' plus for `field` and the elements it opens. @param {Element} field @param {string} label @param {HTMLElement} row */
  const plusFor = (field, label, row) => {
    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';
    plus.setAttribute('aria-label', `Add New to ${label}`);
    plus.setAttribute('aria-haspopup', 'menu');
    plus.setAttribute('aria-expanded', 'false');
    plus.append(createSystemIcon(document, 'plus'));
    return [plus, createTemplateElementMenu(document, () => field, plus, row, {
      opened: (elements) => elements.scrollIntoView({ block: 'nearest' }),
      added: (element) => {
        setOpen(false);
        onPick(element);
        trigger.focus();
      },
    })];
  };
  /** Draws the trees under `roots`, the Main wrappers, with `selected` chosen. @param {readonly Element[]} roots @param {Element} selected */
  const show = (roots, selected) => {
    setOpen(false);
    menu.replaceChildren();
    /** @param {Element} field @param {number} depth */
    const add = (field, depth) => {
      const label = templateLayerName(field);
      const type = isMainWrapper(field) ? 'root' : field.getAttribute('data-template-element') ?? 'div';
      const { row, item } = picker.row(field === selected, createTemplateElementIcon(document, type), label, () => onPick(field));
      if (depth > 0) {
        const indents = document.createElement('span');
        indents.className = 'wex-admin-template-layer__indents';
        for (let step = 0; step < depth; step++) indents.append(document.createElement('span'));
        item.prepend(indents);
      }
      if (holdsTemplateElements(field)) row.append(...plusFor(field, label, row));
      if (field === selected) picker.showChosen('Layer', createTemplateElementIcon(document, type), label);
      for (const child of templateElementsIn(field)) add(child, depth + 1);
    };
    for (const root of roots) add(root, 0);
  };
  return { element: box, show };
}
