import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [templates, navigation, rows, rowsCss, productsCss, entryCss] = await Promise.all([
  'admin-station-templates.js', 'admin-station-navigation.js', 'admin-station-module-rows.js',
  'admin-station-module-rows.css', 'admin-station-products.css', 'admin-station.css',
].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));

test('Site lists Foundation, Templates and Pages, and selecting Templates opens its modal', () => {
  assert.match(navigation, /Object\.freeze\(\{ id: FOUNDATION_OWNER, label: 'Foundation', active: true \}\),\s*Object\.freeze\(\{ id: TEMPLATES_OWNER, label: 'Templates' \}\),\s*Object\.freeze\(\{ id: 'pages', label: 'Pages' \}\)/);
  assert.match(navigation, /if \(selected\.dataset\.sidebarTab === TEMPLATES_OWNER\) \{\s*openTemplatesWorkspace\(shell, selected\);/);
  // Foundation stays the landing page.
  assert.match(navigation, /The landing page is Foundation for now[\s\S]*mountFoundationBody\(shell\);\s*\}/);
});

test('Templates has three modules in the Owner\'s order: Template Parts, Page Templates and Section Templates', () => {
  assert.match(templates, /export const TEMPLATES_OWNER = 'templates';/);
  const groups = [...templates.matchAll(/\['([A-Za-z ]+)', \[([^\]]+)\]\]/g)]
    .map(([, title, names]) => [title, [...names.matchAll(/'([^']+)'/g)].map((name) => name[1])]);
  assert.deepEqual(groups, [
    ['Template Parts', ['Header', 'Footer', 'Sidebar', 'Navigation']],
    ['Page Templates', ['Single Page', 'Search Results', 'Archive', '404 Page', 'Dynamic Detail']],
    ['Section Templates', ['Hero', 'Content', 'Services Grid', 'Call to Action', 'Testimonials']],
  ]);
});

test('Templates clears the page body and opens the modal from its navigation trigger', () => {
  assert.match(templates, /main\.replaceChildren\(\);\s*openTemplateEditor\(shell, templateGroups, trigger\);/);
  assert.doesNotMatch(templates, /createOverviewFrame|createRowList|createElement|setTimeout/);
  assert.match(rows, /createSystemIcon\(document, 'pencil-square'\)/);
  assert.doesNotMatch(rows, /addEventListener|innerHTML|\.style\b/);
});

test('the page and rows take their layout from shared rules with existing tokens only', () => {
  assert.match(productsCss, /\.wex-admin-foundation,\s*\.wex-admin-templates \{/);
  assert.match(productsCss, /\.wex-admin-foundation__colours,\s*\.wex-admin-modules \{\s*padding-inline: var\(--wex-space-8\);/);
  assert.match(rowsCss, /\.wex-admin-module-rows \{\s*display: grid;\s*gap: var\(--wex-space-8\);/);
  assert.doesNotMatch(rowsCss, /#[0-9a-f]{3,8}\b|rgb\(/i);
  assert.match(entryCss, /@import "\.\/admin-station-module-rows\.css";/);
});

test('Templates navigation opens the template editor in the Modal Editor on the service Drawer\'s frame', async () => {
  const [editor, modal, drawerFull, cards, elements, shelf] = await Promise.all([
    'admin-station-template-editor.js', 'admin-station-modal-editor.js', 'admin-station-drawer-full.css', 'admin-station-template-editor.css',
    'admin-station-template-elements.js', 'admin-station-template-shelf.js',
  ].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')));
  assert.match(templates, /openTemplateEditor\(shell, templateGroups, trigger\);/);
  assert.match(editor, /openAdminModalEditor\(shell, \{\s*owner: TEMPLATE_EDITOR_OWNER, label: 'Templates', icon: 'layers', body, trigger, layout: 'sections', mode: 'full', footer: false, dismiss: false,\s*action: addNew\.button,/);
  assert.match(editor, /state: \(\) => \(\{ dirty: false, publishable: false, saveable: false, canUndo: false \}\)/);
  // The three sections in the navigation; each section's templates as cards under it.
  // All Templates first (selected on opening), listing every template, then the three sections.
  assert.match(editor, /const ALL_TEMPLATES = 'All Templates';/);
  assert.match(editor, /const sections = \[\s*\{ title: ALL_TEMPLATES, names: \[\.\.\.kinds, component\],/);
  // Each section's kinds are a list under it (Owner-directed); the navigation is the service Drawer's own.
  assert.match(editor, /names\.map\(\(name, at\) => \(\{ title: name, names: \[name\], under: templateId\(title\),/);
  assert.match(editor, /const nav = createSectionNav\(content, entries, \{ label: 'Template sections', onShow \}\);\s*nestSections\(nav, entries\);/);
  assert.match(editor, /unit\.append\(createSectionHead\(document, title, place, total\), missing, list, note\);/);
  assert.match(editor, /const isEmpty = \(\) => !library\.withheld\(\)\.length/);
  // Each card: title with the three dots menu and Delete at the top end, then its picture as the shortcut.
  const card = await readFile(new URL('../src/admin-station-template-card.js', import.meta.url), 'utf8');
  assert.match(card, /head\.append\(about, actions\);/);
  assert.match(card, /actions\.append\(menu\.element, remove\);/);
  assert.match(card, /createSystemIcon\(document, 'trash'\)/);
  assert.deepEqual([...card.matchAll(/\{ text: '([^']+)'/g)].map(([, text]) => text), ['Edit', 'Display Conditions', 'Use WEX version', 'Rename', 'Duplicate', 'Delete']);
  assert.match(editor, /return template \? createTemplatePicture\(document, template, colours\) : createTemplateWireframe\(document, name\);/);
  const { templateWireframes } = await import('../src/admin-station-template-wireframes.js');
  const kinds = [...templates.matchAll(/\['([A-Za-z ]+)', \[([^\]]+)\]\]/g)].flatMap(([, , names]) => [...names.matchAll(/'([^']+)'/g)].map((name) => name[1]));
  assert.deepEqual(Object.keys(templateWireframes).sort(), kinds.sort());
  // No footer; the connections shell shows only in the editor view, so the cards' shell stretches across.
  assert.match(editor, /main\.className = 'wex-admin-drawer-main wex-admin-template-main';/);
  // The template's own Editor (standalone): built beside the locked service Editor, never importing it.
  assert.match(editor, /const formEditor = createTemplateFormEditor\(document, connections, main, \(\) => leaveEditor\(\), colours, \{/);
  assert.doesNotMatch(editor, /admin-station-(form-builder|editor-footer|connections-toggle)\.js/);
  const formEditor = await readFile(new URL('../src/admin-station-template-form-editor.js', import.meta.url), 'utf8');
  assert.doesNotMatch(formEditor, /admin-station-(form-builder|editor-footer|connections-toggle|product-editors)\.js/);
  assert.match(formEditor, /host\.append\(unit, handle\);/);
  assert.doesNotMatch(formEditor, /wex-admin-connections-toggle/);
  // While a template is edited, the Modal header's three dots give way to a box-less x that closes the editor.
  assert.match(editor, /closeEditor\.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular wex-admin-template-editor-close';/);
  assert.match(editor, /closeEditor\.addEventListener\('click', leave\);/);
  assert.match(cards, /\.wex-admin-modal__surface:not\(\[data-admin-drawer-editing\]\) \.wex-admin-drawer-connections \{\s*display: none;/);
  // A card opens its kind's editor straight in the Form Editor: the shell is its one field.
  assert.match(elements, /wrapper\.dataset\.fieldName = createTemplateElementId\(\);\s*wrapper\.dataset\.fieldLabel = label;/);
  assert.match(editor, /surface\.toggleAttribute\('data-admin-drawer-editing', true\);\s*formEditor\.select\(editor\.querySelector\(':scope > \[data-field-name\]:not\(\[hidden\]\)'\)\);/);
  // The editor and its frames take the WEX root tokens only, nothing of the Foundation.
  assert.doesNotMatch(cards.slice(0, cards.indexOf('.wex-wf {')), /--wex-color-(white|light|light-grey|dark|dark-grey|black|accent-\d)\b/);
  // With the editor open the navigation is hidden and the body shell takes its room.
  assert.match(cards, /__surface\[data-admin-drawer-editing\] \.wex-admin-product-sections \{\s*display: none;/);
  assert.match(cards, /__surface\[data-admin-drawer-editing\] \.wex-admin-drawer-main\.wex-admin-template-main \{\s*grid-column: 1 \/ 5;\s*max-inline-size: none;\s*margin-block-end: 0;\s*border-inline: 0;/);
  // The body shell has no padding, in one column and in two.
  assert.match(cards, /\n\.wex-admin-modal[^{]*\.wex-admin-drawer-main\.wex-admin-template-main \{\s*padding: 0;\s*\}/);
  // Close is left out of this modal only: the option belongs to the requester, the default keeps it.
  assert.match(modal, /footer: withFooter = true, dismiss: withDismiss = true, action: headerAction, choices \}\) \{/);
  assert.match(modal, /headerActions\.append\(headerAction \?\? optionsRoot, \.\.\.\(withDismiss \? \[dismiss\] : \[\]\)\);/);
  // Without Close, Escape, an outside click and the handle do not close it; choosing another page in the Sidebar does.
  assert.match(modal, /if \(!withDismiss && !target\?\.closest\('\[data-admin-station-region="sidebar"\]'\)\) return;\s*close\(false\);/);
  assert.match(modal, /else if \(withDismiss\) close\(\);/);
  assert.match(modal, /close: \(\) => \{ if \(withDismiss\) close\(\); \},/);
  // Add New is the header's own button in place of the three dots: every kind's wireframe, apart from the templates made.
  assert.match(modal, /headerActions\.append\(headerAction \?\? optionsRoot,/);
  assert.match(editor, /main\.append\(\.\.\.units, addNew\.view, \.\.\.editors\);/);
  // A kind with none yet has its wireframe after them.
  assert.match(editor, /loaded && kinds\.includes\(name\) && !library\.templates\(templateId\(name\)\)\.length\)\s*\.map\(\(name\) => createWireframeCard\(/);
  assert.match(editor, /return library\.templates\(id\)\s*\.map\(\(template\) => createTemplateCard\(/);
  // The one button is Back while the wireframes show.
  const addNew = await readFile(new URL('../src/admin-station-template-add-new.js', import.meta.url), 'utf8');
  assert.match(addNew, /button\.replaceChildren\(createSystemIcon\(document, shown \? 'chevron-left' : 'plus'\), shown \? 'Back' : 'Add New'\);/);
  // Templates opens on it while nothing is made yet.
  assert.match(editor, /void read\.then\(\(\) => \{\s*if \(isEmpty\(\) && !adding && !opening/);
  assert.match(shelf, /className = 'wex-search-input wex-search-input--small';/);
  assert.match(editor, /templateEditor\(document, name, \{ path: pathOf\(name\) \}\);/);
  assert.match(shelf, /className = 'wex-button wex-button--small wex-button--neutral';/);
  // A wireframe opens a fresh blank editor with its path and one shell: a Footer's at the bottom, others at the top.
  assert.match(editor, /editor\.dataset\.adminTemplatePath = path;\s*editor\.dataset\.adminTemplatePlace = id === 'footer' \? 'bottom' : 'top';/);
  // Every kind has its one shell, from a card or Add New.
  assert.match(editor, /\n  editor\.append\(createTemplateWrapper\(document, name\)\);/);
  assert.match(cards, /\[data-admin-template-place="bottom"\]:not\(\[hidden\]\) \{\s*align-content: end;/);
  // The canvas answers clicks itself (admin-station-template-canvas.test.mjs); its text is never selected.
  assert.doesNotMatch(editor, /formEditor\.select\(field\)/);
  assert.match(cards, /\.wex-admin-product-editor\[data-admin-template-editor\] \{\s*user-select: none;/);
  // The selected shell: the blue outline with the direct admin UI outer-ring tokens, as the colour picker.
  assert.match(cards, /> \.wex-admin-template-canvas\[data-form-builder-selected\] \{\s*outline: var\(--wex-outer-ring-width\) solid var\(--wex-outer-ring-color\);\s*outline-offset: calc\(-1 \* var\(--wex-outer-ring-width\)\);/);
  // The Main wrapper keeps its shell height; added elements get none until the Editor controls set it.
  assert.match(cards, /\.wex-admin-template-canvas \{\s*box-sizing: border-box;\s*min-block-size: var\(--wex-space-64\);/);
  assert.doesNotMatch(cards, /\.wex-admin-template-body-element \{[^}]*min-block-size/);
  // The Modal's Header label names the open template's kind, and Templates again on leaving.
  assert.match(editor, /editor\.dataset\.adminTemplateName = name;/);
  assert.match(editor, /setTitle\(editor\.dataset\.adminTemplateName \?\? 'Templates'\);/);
  assert.match(editor, /surface\.removeAttribute\('data-admin-drawer-editing'\);\s*setTitle\('Templates'\);/);
  assert.match(modal, /frame\.append\(header, content, \.\.\.\(withFooter \? \[footer\] : \[\]\)\);/);
  assert.match(cards, /\.wex-admin-drawer-main\.wex-admin-template-main \{\s*grid-column: 4 \/ -1;\s*margin-block-end: 0;/);
  assert.doesNotMatch(editor, /innerHTML|\.style\b/);
  // The modal marks itself as the Drawer's Full frame; the Drawer's layout rules carry the matching selectors.
  assert.match(modal, /if \(layout === 'sections'\) \{\s*modal\.dataset\.adminDrawerMode = 'full';\s*content\.dataset\.adminDrawerSection = 'presentation';/);
  assert.match(drawerFull, /^\.wex-admin-shell__drawer,\n:where\(\.wex-admin-modal\[data-admin-drawer-mode="full"\]\) \.wex-admin-modal__surface \{\n  container-name: wex-admin-drawer;/);
  const drawerSelectors = drawerFull.match(/\.wex-admin-shell\[data-admin-drawer-mode="full"\][^,{]*[,{]/g) ?? [];
  const modalSelectors = drawerFull.match(/(?<!:where\()\.wex-admin-modal\[data-admin-drawer-mode="full"\][^,{]*[,{]/g) ?? [];
  assert.equal(modalSelectors.length, drawerSelectors.length);
  // Only the Drawer's own 840px container breakpoint and the Sidebar's compact breakpoint carry a px value.
  assert.doesNotMatch(cards.replace(/@container wex-admin-drawer \(width >= 840px\)|@media \(max-width: 767px\)|840px layout/g, ''), /#[0-9a-f]{3,8}\b|rgb\(|\d+px/i);
  // The wireframes use the Foundation colours directly.
  assert.match(cards, /\.wex-wf \{[^}]*background: var\(--wex-color-white\);/);
  assert.match(cards, /background: var\(--wex-color-light-grey\);/);
});

test('Layers: a plus on every layer opens a full width, square dropdown; added layers have a trash can', async () => {
  const layers = await readFile(new URL('../src/admin-station-template-layers.css', import.meta.url), 'utf8');
  assert.match(layers, /\.wex-admin-template-element-menu \{[^}]*inset-inline: 0;[^}]*box-sizing: border-box;[^}]*inline-size: 100%;/);
  assert.doesNotMatch(layers, /\.wex-admin-template-element-menu \{[^}]*inset-inline-start/);
  // Square corners, like the Layers rows, so the menu reads as part of the Editor.
  assert.match(layers, /\.wex-admin-template-element-menu \{[^}]*border-radius: 0;/);
  // The tiles sit on the Editor's content line, from existing tokens only.
  assert.match(layers, /\.wex-admin-template-element-menu \{[^}]*padding: var\(--wex-space-24\) calc\(var\(--wex-editor-layers-padding-inline\) - var\(--wex-dropdown-menu-default-border-width\)\);/);
  // The Header section, tabs, accordions and layers share spacing 24 left and right.
  const editorCss = await readFile(new URL('../src/admin-station-template-editor.css', import.meta.url), 'utf8');
  const layerTokens = await readFile(new URL('../../../packages/wex/src/foundations/editor-layers.css', import.meta.url), 'utf8');
  assert.match(layerTokens, /--wex-editor-layers-padding-inline: var\(--wex-space-24\);/);
  assert.match(editorCss, /\[data-admin-template-editor-unit\] \{\s*display: grid;\s*padding-block-end: 0;[^}]*padding-inline: var\(--wex-space-24\);/);
  assert.match(editorCss, /\.wex-admin-form-tabs \{\s*margin-inline: calc\(-1 \* var\(--wex-space-24\)\);\s*padding-inline: var\(--wex-space-24\);/);
  assert.match(editorCss, /\.wex-admin-form-tab-panels \{\s*margin-inline: calc\(-1 \* var\(--wex-space-24\)\);/);
  // Every layer that holds elements has an icon only plus opening the element dropdown under its own row; there is no Add New row.
  const layerSource = (await Promise.all(['layers', 'actions', 'element-menu', 'elements'].map((part) => readFile(new URL(`../src/admin-station-template-${part}.js`, import.meta.url), 'utf8')))).join('\n');
  // The first element is named Div, with no "section".
  assert.deepEqual((await import('../src/admin-station-template-elements.js')).TEMPLATE_ELEMENTS, [['div', 'Div'], ['text', 'Text'], ['image', 'Image'], ['icon', 'Icon'], ['menu', 'Menu'], ['dropdown', 'Dropdown']]);
  assert.doesNotMatch(layerSource, /Div\/section/);
  assert.match(layerSource, /add\.setAttribute\('aria-label', `Add New to \$\{label\}`\);[\s\S]*createSystemIcon\(document, 'plus'\)/);
  assert.doesNotMatch(layerSource, /function addNew|wex-admin-template-layer-add/);
  // A click on the row opens or closes its tree and selects the layer.
  assert.match(layerSource, /row\.addEventListener\('click', \(\) => \{ if \(placing\) return; setOpen\(row\.getAttribute\('aria-expanded'\) !== 'true'\); onSelect\(field\); \}\);/);
  // The plus dropdown shows icon over label tiles in three columns.
  assert.match(layerSource, /tile\.className = 'wex-button wex-button--small wex-button--borderless wex-action-button-editor wex-action-button-editor--stacked wex-admin-template-element-tile';/);
  // No search and no Browse all while every element is in view (Owner-directed).
  assert.match(layerSource, /menu\.append\(grid\);/);
  assert.doesNotMatch(layerSource, /Browse all'|wex-search-input/);
  assert.match(layers, /\.wex-admin-template-element-grid \{\s*display: grid;\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);\s*justify-items: center;/);
  // Tile geometry comes from the Action Button Editor mode, never a local override.
  assert.doesNotMatch(layers, /element-tile > svg|element-browse|element-tile \{/);
  // Its actions and the selected layer's pencil are the borderless icon only button, as the Foundation rows and the Modal's own icon buttons.
  assert.equal((layerSource.match(/wex-button wex-button--small wex-button--borderless wex-action-button-icon-only--small wex-action-button-icon-only--circular/g) ?? []).length, 3);
  assert.doesNotMatch(layerSource, /wex-button--neutral/);
  // What may leave the template can be deleted; the only Main wrapper cannot.
  assert.match(layerSource, /if \(canLeaveTemplate\(field\)\) \{\s*remove = [\s\S]*?createSystemIcon\(document, 'trash'\)/);
  // A layer's dropdown sits in the Layers flow at every width; opening it brings its row to the top of what scrolls.
  assert.match(layers, /\.wex-admin-template-layer-item > \.wex-admin-template-element-menu \{\s*position: static;/);
  assert.match(layerSource, /opened: \(\) => revealAtTop\(head\)[\s\S]*on\.opened\(menu\);[\s\S]*menu\.focus\(\{ preventScroll: true \}\);/);
  // Two columns at every width: the editing surface is a container of its own name, so the Drawer's 840px layout never applies.
  assert.match(editorCss, /__surface\[data-admin-drawer-editing\] \{\s*container-name: wex-admin-template-editor;/);
  assert.match(editorCss, /grid-template-columns: var\(--wex-space-16\) 0 0 minmax\(0, 1fr\) 0 max\(calc\(var\(--wex-admin-shell-drawer-full-part\) \* 3 \+ var\(--wex-space-24\) \+ var\(--wex-space-16\)\), var\(--wex-admin-shell-sidebar-expanded\)\) 0 0;/);
  assert.doesNotMatch(editorCss + layers, /width < 840px/);
  // The heading and tabs stay in view; the open tab scrolls.
  assert.match(editorCss, /\[data-admin-template-editor-unit\] \{\s*grid-template-rows: auto auto minmax\(0, 1fr\);/);
  // Nothing selected, no Editor.
  assert.match(editorCss, /\.wex-admin-drawer-connections:not\(:has\(\[data-editor-active\]\)\) \{\s*display: none;/);
  // Mobile, the Editor comes and goes over the body shell, as wide as the Sidebar's own compact overlay.
  const compact = editorCss.slice(editorCss.indexOf('@media (max-width: 767px)'));
  assert.match(compact, /\.wex-admin-drawer-connections \{\s*position: absolute;[^}]*inset-inline-end: 0;\s*inline-size: min\(var\(--wex-admin-shell-sidebar-expanded\), calc\(100% - var\(--wex-admin-shell-sidebar-collapsed\)\)\);/);
  // A width dragged on a wider view never passes it.
  assert.match(compact, /\[data-editor-sized\] \{\s*inline-size: min\(var\(--wex-admin-template-editor-inline-size\), var\(--wex-admin-shell-sidebar-expanded\), /);
  assert.match(compact, /\[data-editor-collapsed\] \{\s*inline-size: 0;/);
  // While a template is edited the Modal takes the main Header's room; the logo square stays on top of the Sidebar.
  assert.match(editorCss, /:has\(\[data-admin-modal-owner="templates"\] \[data-admin-drawer-editing\]\) :is\(\.wex-admin-shell__navigation, \.wex-admin-shell__drawer-trigger\) \{\s*display: none;/);
  assert.match(editorCss, /:has\(\[data-admin-modal-owner="templates"\] \[data-admin-drawer-editing\]\) > \.wex-admin-modal \{\s*grid-row-start: 1;[^}]*background: var\(--wex-color-layer-02\);/);
  // The build shell has the preview's width whatever the Editor leaves, never past the Foundation's Content Width.
  assert.match(editorCss, /\n\.wex-admin-modal[^{]*\.wex-admin-drawer-main\.wex-admin-template-main > \* \{\s*inline-size: var\(--wex-admin-template-device-inline-size, clamp\([^;]*var\(--wex-layout-max-wide\)\)\);\s*max-inline-size: none;\s*margin-inline: auto;/);
  // The Editor collapse handle is the Modal handle's pill, toggling the Editor down to the handle alone.
  const formEditorSource = await readFile(new URL('../src/admin-station-template-form-editor.js', import.meta.url), 'utf8');
  assert.match(formEditorSource, /handle\.className = 'wex-button wex-button--small wex-button--subtle wex-admin-shell__drawer-mode-control wex-admin-editor-handle';/);
  assert.match(formEditorSource, /host\.toggleAttribute\('data-editor-collapsed', collapsed\);/);
  assert.doesNotMatch(formEditorSource, /data-admin-drawer-mode-control['"]/);
  assert.match(formEditorSource, /const EDITOR_INLINE_SIZE_PROPERTY = '--wex-admin-template-editor-inline-size';/);
  // The handle drags the Editor's width, up to its own width; below its least width it collapses.
  assert.match(formEditorSource, /if \(wanted < drag\.least\) \{ setSize\(null\); setCollapsed\(true\); return; \}/);
  assert.match(formEditorSource, /setSize\(Math\.min\(drag\.max, wanted\)\);/);
  // Mobile, a press on the body shell or Escape closes it, as the Sidebar.
  assert.match(formEditorSource, /const COMPACT_QUERY = '\(max-width: 767px\)';/);
  assert.match(formEditorSource, /closedByPress = [^;]*closest\('\.wex-admin-template-main'\) !== null && isOver\(\);\s*if \(closedByPress\) setCollapsed\(true\);/);
  assert.match(formEditorSource, /event\.key !== 'Escape' \|\| event\.defaultPrevented \|\| !isOver\(\)/);
  assert.match(formEditorSource, /host\.addEventListener\('keydown', onEscape\);/);
  assert.match(formEditorSource, /if \(isCompact\(\)\) \{ setSize\(null\); setCollapsed\(wanted < drag\.max \/ 2\); return; \}/);
  assert.match(editorCss, /__frame:has\(\[data-editor-sized\]\) \{\s*grid-template-columns: var\(--wex-space-16\) 0 0 minmax\(0, 1fr\) 0 var\(--wex-admin-template-editor-inline-size\) 0 0;/);
  assert.match(editorCss, /\.wex-admin-drawer-connections\[data-editor-collapsed\] > :not\(\.wex-admin-editor-handle\) \{\s*display: none;/);
  assert.match(editorCss, /\.wex-admin-modal__frame:has\(\[data-editor-collapsed\]\) \{\s*grid-template-columns: var\(--wex-space-16\) 0 0 minmax\(0, 1fr\) 0 0 0 0;/);
  // As the Editor narrows, the heading name shortens and never runs under the device switcher.
  assert.match(editorCss, /\[data-admin-template-editor-unit\] \.wex-admin-quick-actions__heading > span \{\s*min-inline-size: 0;\s*overflow: hidden;\s*text-overflow: ellipsis;\s*white-space: nowrap;/);
  // Two columns, the Editor never narrows below the width at which its rows fit; dragged below it, it collapses.
  assert.match(formEditorSource, /const EDITOR_ROWS = '\.wex-admin-quick-actions__header, \.wex-admin-form-tabs, \.wex-admin-form-tabs > button, \.wex-admin-template-layer, \.wex-admin-template-section__head, \.wex-admin-template-property, \.wex-admin-template-property > \*';/);
  assert.match(formEditorSource, /return rows\.every\(\(row\) => row\.scrollWidth <= row\.clientWidth \+ 1\);/);
  assert.doesNotMatch(editorCss, /overflow-x: clip/);
  // Two columns narrowed, a layer row keeps chevron, icon and name; plus and trash fold into the three dots menu.
  assert.match(layerSource, /more\.className = 'wex-button wex-button--small wex-button--subtle wex-option-button--small';/);
  assert.match(layerSource, /list\.className = 'wex-dropdown-menu--default wex-admin-shell__drawer-header-menu-list';/);
  assert.deepEqual([...layerSource.matchAll(/\{ text: '([^']+)'/g)].map(([, text]) => text), ['Add New', 'Move', 'Swap', 'Rename', 'Duplicate', 'Save as Template', 'Delete']);
  // Each row on its own: compact only when its full content does not fit its room; names never wrap.
  assert.match(layerSource, /export function fitLayerRows\(scope\) \{[\s\S]*row\.setAttribute\('data-layer-measure', ''\);[\s\S]*if \(full > room \+ 1\) row\.setAttribute\('data-layer-compact', ''\);/);
  assert.match(layers, /\.wex-admin-template-layer__name \{[^}]*text-overflow: ellipsis;\s*white-space: nowrap;/);
  // The name always shows, in a compact row too; only the body shell has no names (Owner-directed, 27 December 2026).
  assert.doesNotMatch(layers, /\.wex-admin-template-layer__name[^{}]*\{[^}]*display: none/);
  assert.match(layers, /\.wex-admin-template-layer\[data-layer-measure\] \{\s*inline-size: max-content;/);
  assert.match(layers, /\.wex-admin-template-layer\[data-layer-compact\] > \.wex-admin-template-layer__more \{\s*display: inline-flex;\s*margin-inline-start: auto;/);
  assert.doesNotMatch(layers, /\[data-editor-sized\]/);
  // Every layer shows its three dots menu by default; the Main wrapper keeps its plus beside it.
  assert.match(layerSource, /if \(isRoot\) row\.dataset\.layerRoot = '';/);
  assert.match(layers, /\.wex-admin-template-layer:not\(\[data-layer-root\]\) > \.wex-action-button-icon-only--small:not\(\.wex-admin-template-layer__edit\) \{\s*display: none;/);
  assert.match(layers, /\n\.wex-admin-template-layer > \.wex-admin-template-layer__more \{\s*display: inline-flex;/);
  assert.match(editorCss, /\.wex-admin-modal__surface:not\(\[data-admin-drawer-editing\]\) \.wex-admin-template-editor-close,\s*\.wex-admin-modal\[data-admin-modal-owner="templates"\] \.wex-admin-modal__surface\[data-admin-drawer-editing\] \.wex-admin-modal__header \.wex-admin-shell__drawer-header-menu \{\s*display: none;/);
  // Only the Modal header's three dots give way to the x: the layers' three dots share the class and stay.
  assert.doesNotMatch(editorCss, /\[data-admin-drawer-editing\] \.wex-admin-shell__drawer-header-menu/);
  // With the Editor active there is no Modal header; Cancel closes the editor.
  assert.match(editorCss, /__surface\[data-admin-drawer-editing\]:has\(\[data-editor-active\]\) \.wex-admin-modal__header \{\s*display: none;/);
  // Floating menus open where the room is: above their control when it does not fit before the footer or window.
  assert.match(layerSource, /function placeMenu\(menu, anchor\) \{[\s\S]*if \(height > below && above > below\) menu\.setAttribute\('data-menu-up', ''\);/);
  assert.match(layerSource, /list\.hidden = false;\s*placeMenu\(list, more\);/);
  assert.doesNotMatch(layers, /\.wex-admin-template-element-menu\[data-menu-up\]/);
  assert.match(layers, /\.wex-admin-shell__drawer-header-menu-list\[data-menu-up\] \{\s*inset-block-start: auto;\s*inset-block-end: calc\(100% \+ var\(--wex-space-4\)\);/);
  // The element tiles run three across at every width.
});
