import { createTemplateLayers, fitLayerRows } from './admin-station-template-layers.js';
import { drawerActionChoices } from './admin-station-drawer-footer.js';
import { ADMIN_FIELD_HISTORY_EVENT, fieldChangeCount, undoAllFieldChanges, undoFieldChange } from './admin-station-field-history.js';
import { createFieldOptions } from './admin-station-field-options.js';
import { createFieldStatus } from './admin-station-field-status.js';
import { createSystemIcon } from './admin-station-system-icons.js';

/**
 * The template editor's own Editor (standalone, Owner-directed 6 December 2026): the service Drawer's Form Editor
 * toolkit rebuilt for the Templates modal, beside the locked service files and never through them. It draws the
 * same parts with the same classes: the Editor heading (edit icon, the field's name, its On / Off switch), the
 * Layers, General and Global tabs, the Layout and Advanced sections, the Editor footer (Cancel, the one-step back chevron,
 * the Publish / Save / Discard button) and the x that closes it. The toolkit's pure parts (field options, the
 * status switch, the change history and the footer's action choices) are used unchanged.
 * @typedef {{ host: HTMLElement, unit: HTMLElement, footer: HTMLElement, close: HTMLButtonElement,
 *   select: (field: Element | null) => void }} TemplateFormEditor
 */

/** The Editor's dragged height and width, as the Header results carry their measured size. */
const EDITOR_BLOCK_SIZE_PROPERTY = '--wex-admin-template-editor-block-size';
const EDITOR_INLINE_SIZE_PROPERTY = '--wex-admin-template-editor-inline-size';
/** The Editor's rows that must never overflow as it narrows. */
const EDITOR_ROWS = '.wex-admin-quick-actions__header, .wex-admin-form-tabs, .wex-admin-form-tabs > button, .wex-admin-template-layer, .wex-admin-editor-footer';
const EDITOR_ACTIONS = /** @type {const} */ ([['publish', 'Publish'], ['save', 'Save'], ['discard', 'Discard']]);
export const ADMIN_TEMPLATE_SAVE_EVENT = 'wex:admin-template-save';
export const ADMIN_TEMPLATE_PUBLISH_EVENT = 'wex:admin-template-publish';

/**
 * Builds the Editor in the connections shell `host`. `leave` closes the editor (Cancel and the x).
 * @param {Document} document @param {HTMLElement} host @param {() => void} leave
 * @returns {TemplateFormEditor}
 */
