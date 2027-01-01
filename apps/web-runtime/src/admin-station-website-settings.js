import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createPropertyControl } from './admin-station-property-controls.js';
import { websiteSettingsFor } from './admin-station-website-settings-state.js';

/**
 * Account, Settings (ADR 0065): the Modal with the settings of the website. A switch shows what the website has stored and is saved when it is
 * pressed; it moves once the website says so.
 */
const ON_OFF = Object.freeze([Object.freeze({ code: 'on', name: 'On' }), Object.freeze({ code: 'off', name: 'Off' })]);

/** @param {Document} document @param {string} tag @param {string} className @param {string} [text] */
function element(document, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** @param {HTMLElement} shell @param {HTMLElement} opener has the keyboard again once it is closed */
export function openWebsiteSettings(shell, opener) {
  const store = websiteSettingsFor(shell);
  if (!store) return;
  const document = shell.ownerDocument;
  const body = element(document, 'div', 'wex-admin-website-settings');
  const heading = element(document, 'h2', 'wex-component-title', 'Website');
  heading.id = 'wex-admin-website-settings-title';
  const message = element(document, 'p', 'wex-admin-website-settings__words wex-type-body-small-regular');
  message.setAttribute('role', 'status');
  const again = /** @type {HTMLButtonElement} */ (element(document, 'button', 'wex-button wex-button--small wex-button--neutral wex-admin-website-settings__again', 'Try again'));
  again.type = 'button';
  const list = element(document, 'ul', 'wex-admin-website-settings__list');
  list.setAttribute('aria-labelledby', heading.id);
  body.append(heading, message, again, list);
  /** What was said of the last change; what the website is, or is not, comes first. */
  let said = '';
  let saving = false;

  function paint() {
    const { now, known, problem } = store?.state() ?? { now: null, known: false, problem: '' };
    const locked = saving || !known || !now?.mayChange;
    message.textContent = saving ? 'Saving…' : [said, problem === said ? '' : problem].filter(Boolean).join(' ')
      || (!now ? 'Loading…' : now.mayChange ? 'These are for the whole website and everyone who uses it.' : 'Only an administrator of this website can change these.');
    again.hidden = saving || !problem;
    // A switch is made anew with each state; the one that had the keyboard has it again.
    const focused = document.activeElement instanceof HTMLElement && list.contains(document.activeElement) ? document.activeElement.closest('li')?.dataset.websiteSetting : undefined;
    list.replaceChildren(...(store?.rows() ?? []).map(({ id, name, about, value, reason }) => {
      const row = element(document, 'li', 'wex-admin-website-settings__row');
      row.dataset.websiteSetting = id;
      const copy = element(document, 'div', 'wex-admin-website-settings__copy');
      const words = element(document, 'p', 'wex-admin-website-settings__words wex-type-body-small-regular', about);
      words.id = `wex-admin-website-setting-${id}`;
      copy.append(element(document, 'span', 'wex-type-navigation-small-semibold', name), words);
      if (value === null) {
        copy.append(element(document, 'p', 'wex-type-body-small-regular', reason ? `Not available on this website. ${reason}` : 'Not available on this website.'));
        row.append(copy);
        return row;
      }
      const control = createPropertyControl(document, { control: 'switch', choices: [...ON_OFF], base: 'on' },
        { label: name, value: value ? 'on' : 'off', onChoose: () => { if (!locked) void save(id, !value); } });
      control.setAttribute('aria-describedby', words.id);
      if (locked) control.setAttribute('aria-disabled', 'true');
      row.append(copy, control);
      return row;
    }));
    if (focused) /** @type {HTMLElement | null} */ (list.querySelector(`[data-website-setting="${focused}"] [role="switch"]`))?.focus();
  }

  /** @param {import('./admin-station-website-settings-state.js').SettingId} id @param {boolean} value */
  async function save(id, value) {
    if (saving || !store) return;
    saving = true;
    said = '';
    paint();
    const problem = await store.save(id, value);
    saving = false;
    said = problem ?? 'Saved.';
    paint();
  }
  again.addEventListener('click', () => { said = ''; heading.focus(); void store.load(); });
  // Has the keyboard once Try again is gone.
  heading.tabIndex = -1;

  const stop = store.onChange(paint);
  const modal = openAdminModalEditor(shell, {
    owner: 'website-settings', label: 'Settings', icon: 'adjustments-horizontal', body, choices: element(document, 'div', 'wex-admin-shell__drawer-footer-actions'),
    // Nothing to list: the Header keeps its Close alone.
    action: element(document, 'span', ''),
    actions: { state: () => ({ dirty: false, publishable: false, saveable: false, canUndo: false }), undo: () => {}, menu: () => [], run: () => {} },
    onClose: () => {
      stop();
      // Unless the keyboard has gone elsewhere with the press that closed it.
      if (document.activeElement === document.body) opener.focus();
    },
  });
  if (!modal) { stop(); return; }
  paint();
  // Another Studio may have changed them since.
  void store.load();
}
