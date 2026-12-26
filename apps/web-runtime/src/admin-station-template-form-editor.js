import { propertiesByDevice } from './admin-station-element-registration.js';
import { createTemplateLayers, fitLayerRows } from './admin-station-template-layers.js';
import { ADMIN_FIELD_HISTORY_EVENT } from './admin-station-field-history.js';
import { createSystemIcon } from './admin-station-system-icons.js';
import { ADMIN_TEMPLATE_PERSIST_FAILED_EVENT, ADMIN_TEMPLATE_PUBLISH_EVENT, ADMIN_TEMPLATE_SAVE_EVENT, createTemplateBar } from './admin-station-template-bar.js';
import { templateStoreFor } from './admin-station-template-configuration.js';
import { createTemplateCanvas } from './admin-station-template-canvas.js';
import { createTemplateLayerPicker } from './admin-station-template-layer-picker.js';
import { createTemplateProperties } from './admin-station-template-properties.js';
import { showTemplateMedia } from './admin-station-template-media.js';
import { showTemplateText } from './admin-station-template-text.js';
import { attributeDevice, showTemplateDevice } from './admin-station-template-responsive.js';
import { createTemplateDevices } from './admin-station-template-devices.js';
import { endTyping, latestPropertyChange, noteLayoutChange, undoTemplateChange } from './admin-station-template-history.js';

/**
 * The template editor's own Editor (standalone, Owner-directed 6 December 2026): the service Drawer's Form Editor
 * toolkit rebuilt for the Templates modal, beside the locked service files and never through them. It draws the
 * same parts with the same classes: the Editor heading (edit icon, the field's name), the Layers, Editor and Global
 * tabs. The Editor tab has tabs of its own: Settings and Advanced. The device switcher, Cancel, the one-step back chevron and the Publish /
 * Save / Discard button are in the top bar (Owner-directed, 24 December 2026). The toolkit's pure parts (the
 * change history and the footer's action choices) are used unchanged.
 * @typedef {{ host: HTMLElement, unit: HTMLElement, bar: HTMLElement,
 *   select: (field: Element | null) => void }} TemplateFormEditor
 */

/** The Editor's dragged width, as the Header results carry their measured size. */
const EDITOR_INLINE_SIZE_PROPERTY = '--wex-admin-template-editor-inline-size';
/** The chosen device's width, which the build shell never passes; unset on Desktop. */
const DEVICE_INLINE_SIZE_PROPERTY = '--wex-admin-template-device-inline-size';
/** The Sidebar's compact view: here the Editor comes and goes over the body shell, as the Sidebar does. */
const COMPACT_QUERY = '(max-width: 767px)';
/** Layers opens first. The Editor tab's key stays `general`. */
const EDITOR_TABS = /** @type {const} */ ([['layers', 'Layers'], ['general', 'Editor'], ['global', 'Global']]);
/** What an element's settings are split into. Style is hidden until it holds something (Owner-directed, 26 December 2026). */
const EDITING_TABS = /** @type {const} */ ([['settings', 'Settings'], ['advanced', 'Advanced']]);
/** The properties the shown device decides. */
const DEVICE_PROPERTIES = { follow: propertiesByDevice('follow'), separate: propertiesByDevice('separate') };
/** The Editor's rows that must never overflow as it narrows. */
const EDITOR_ROWS = '.wex-admin-quick-actions__header, .wex-admin-form-tabs, .wex-admin-form-tabs > button, .wex-admin-template-layer, .wex-admin-template-section__head, .wex-admin-template-property, .wex-admin-template-property > *';

/**
 * Builds the Editor in the connections shell `host`, and what works on the canvas in the body shell `main`. `leave` closes
 * the editor (Cancel); `colours` are the business's own.
 * @param {Document} document @param {HTMLElement} host @param {HTMLElement} main @param {() => void} leave
 * @param {import('./admin-station-template-colours.js').TemplateColours} colours
 * @returns {TemplateFormEditor}
 */