export function createTemplateFormEditor(document, host, leave) {
  const unit = document.createElement('section');
  unit.className = 'wex-admin-drawer-section';
  unit.dataset.adminDrawerUnit = 'quick-actions';
  unit.dataset.adminTemplateEditorUnit = '';
  unit.setAttribute('aria-label', 'Editor');
  const header = document.createElement('div');
  header.className = 'wex-admin-quick-actions__header';
  const heading = document.createElement('h2');
  heading.className = 'wex-admin-quick-actions__heading wex-type-navigation-small-semibold';
  header.append(heading);
  const panels = document.createElement('div');
  panels.className = 'wex-admin-form-tab-panels';
  const layers = document.createElement('div');
  layers.className = 'wex-admin-form-tab-panel wex-admin-template-layers';
  layers.dataset.formTab = 'layers';
  const general = generalPanel(document);
  general.hidden = true;
  const global = document.createElement('div');
  global.className = 'wex-admin-form-tab-panel';
  global.dataset.formTab = 'global';
  global.hidden = true;
  panels.append(layers, general, global);
  const tabs = editorTabs(document, panels);
  unit.append(header, tabs, panels);

  const footer = editorFooter(document, leave);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small wex-action-button-icon-only--circular wex-admin-connections-toggle';
  close.setAttribute('aria-label', 'Cancel editor');
  close.title = 'Cancel editor';
  close.append(createSystemIcon(document, 'x'));
  close.addEventListener('click', leave);
  // The collapse handle: the Modal handle's pill (Owner-directed, 10 December 2026), on the Editor's top in one
  // column and its start line in two. It closes the Editor down to the handle alone, and opens it again.
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'wex-button wex-button--small wex-button--subtle wex-admin-shell__drawer-mode-control wex-admin-editor-handle';
  /** @param {boolean} collapsed */
  const setCollapsed = (collapsed) => {
    host.toggleAttribute('data-editor-collapsed', collapsed);
    handle.setAttribute('aria-expanded', String(!collapsed));
    handle.setAttribute('aria-label', collapsed ? 'Open editor' : 'Collapse editor');
  };
  /** The dragged size (a runtime measure, never a design value), or none for the Editor's own size: its height in
   * one column (on the Editor), its width in two (on the frame, whose columns place it).
   * @param {number | null} size @param {boolean} [across] */
  const setSize = (size, across = false) => {
    const frame = host.closest('.wex-admin-modal__frame');
    host.toggleAttribute('data-editor-sized', size !== null);
    host.style.removeProperty(EDITOR_BLOCK_SIZE_PROPERTY);
    if (frame instanceof HTMLElement) frame.style.removeProperty(EDITOR_INLINE_SIZE_PROPERTY);
    if (size === null) return;
    if (across && frame instanceof HTMLElement) frame.style.setProperty(EDITOR_INLINE_SIZE_PROPERTY, `${size}px`);
    else host.style.setProperty(EDITOR_BLOCK_SIZE_PROPERTY, `${size}px`);
  };
  setCollapsed(false);
  // The handle also drags (Owner-directed, 10 December 2026): flat in one column it pulls the Editor up or down, upright
  // in two it pulls it left or right. The Editor stops anywhere between its collapsed bar and its own size, never
  // larger: one column its content's height, two columns its set width. A press without a move stays a click.
  let drag = /** @type {{ at: number, size: number, min: number, least: number, max: number, across: boolean, moved: boolean } | null} */ (null);
  let dragged = false;
  /** The Editor's size on the drag axis. @param {boolean} across */
  const measure = (across) => { const box = host.getBoundingClientRect(); return across ? box.width : box.height; };
  handle.addEventListener('pointerdown', (event) => {
    const box = handle.getBoundingClientRect();
    if (!(host.parentElement instanceof HTMLElement)) return;
    const across = box.height > box.width;
    const style = host.ownerDocument.defaultView?.getComputedStyle(host);
    const min = across
      ? parseFloat(style?.borderLeftWidth ?? '0') || 0
      : (parseFloat(style?.paddingTop ?? '0') || 0) + (parseFloat(style?.borderTopWidth ?? '0') || 0);
    // Never larger than its own size: measured open and unsized, then put back as it was.
    const collapsed = host.hasAttribute('data-editor-collapsed');
    const sized = host.hasAttribute('data-editor-sized');
    const size = measure(across);
    host.removeAttribute('data-editor-collapsed');
    host.removeAttribute('data-editor-sized');
    const own = measure(across);
    host.toggleAttribute('data-editor-collapsed', collapsed);
    host.toggleAttribute('data-editor-sized', sized);
    const max = across ? own : Math.min(own, host.parentElement.clientHeight);
    // Two columns, the Editor's least width is the narrowest at which none of its rows (heading, tabs, layers,
    // footer) overflows, so nothing overlaps or wraps: found by trying widths, then put back. Below it the Editor
    // collapses.
    let least = min;
    if (across) {
      const frame = host.closest('.wex-admin-modal__frame');
      const held = frame instanceof HTMLElement ? frame.style.getPropertyValue(EDITOR_INLINE_SIZE_PROPERTY) : '';
      host.removeAttribute('data-editor-collapsed');
      const rows = [...host.querySelectorAll(EDITOR_ROWS)].filter((row) => row instanceof HTMLElement && row.offsetParent !== null);
      const fits = (/** @type {number} */ width) => {
        setSize(width, true);
        fitLayerRows(host);
        return rows.every((row) => row.scrollWidth <= row.clientWidth + 1);
      };
      let low = min;
      let high = Math.ceil(own);
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (fits(middle)) high = middle; else low = middle;
      }
      least = high;
      setSize(held ? parseFloat(held) : null, true);
      host.toggleAttribute('data-editor-collapsed', collapsed);
    }
    drag = { at: across ? event.clientX : event.clientY, size, min, least, max, across, moved: false };
    handle.setPointerCapture(event.pointerId);
    handle.setAttribute('data-admin-drawer-mode-control-dragging', '');
  });
  handle.addEventListener('pointermove', (event) => {
    if (!drag) return;
    // Up (one column) or left (two columns) opens it.
    const delta = drag.at - (drag.across ? event.clientX : event.clientY);
    if (!drag.moved && Math.abs(delta) < 3) return;
    drag.moved = true;
    const wanted = drag.size + delta;
    // Two columns, narrower than its least width it is fully collapsed: nothing overlaps or wraps.
    if (drag.across && wanted < drag.least) { setSize(null); setCollapsed(true); return; }
    setCollapsed(false);
    setSize(Math.min(drag.max, Math.max(drag.across ? drag.least : drag.min, wanted)), drag.across);
  });
  const release = () => {
    if (!drag) return;
    handle.removeAttribute('data-admin-drawer-mode-control-dragging');
    dragged = drag.moved;
    const size = measure(drag.across);
    // Pulled all the way in, it is the collapsed bar.
    if (drag.moved && (host.hasAttribute('data-editor-collapsed') || size <= drag.min + 1)) { setSize(null); setCollapsed(true); }
    // Pulled back to its own size, it takes its own size again (and, one column, grows with the dropdown).
    else if (drag.moved && size >= drag.max - 1) setSize(null);
    drag = null;
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('click', () => {
    if (dragged) { dragged = false; return; }
    setSize(null);
    setCollapsed(!host.hasAttribute('data-editor-collapsed'));
  });
  host.append(unit, footer.element, close, handle);
  // The layer rows are fitted again whenever the Editor's width changes (a drag, the Modal, the window).
  const View = host.ownerDocument.defaultView;
  if (View && 'ResizeObserver' in View) new View.ResizeObserver(() => fitLayerRows(host)).observe(host);

  /** @type {Element | null} */
  let selected = null;
  /** The form the selected field belongs to: its change history drives the footer. */
  const form = () => selected?.closest('[data-admin-template-editor]') ?? null;

  /** A field switched off has its tabs and panels disabled; its switch stays live. */
  const syncOff = () => {
    const off = selected?.getAttribute('data-field-status') === 'off';
    unit.toggleAttribute('data-field-off', off);
    for (const part of unit.querySelectorAll('.wex-admin-form-tabs, .wex-admin-form-tab-panels')) {
      if (part instanceof HTMLElement) part.inert = off;
    }
  };

  /** The Editor names the selected field and holds its controls; with none it is empty. */
  const draw = () => {
    unit.toggleAttribute('data-editor-active', selected !== null);
    heading.replaceChildren();
    header.querySelector('.wex-admin-field-status')?.remove();
    const layout = unit.querySelector('[data-field-options-section="layout"]');
    layout?.replaceChildren();
    layers.replaceChildren();
    if (selected) {
      const icon = createSystemIcon(document, 'pencil-square');
      icon.setAttribute('aria-hidden', 'false');
      icon.setAttribute('role', 'img');
      icon.setAttribute('aria-label', 'Edit');
      const name = document.createElement('span');
      // The selected part's name only, without the service Editor's "(Field)" label (Owner-directed).
      name.textContent = selected.getAttribute('data-field-label') ?? '';
      heading.append(icon, name);
      heading.after(createFieldStatus(document, selected));
      layout?.append(createFieldOptions(document, selected));
      layers.append(createTemplateLayers(document, selected, (field) => {
        selected?.removeAttribute('data-form-builder-selected');
        selected = field;
        selected.setAttribute('data-form-builder-selected', '');
        draw();
      }));
    }
    syncOff();
    footer.refresh(form());
  };

  /* A press, a step back and Discard all report through the change history. */
  host.ownerDocument.addEventListener(ADMIN_FIELD_HISTORY_EVENT, (event) => {
    const editor = form();
    if (!editor || !(event.target instanceof Node) || (event.target !== editor && !editor.contains(event.target))) return;
    if (event instanceof CustomEvent && event.detail?.restored) draw();
    else { syncOff(); footer.refresh(editor); }
  });
  footer.onUndo(() => { const editor = form(); if (editor) undoFieldChange(editor); });
  footer.onDiscard(() => { const editor = form(); if (editor) undoAllFieldChanges(editor); });

  return {
    host, unit, footer: footer.element, close,
    select: (field) => {
      selected?.removeAttribute('data-form-builder-selected');
      selected = field;
      selected?.setAttribute('data-form-builder-selected', '');
      // Reopening the Header always lands on Layers with the main wrapper selected, the Editor open.
      setSize(null);
      setCollapsed(false);
      tabs.querySelector('button')?.click();
      draw();
    },
  };
}

