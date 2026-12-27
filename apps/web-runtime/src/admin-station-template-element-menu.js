import { createTemplateElementIcon } from './admin-station-template-element-icons.js';
import { TEMPLATE_ELEMENTS, addTemplateElement, mayHoldType } from './admin-station-template-elements.js';

/** The element dropdown a plus control opens, the elements `targetOf` may hold as icon-over-label tiles. It
 * has no search and no Browse all while every element is in view (Owner-directed). A chosen tile adds that element from the one
 * `targetOf` gives (last inside it), then `added` runs with it. `opened` runs once the menu shows. @param {Document} document
 * @param {() => Element | null} targetOf @param {HTMLElement} toggle @param {HTMLElement} host
 * @param {{ opened: (menu: HTMLElement) => void, added: (element: HTMLElement) => void }} on */
export function createTemplateElementMenu(document, targetOf, toggle, host, on) {
  const menu = document.createElement('div');
  menu.className = 'wex-dropdown-menu--default wex-admin-template-element-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Elements');
  // Focused as it opens, so Escape, the arrows and leaving it work before a tile is chosen.
  menu.tabIndex = -1;
  menu.hidden = true;
  const close = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  const grid = document.createElement('div');
  grid.className = 'wex-admin-template-element-grid';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Elements');
  /** @type {HTMLButtonElement[]} */
  const every = [];
  /** Those in view. */
  let tiles = every;
  for (const [type, label] of TEMPLATE_ELEMENTS) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-editor wex-action-button-editor--stacked wex-admin-template-element-tile';
    tile.setAttribute('role', 'menuitem');
    const name = document.createElement('span');
    name.textContent = label;
    tile.append(createTemplateElementIcon(document, type), name);
    tile.addEventListener('click', () => {
      const target = targetOf();
      const element = target ? addTemplateElement(target, type, label) : null;
      close();
      if (element) on.added(element);
    });
    every.push(tile);
    grid.append(tile);
  }
  menu.append(grid);
  toggle.addEventListener('click', () => {
    if (!menu.hidden) { close(); return; }
    const target = targetOf();
    TEMPLATE_ELEMENTS.forEach(([type], index) => { const tile = every[index]; if (tile) tile.hidden = !target || !mayHoldType(target, type); });
    tiles = every.filter((tile) => !tile.hidden);
    menu.hidden = false;
    on.opened(menu);
    toggle.setAttribute('aria-expanded', 'true');
    menu.focus({ preventScroll: true });
  });
  host.addEventListener('keydown', (event) => {
    // The focus goes back first: hiding what has it would count as leaving a dropdown this one stands in.
    if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); toggle.focus(); close(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      if (menu.hidden || !menu.contains(document.activeElement)) return;
      event.preventDefault();
      const index = tiles.findIndex((tile) => tile === document.activeElement);
      const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
      const next = forward ? index + 1 : Math.max(index, 0) - 1;
      tiles[(next + tiles.length) % tiles.length]?.focus();
    }
  });
  host.addEventListener('focusout', (event) => { if (!(event.relatedTarget instanceof Node) || !host.contains(event.relatedTarget)) close(); });
  return menu;
}