export function createTemplateFormEditor(document, host, main, leave, colours) {
  const unit = document.createElement('section');
  unit.className = 'wex-admin-drawer-section';
  unit.dataset.adminDrawerUnit = 'quick-actions';
  unit.dataset.adminTemplateEditorUnit = '';
  unit.setAttribute('aria-label', 'Editor');
  const header = document.createElement('div');
  header.className = 'wex-admin-quick-actions__header';
  const heading = document.createElement('h2');
  heading.className = 'wex-admin-quick-actions__heading wex-type-navigation-small-semibold';
  const devices = createTemplateDevices(document, (width) => {
    const frame = host.closest('.wex-admin-modal__frame');
    if (!(frame instanceof HTMLElement)) return;
    if (width) frame.style.setProperty(DEVICE_INLINE_SIZE_PROPERTY, width);
    else frame.style.removeProperty(DEVICE_INLINE_SIZE_PROPERTY);
  });
  header.append(heading);
  const panels = document.createElement('div');
  panels.className = 'wex-admin-form-tab-panels';
  const layers = document.createElement('div');
  layers.className = 'wex-admin-form-tab-panel wex-admin-template-layers';
  layers.dataset.formTab = 'layers';
  // An element's settings, in tabs of their own (Owner-directed); so far only a div's are filled.
  const general = document.createElement('div');
  general.className = 'wex-admin-form-tab-panel';
  general.dataset.formTab = 'general';
  for (const [key] of EDITING_TABS) {
    const panel = document.createElement('div');
    panel.className = 'wex-admin-form-tab-panel';
    panel.dataset.formTab = key;
    general.append(panel);
  }
  general.hidden = true;
  const global = document.createElement('div');
  global.className = 'wex-admin-form-tab-panel';
  global.dataset.formTab = 'global';
  global.hidden = true;
  panels.append(layers, general, global);
  const editingTabs = editorTabs(document, 'Element settings', EDITING_TABS, (key) => showPanel(general, key));
  editingTabs.tabIndex = -1;
  // While an element is edited its own tabs take the place of Layers, Editor and Global (Owner-directed); it opens on the first.
  const tabs = editorTabs(document, 'Editor tabs', EDITOR_TABS, (key) => {
    showPanel(panels, key);
    tabs.hidden = key === 'general';
    editingTabs.hidden = !tabs.hidden;
    picker.element.hidden = !tabs.hidden;
    if (tabs.hidden) editingTabs.querySelector('button')?.click();
    nameHeading();
  });
  editingTabs.hidden = true;
  // Between the heading and those tabs, any layer of the tree can be chosen to edit (Owner-directed).
  const picker = createTemplateLayerPicker(document, (field) => { choose(field); showTab('general'); });
  picker.element.hidden = true;
  unit.append(header, picker.element, tabs, editingTabs, panels);

  const bar = createTemplateBar(document, devices.element, leave);
  // The collapse handle: the Modal handle's pill, upright on the Editor's start line (Owner-directed, 10 December 2026).
  // It closes the Editor down to the handle alone, and opens it again.
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'wex-button wex-button--small wex-button--subtle wex-admin-shell__drawer-mode-control wex-admin-editor-handle';
  /** @param {boolean} collapsed */
  const setCollapsed = (collapsed) => {
    host.toggleAttribute('data-editor-collapsed', collapsed);
    handle.setAttribute('aria-expanded', String(!collapsed));
    handle.setAttribute('aria-label', collapsed ? 'Open editor' : 'Collapse editor');
  };
  /** The dragged width (a runtime measure, never a design value; on the frame, whose columns place the Editor), or none
   * for the Editor's own width. @param {number | null} size */
  const setSize = (size) => {
    const frame = host.closest('.wex-admin-modal__frame');
    host.toggleAttribute('data-editor-sized', size !== null);
    if (!(frame instanceof HTMLElement)) return;
    if (size === null) frame.style.removeProperty(EDITOR_INLINE_SIZE_PROPERTY);
    else frame.style.setProperty(EDITOR_INLINE_SIZE_PROPERTY, `${size}px`);
  };
  setCollapsed(false);
  // The handle also drags the Editor left or right (Owner-directed, 10 December 2026), anywhere between collapsed and its
  // own width, never wider. A press without a move stays a click.
  let drag = /** @type {{ at: number, size: number, least: number, max: number, moved: boolean } | null} */ (null);
  let dragged = false;
  const isCompact = () => document.defaultView?.matchMedia(COMPACT_QUERY).matches === true;
  const measure = () => host.getBoundingClientRect().width;
  handle.addEventListener('pointerdown', (event) => {
    const frame = host.closest('.wex-admin-modal__frame');
    if (!(frame instanceof HTMLElement)) return;
    // Never wider than its own width: measured open and unsized, then put back as it was.
    const collapsed = host.hasAttribute('data-editor-collapsed');
    // Opened with the handle, dragged or clicked, it opens on Layers (Owner-directed); before the rows are measured.
    if (collapsed) showTab('layers');
    const held = host.hasAttribute('data-editor-sized') ? parseFloat(frame.style.getPropertyValue(EDITOR_INLINE_SIZE_PROPERTY)) : null;
    const size = measure();
    host.removeAttribute('data-editor-collapsed');
    setSize(null);
    const max = measure();
    // The least width is the narrowest at which none of its rows (heading, tabs, layers) overflows, so nothing overlaps
    // or wraps: found by trying widths, then put back. Below it the Editor collapses.
    const rows = [...host.querySelectorAll(EDITOR_ROWS)].filter((row) => row instanceof HTMLElement && row.offsetParent !== null);
    const fits = (/** @type {number} */ width) => {
      setSize(width);
      fitLayerRows(host);
      return rows.every((row) => row.scrollWidth <= row.clientWidth + 1);
    };
    let low = 0;
    let least = Math.ceil(max);
    while (least - low > 1) {
      const middle = Math.floor((low + least) / 2);
      if (fits(middle)) least = middle; else low = middle;
    }
    setSize(held);
    host.toggleAttribute('data-editor-collapsed', collapsed);
    drag = { at: event.clientX, size, least, max, moved: false };
    handle.setPointerCapture(event.pointerId);
    handle.setAttribute('data-admin-drawer-mode-control-dragging', '');
  });
  handle.addEventListener('pointermove', (event) => {
    if (!drag) return;
    // Left opens it.
    const delta = drag.at - event.clientX;
    if (!drag.moved && Math.abs(delta) < 3) return;
    drag.moved = true;
    const wanted = drag.size + delta;
    // Mobile, it is only open or closed: past half its own width it is open.
    if (isCompact()) { setSize(null); setCollapsed(wanted < drag.max / 2); return; }
    // Narrower than its least width it is fully collapsed: nothing overlaps or wraps.
    if (wanted < drag.least) { setSize(null); setCollapsed(true); return; }
    setCollapsed(false);
    setSize(Math.min(drag.max, wanted));
  });
  const release = () => {
    if (!drag) return;
    handle.removeAttribute('data-admin-drawer-mode-control-dragging');
    dragged = drag.moved;
    // Pulled back to its own width, it takes its own width again.
    if (drag.moved && !host.hasAttribute('data-editor-collapsed') && measure() >= drag.max - 1) setSize(null);
    drag = null;
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('click', () => {
    if (dragged) { dragged = false; return; }
    setSize(null);
    const collapsed = host.hasAttribute('data-editor-collapsed');
    if (collapsed) showTab('layers');
    setCollapsed(!collapsed);
  });
  host.append(unit, handle);
  // Mobile, the Editor lies over the body shell: a press on the body shell or Escape closes it, as the Sidebar.
  const isOver = () => unit.hasAttribute('data-editor-active') && !bar.element.hasAttribute('data-template-previewing')
    && !host.hasAttribute('data-editor-collapsed') && isCompact();
  let closedByPress = false;
  document.addEventListener('pointerdown', (event) => {
    closedByPress = event.target instanceof Element && event.target.closest('.wex-admin-template-main') !== null && isOver();
    if (closedByPress) setCollapsed(true);
  });
  /** The Modal keeps Escape from the page, so the Editor listens on itself too. @param {KeyboardEvent} event */
  const onEscape = (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !isOver()) return;
    setCollapsed(true);
    handle.focus();
  };
  host.addEventListener('keydown', onEscape);
  document.addEventListener('keydown', onEscape);
  // The layer rows are fitted again whenever the Editor's width changes (a drag, the Modal, the window).
  const View = host.ownerDocument.defaultView;
  if (View && 'ResizeObserver' in View) new View.ResizeObserver(() => fitLayerRows(host)).observe(host);

  /** @type {Element | null} */
  let selected = null;
  /** The form the selected field belongs to: its change history drives the bar's actions. */
  const form = () => selected?.closest('[data-admin-template-editor]') ?? null;

  const refreshBar = () => bar.refresh(templateStoreFor(form())?.state() ?? null);

  /** The heading: the edit icon and the selected element's name. While it is edited, the full width: a back chevron at the
   * start that leaves editing for Layers, and Editing and the name at the end (Owner-directed). Edited, the Main wrapper
   * goes by its name in Layers. */
  const nameHeading = () => {
    const editing = Boolean(tabs.hidden);
    heading.replaceChildren();
    heading.classList.toggle('wex-admin-template-editing-heading', editing);
    if (!selected) return;
    const name = document.createElement('span');
    // The selected part's name only, without the service Editor's "(Field)" label (Owner-directed).
    const label = selected.getAttribute('data-field-label') ?? '';
    name.textContent = editing ? `Editing ${selected.parentElement === form() ? 'Main wrapper' : label}` : label;
    if (editing) {
      const back = document.createElement('button');
      back.type = 'button';
      // The same button as the plus and the pencil in Layers, with its states (Owner-directed).
      back.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular';
      back.setAttribute('aria-label', 'Back to Layers');
      back.append(createSystemIcon(document, 'chevron-left'));
      back.addEventListener('click', (event) => {
        showTab('layers');
        // From the keyboard, the focus goes on to the selected layer's pencil, which opened it.
        const edit = event.detail === 0 ? layers.querySelector('.wex-admin-template-layer__edit') : null;
        if (edit instanceof HTMLElement) edit.focus();
      });
      heading.append(back, name);
      return;
    }
    const icon = createSystemIcon(document, 'pencil-square');
    icon.setAttribute('aria-hidden', 'false');
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', 'Edit');
    heading.append(icon, name);
  };
  /** Fills the Settings and Advanced tabs with what the selected element is registered to have (ADR 0046). */
  const drawSettings = () => {
    for (const [tab] of EDITING_TABS) {
      const sections = selected ? createTemplateProperties(document, selected, devices, tab, colours.choices()) : [];
      general.querySelector(`[data-form-tab="${tab}"]`)?.replaceChildren(...sections);
    }
  };
  /** Shows every element as it is on the chosen device. */
  const showDevice = () => {
    const editor = form();
    if (!editor) return;
    showTemplateDevice(editor, DEVICE_PROPERTIES, devices.current());
    showTemplateText(editor, devices.current());
    showTemplateMedia(editor);
    colours.show(editor);
  };
  devices.onChange(() => {
    showDevice();
    // The Settings are drawn for the new device; an icon pressed in a section's title keeps the focus.
    const title = document.activeElement?.closest('[data-template-section-devices]')?.getAttribute('data-template-section-devices');
    drawSettings();
    if (title) /** @type {HTMLElement | null} */ (general.querySelector(`[data-template-section-devices="${title}"] [aria-pressed="true"]`))?.focus();
    canvas.refresh();
  });
  // They may arrive after a template is opened.
  void colours.load().then(() => { showDevice(); drawSettings(); });
  /** The Editor names the selected field and draws its Layers; with none it is empty. */
  const draw = () => {
    unit.toggleAttribute('data-editor-active', selected !== null);
    bar.show(selected?.closest('[data-admin-template-editor]')?.getAttribute('data-admin-template-name') ?? null);
    nameHeading();
    layers.replaceChildren();
    drawSettings();
    if (selected) {
      layers.append(createTemplateLayers(document, selected, choose, () => {
        showTab('general');
        editingTabs.focus();
      }));
      picker.show(form()?.querySelector(':scope > .wex-admin-template-canvas') ?? selected, selected);
    }
    refreshBar();
    canvas.refresh();
  };
  /** @param {'layers' | 'general'} name */
  const showTab = (name) => tabs.querySelector(`[data-form-tab-for="${name}"]`)?.dispatchEvent(new Event('click'));
  /** Selects an element, from its layer or on the canvas. @param {Element} field */
  const choose = (field) => {
    selected?.removeAttribute('data-form-builder-selected');
    selected = field;
    selected.setAttribute('data-form-builder-selected', '');
    draw();
  };
  const canvas = createTemplateCanvas(document, main, {
    selected: () => selected,
    // Working on the canvas (adding, moving, removing) shows Layers; only a click on an element itself jumps to its
    // settings, the Editor tab (Owner-directed).
    choose: (field, settings) => {
      choose(field);
      showTab(settings ? 'general' : 'layers');
      // A collapsed Editor opens to show them (Owner-directed), unless this same press has just closed it.
      if (settings && !closedByPress) setCollapsed(false);
    },
  });

  /* Every change reports through the change history; going back redraws once it is done, below. */
  host.ownerDocument.addEventListener(ADMIN_FIELD_HISTORY_EVENT, (event) => {
    const editor = form();
    if (!editor || !(event.target instanceof Node) || (event.target !== editor && !editor.contains(event.target))) return;
    if (event instanceof CustomEvent && event.detail?.restored) return;
    if (event.target instanceof Element) noteLayoutChange(editor, event.target);
    showDevice();
    refreshBar();
    canvas.refresh();
  });
  /** Goes back, then shows it. The selected element stays so by its identity; when it is gone, the Main wrapper is selected.
   * @param {(editor: Element) => void} back */
  const goBack = (back) => {
    const editor = form();
    if (!editor) return;
    back(editor);
    if (!editor.contains(selected)) {
      const id = selected?.getAttribute('data-field-name') ?? '';
      selected?.removeAttribute('data-form-builder-selected');
      selected = editor.querySelector(`[data-field-name="${id}"]`) ?? editor.querySelector(':scope > [data-field-name]:not([hidden])');
      selected?.setAttribute('data-form-builder-selected', '');
    }
    // Only now: what is shown is the selected element's template.
    showDevice();
    draw();
  };
  bar.onUndo(() => goBack((editor) => {
    // A setting is put back in view, on the device it was chosen for.
    const device = attributeDevice(latestPropertyChange(editor) ?? '');
    undoTemplateChange(editor);
    if (device && device !== devices.current()) devices.choose(device);
  }));
  bar.onDiscard(() => goBack((editor) => templateStoreFor(editor)?.discard()));
  bar.onPersist(async (action) => {
    const store = templateStoreFor(form());
    if (!store) return;
    // What is typed after a save is a step of its own, so Undo comes back to what was saved.
    if (selected) endTyping(selected);
    const writing = store.persist(action);
    refreshBar();
    const result = await writing;
    refreshBar();
    const [name, detail] = result.ok
      ? [action === 'save' ? ADMIN_TEMPLATE_SAVE_EVENT : ADMIN_TEMPLATE_PUBLISH_EVENT, { template: result.template, receipt: result.receipt }]
      : [ADMIN_TEMPLATE_PERSIST_FAILED_EVENT, { action, error: result.error }];
    bar.element.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
  });

  return {
    host, unit, bar: bar.element,
    select: (field) => {
      selected?.removeAttribute('data-form-builder-selected');
      selected = field;
      selected?.setAttribute('data-form-builder-selected', '');
      // Reopening the Header always lands on Layers with the main wrapper selected, on Desktop, the Editor open.
      setSize(null);
      setCollapsed(false);
      devices.reset();
      bar.setPreview(false);
      tabs.querySelector('button')?.click();
      draw();
    },
  };
}