/**
 * Layers opens first, followed by General and Global, using the existing Toggle Stretched mode.
 * @param {Document} document @param {HTMLElement} panels
 */
function editorTabs(document, panels) {
  const tabs = document.createElement('nav');
  tabs.className = 'wex-admin-notifications__filters wex-admin-notifications__filters--toggle wex-admin-notifications__filters--toggle-stretched wex-admin-form-tabs';
  tabs.setAttribute('aria-label', 'Editor tabs');
  for (const [index, label] of ['Layers', 'General', 'Global'].entries()) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'wex-admin-notifications__tab wex-admin-notifications__tab--small-horizontal';
    tab.dataset.formTabFor = label.toLowerCase();
    tab.setAttribute('aria-pressed', String(index === 0));
    tab.textContent = label;
    tab.addEventListener('click', () => {
      for (const other of tabs.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === tab));
      for (const panel of panels.querySelectorAll('[data-form-tab]')) {
        if (panel instanceof HTMLElement) panel.hidden = panel.dataset.formTab !== tab.dataset.formTabFor;
      }
    });
    tabs.append(tab);
  }
  return tabs;
}

/** The General tab: the Layout and Advanced accordion sections, Layout open. @param {Document} document */
function generalPanel(document) {
  const panel = document.createElement('div');
  panel.className = 'wex-admin-form-tab-panel';
  panel.dataset.formTab = 'general';
  for (const [index, title] of ['Layout', 'Advanced'].entries()) {
    const section = document.createElement('div');
    section.className = 'wex-admin-accordion';
    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'wex-admin-accordion__header wex-type-navigation-small-semibold';
    header.setAttribute('aria-expanded', String(index === 0));
    const body = document.createElement('div');
    body.className = 'wex-admin-accordion__panel';
    body.dataset.fieldOptionsSection = title.toLowerCase();
    body.hidden = index !== 0;
    const label = document.createElement('span');
    label.textContent = title;
    const drawHeader = () => header.replaceChildren(createSystemIcon(document, header.getAttribute('aria-expanded') === 'true' ? 'chevron-down' : 'chevron-right'), label);
    drawHeader();
    header.addEventListener('click', () => {
      const open = header.getAttribute('aria-expanded') !== 'true';
      header.setAttribute('aria-expanded', String(open));
      body.hidden = !open;
      drawHeader();
    });
    section.addEventListener('click', (event) => { if (event.target === section) header.click(); });
    section.append(header, body);
    panel.append(section);
  }
  return panel;
}

