import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * The plus outside the Main wrappers, under the last one in the body shell (Owner-directed, 26 December 2026). It opens two actions:
 * a new section, which is another Main wrapper, and one from a saved template. It stands beside the page, never in it.
 * @param {Document} document @param {{ section: () => void, template: () => void }} on
 */
export function createTemplateOutside(document, on) {
  const element = document.createElement('div');
  element.className = 'wex-admin-template-outside';
  element.hidden = true;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-button wex-button--small wex-button--primary wex-action-button-icon-only--small wex-action-button-icon-only--circular';
  toggle.append(createSystemIcon(document, 'plus'));
  const choices = document.createElement('div');
  choices.className = 'wex-admin-template-outside__choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Add a section');
  /** @param {boolean} open */
  const setOpen = (open) => {
    choices.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close' : 'Add a section');
    toggle.title = open ? 'Close' : 'Add a section';
    toggle.replaceChildren(createSystemIcon(document, open ? 'x' : 'plus'));
  };
  for (const [icon, label, run] of /** @type {const} */ ([['layers', 'New section', on.section], ['photo', 'From template', on.template]])) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-editor wex-action-button-editor--stacked';
    const name = document.createElement('span');
    name.textContent = label;
    tile.append(createSystemIcon(document, icon), name);
    tile.addEventListener('click', () => { setOpen(false); run(); });
    choices.append(tile);
  }
  setOpen(false);
  toggle.addEventListener('click', () => {
    setOpen(Boolean(choices.hidden));
    element.scrollIntoView({ block: 'nearest' });
  });
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || choices.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    toggle.focus();
  });
  element.append(toggle, choices);
  return {
    element,
    /** @param {boolean} shown */
    show(shown) { element.hidden = !shown; if (!shown) setOpen(false); },
  };
}
