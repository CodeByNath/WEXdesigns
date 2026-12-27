/**
 * The Foundation's type, padding and gap settings (ADR 0050; Owner-directed, 27 December 2026): a row's edit button opens them in the
 * Admin Modal Editor, as a colour's does, with the template Editor's own section, rows and controls. What may be set is what the
 * registration names for the target, nothing typed. Each target is one record of the business Foundation profile; no token is written.
 */
import { foundationProfileStoreFor, settingsKey } from './admin-station-foundation-profile.js';
import { foundationProperties, foundationTargets, settingOnDevice } from './admin-station-foundation-values.js';
import { openAdminModalEditor } from './admin-station-modal-editor.js';
import { createPropertyControl } from './admin-station-property-controls.js';
import { createSection, namedRow, sectionDevices } from './admin-station-property-sections.js';
import { TEMPLATE_DEVICES } from './admin-station-template-devices.js';

/**
 * @typedef {import('./admin-station-foundation-profile.js').FoundationProfileStore} FoundationProfileStore
 * @typedef {import('./admin-station-foundation-profile.js').TargetSettings} TargetSettings
 * @typedef {import('./admin-station-foundation-values.js').FoundationTarget} FoundationTarget
 * @typedef {import('./admin-station-template-responsive.js').TemplateDevice} TemplateDevice
 */

/** The Layout rows by the property they set; a type's row has its target's name. @type {Readonly<Record<string, string>>} */
const LAYOUT_ROWS = Object.freeze({ Paddings: 'padding', Gaps: 'column-gap' });

/** What a row of the Foundation page sets; none for one that is not connected. @param {string} name */
export const targetsOfRow = (name) => foundationTargets.filter((target) => {
  const property = LAYOUT_ROWS[name];
  return property ? target.properties.includes(property) : target.fixed !== undefined && target.name === name;
});

/** `held` with one choice changed, null for the WEX value; null when nothing is left. No level is left empty.
 * @param {TargetSettings | null} held @param {TemplateDevice} device @param {string} property @param {string | null} code
 * @returns {TargetSettings | null} */
export function withSetting(held, device, property, code) {
  const { [property]: _before, ...others } = held?.[device] ?? {};
  const chosen = code === null ? others : { ...others, [property]: code };
  const { [device]: _scope, ...scopes } = held ?? {};
  const next = Object.keys(chosen).length ? { ...scopes, [device]: chosen } : scopes;
  return Object.keys(next).length ? next : null;
}

/** @param {Document} document @param {{ store: FoundationProfileStore, targets: FoundationTarget[], onChange: () => void }} options */
export function createSettingsEditor(document, { store, targets, onChange }) {
  const element = document.createElement('div');
  element.className = 'wex-admin-foundation-settings';
  const keys = targets.map(({ id }) => settingsKey(id));
  /** @type {TemplateDevice} */
  let device = 'desktop';
  const family = foundationProperties(/** @type {FoundationTarget} */ (targets[0]))[0]?.family ?? '';
  const title = family.charAt(0).toUpperCase() + family.slice(1);

  /** @param {FoundationTarget} target @param {import('./admin-station-element-registration.js').Property} property */
  const createRow = (target, property) => {
    // Rows of several targets are told apart by the target.
    const { row } = namedRow(document, property, targets.length > 1 ? target.name : property.name);
    row.dataset.foundationSetting = `${target.id}-${property.id}`;
    const { value, from } = settingOnDevice(store.settings(target.id), property.id, device);
    const follows = from === device ? '' : `, as on ${TEMPLATE_DEVICES.find(([key]) => key === from)?.[2]}`;
    row.toggleAttribute('data-template-follows', follows !== '');
    row.append(createPropertyControl(document, property, { label: `${target.name} ${property.name.toLowerCase()}`, value, follows, onChoose: (code) => {
      const key = settingsKey(target.id);
      const before = store.settings(target.id);
      store.preview(key, withSetting(before, device, property.id, code));
      store.commit(key, before);
      update();
      // The rows are drawn again, so the focus goes on to the same place.
      const place = property.control === 'buttons' ? `[data-choice="${code ?? 'default'}"]` : 'button';
      /** @type {HTMLElement | null} */ (element.querySelector(`[data-foundation-setting="${target.id}-${property.id}"] ${place}`))?.focus();
    } }));
    return row;
  };

  const draw = () => {
    const devices = sectionDevices(document, title, { current: () => device, choose: (next) => {
      device = next;
      draw();
      /** @type {HTMLElement | null} */ (element.querySelector('[data-template-section-devices] [aria-pressed="true"]'))?.focus();
    } });
    element.replaceChildren(createSection(document, title, targets.flatMap((target) => foundationProperties(target).map((property) => createRow(target, property))), devices, `foundation ${title}`));
  };
  const update = () => { draw(); onChange(); };
  draw();
  const focus = () => { /** @type {HTMLElement | null} */ (element.querySelector('[data-foundation-setting] button'))?.focus(); };

  return {
    element,
    focus,
    /** Shows the settings again when the profile has loaded; the rows are then new, so the focus goes back to them. */
    show: () => void store.load().then(() => {
      const inside = element.contains(document.activeElement);
      update();
      if (inside) focus();
    }),
    actions: {
      state: () => ({
        canUndo: keys.some(store.canUndo),
        dirty: keys.some(store.isDirty),
        saveable: true,
        publishable: keys.some(store.isPublishable),
      }),
      /** The last change among the targets; a Reset of several goes back as one. */
      undo: () => {
        const last = Math.max(...keys.map(store.lastStep));
        for (const key of keys) if (last && store.lastStep(key) === last) store.undo(key);
        update();
      },
      menu: () => [{ action: /** @type {const} */ ('reset'), disabled: !targets.some(({ id }) => store.settings(id)) }],
      /** @param {'publish' | 'save' | 'discard' | 'reset' | 'remove'} action */
      async run(action) {
        if (action === 'reset') store.reset(...keys);
        else if (action === 'discard') keys.forEach(store.discard);
        else if (action === 'save' || action === 'publish') await store[action](...keys);
        update();
      },
    },
  };
}

/** Lets a row's edit button open its settings; one the registration has none for stays as it is.
 * @param {HTMLElement} shell @param {string} name @param {HTMLButtonElement} edit */
export function connectFoundationSettings(shell, name, edit) {
  const targets = targetsOfRow(name);
  if (!targets.length) return;
  edit.setAttribute('aria-haspopup', 'dialog');
  edit.setAttribute('aria-expanded', 'false');
  edit.addEventListener('click', () => {
    /** @type {ReturnType<typeof openAdminModalEditor>} */
    let modal = null;
    const editor = createSettingsEditor(shell.ownerDocument, { store: foundationProfileStoreFor(shell), targets, onChange: () => modal?.refresh() });
    modal = openAdminModalEditor(shell, { owner: `foundation-settings-${name}`, label: name, icon: 'pencil-square', body: editor.element, actions: editor.actions, trigger: edit });
    if (!modal) return;
    editor.show();
    editor.focus();
  });
}