/**
 * The Editor footer: Cancel at the start; at the end the one-step back chevron and the split button whose menu
 * lists Publish, Save and Discard, offered as the service Editor offers them (`drawerActionChoices`, editing).
 * No template host stores anything yet: Save and Publish only announce themselves.
 * @param {Document} document @param {() => void} leave
 */
function editorFooter(document, leave) {
  const element = document.createElement('div');
  element.className = 'wex-admin-editor-footer';
  element.dataset.adminTemplateEditorFooter = '';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'wex-button wex-button--small wex-button--neutral';
  cancel.textContent = 'Cancel';
  cancel.addEventListener('click', leave);
  const undo = document.createElement('button');
  undo.type = 'button';
  undo.className = 'wex-button wex-button--small wex-button--neutral wex-action-button-icon-only--small';
  undo.setAttribute('aria-label', 'Undo last change');
  undo.title = 'Undo last change';
  undo.disabled = true;
  undo.append(createSystemIcon(document, 'chevron-left'));
  const root = document.createElement('div');
  root.className = 'wex-admin-shell__drawer-action-menu';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'wex-button wex-button--small wex-button--primary wex-action-button-label-only--small-menu';
  toggle.setAttribute('aria-haspopup', 'menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'admin-template-editor-action-choices');
  const label = document.createElement('span');
  toggle.append(label, createSystemIcon(document, 'chevron-down'));
  const menu = document.createElement('div');
  menu.id = 'admin-template-editor-action-choices';
  menu.className = 'wex-dropdown-menu--default wex-admin-shell__drawer-action-choices';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Editor actions');
  menu.hidden = true;
  for (const [action, text] of EDITOR_ACTIONS) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'wex-dropdown-menu__item--default';
    item.setAttribute('role', 'menuitem');
    item.dataset.adminEditorAction = action;
    item.textContent = text;
    item.hidden = true;
    menu.append(item);
  }
  root.append(toggle, menu);
  const actions = document.createElement('div');
  actions.className = 'wex-admin-editor-footer__actions';
  actions.append(undo, root);
  element.append(cancel, actions);

  const closeMenu = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => {
    if (toggle.disabled) return;
    if (menu.hidden) { menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); } else closeMenu();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeMenu();
    toggle.focus();
  });
  document.addEventListener('click', (event) => { if (!(event.target instanceof Node) || !root.contains(event.target)) closeMenu(); });

  /** @type {() => void} */ let undoStep = () => {};
  /** @type {() => void} */ let discard = () => {};
  undo.addEventListener('click', () => undoStep());
  for (const item of menu.querySelectorAll('button')) {
    item.addEventListener('click', () => {
      if (item.disabled || item.hidden) return;
      closeMenu();
      const action = item.dataset.adminEditorAction;
      if (action === 'discard') discard();
      else element.dispatchEvent(new CustomEvent(action === 'publish' ? ADMIN_TEMPLATE_PUBLISH_EVENT : ADMIN_TEMPLATE_SAVE_EVENT, { bubbles: true }));
      toggle.focus();
    });
  }

  /** Untouched: only a disabled Publish; once edited, Publish leads with Save and Discard listed. @param {Element | null} form */
  const refresh = (form) => {
    const steps = form ? fieldChangeCount(form) : 0;
    const choices = drawerActionChoices({ dirty: steps > 0, publishable: steps > 0, viewEdit: true, editing: true });
    const enabled = choices.filter((choice) => !choice.disabled);
    const main = enabled[0] ?? choices[0];
    for (const item of menu.querySelectorAll('button')) {
      const choice = choices.find((candidate) => candidate.action === item.dataset.adminEditorAction);
      item.hidden = !choice;
      item.disabled = choice?.disabled === true;
      item.toggleAttribute('data-admin-drawer-action-main', main?.action === item.dataset.adminEditorAction);
    }
    label.textContent = main?.label ?? '';
    toggle.disabled = enabled.length === 0;
    undo.disabled = steps === 0;
    if (steps === 0) closeMenu();
  };

  return {
    element, refresh,
    /** @param {() => void} run */ onUndo: (run) => { undoStep = run; },
    /** @param {() => void} run */ onDiscard: (run) => { discard = run; },
  };
}