/**
 * A row of tabs in the existing Toggle Stretched mode; the first opens. `onShow` gets the chosen tab's key.
 * @param {Document} document @param {string} name @param {ReadonlyArray<readonly [string, string]>} entries
 * @param {(key: string) => void} onShow
 */
function editorTabs(document, name, entries, onShow) {
  const tabs = document.createElement('nav');
  tabs.className = 'wex-admin-notifications__filters wex-admin-notifications__filters--toggle wex-admin-notifications__filters--toggle-stretched wex-admin-form-tabs';
  tabs.setAttribute('aria-label', name);
  for (const [index, [key, label]] of entries.entries()) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'wex-admin-notifications__tab wex-admin-notifications__tab--small-horizontal';
    tab.dataset.formTabFor = key;
    tab.setAttribute('aria-pressed', String(index === 0));
    tab.textContent = label;
    tab.addEventListener('click', () => {
      for (const other of tabs.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === tab));
      onShow(key);
    });
    tabs.append(tab);
  }
  return tabs;
}

/** Shows the panel of `key` and hides the ones beside it. @param {HTMLElement} panels @param {string} key */
function showPanel(panels, key) {
  for (const panel of panels.children) if (panel instanceof HTMLElement) panel.hidden = panel.dataset.formTab !== key;
}
