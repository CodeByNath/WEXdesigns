# Admin Templates page

## Current operating status

- Last visited / updated: 2026-12-30.
- Registration: application/runtime page, not a Shared UI component.

### Recent work (newest first)

- 2026-12-31: Owner authorised publishing the latest saved scuba Header and releasing it. `kits/scuba/templates/header.published.json` now equals the saved record; the existing kit publisher appended its digest to `kits/scuba/versions/header.json`. This includes the full-screen groups/cards, Header row and Book Now hover refinements; the rejected button-wiring trial remains reverted. Scuba runtime verification requires sign-in.

- 2026-12-31: A group opened in the full screen menu comes into sight, by its heading or, on Desktop, its tab (ADR 0058). `bring` and `pressed` in `src/website/website-full-menu.js`. Test: `test/website-full-menu.test.mjs`.
- 2026-12-31: Owner renamed the full screen menu's Intro tab and heading to Diving and Snorkelling, in `drawFullMenu` (`src/website/render-menus.js`). Checks: `test/website-full-pages.test.mjs`. The subsequent plus / Book Now wiring trial was reverted; their earlier behaviour is retained.

- 2026-12-31: A Dropdown's pages as cards right below the Header (ADR 0063). `dropdown-opens` `below`; `opensBelow` in `src/website/render-template.js`, `src/website/website-below.css`. On scuba's Certified Dives and PADI Courses. Test: `test/website-below.test.mjs`. No release.
- 2026-12-31: On Mobile a page with a large picture has its words beside it (ADR 0062): the phone's part of `src/website/website-full-pages.css`. No release.
- 2026-12-31: Entries before a Menu's first Dropdown are the group Intro of the full screen menu, the others Other (ADR 0058), and both can be pages with pictures (ADR 0062). Menu settings `menu-intro-pages`, `menu-other-pages` and `menu-other-name` (Other or Contact); new choice `side`, a picture beside its words; `pagePictures` in `src/website/render-template.js`. Test: `test/website-full-pages.test.mjs`. No release.
- 2026-12-31: The menu button can open the full screen menu at once (ADR 0058). Menu setting `menu-opens`; `data-wex-menu-direct`, `direct` in `src/website/website-full-menu.js`. On in scuba's saved Header; not once shrunk. Test: `test/website-full-menu.test.mjs`. No release.
- 2026-12-30: A Dropdown's pages as pictures in the full screen menu (ADR 0062). Panel setting `panel-pages`; `drawFullMenu` in `src/website/render-menus.js` marks `data-wex-full-pages`; `src/website/website-full-pages.css`.
  Scuba's Certified Dives and PADI Courses have it, with eight drawings in `public/kits/scuba/pictures`. Test: `test/website-full-pages.test.mjs`. No release.
- 2026-12-30: The word Menu before the menu button's icon (ADR 0057). Menu setting `menu-label`, Off at first; `menuIcon` in `src/website/render-template.js`, `website-scroll.css`, and on the canvas `admin-station-template-menus.js`. On in scuba's saved Header; not there once shrunk. Test: `test/website-menu-icons.test.mjs`. No release.
- 2026-12-30: Scuba's saved Header has its hamburger last, after Book Now, on Tablet and Mobile (the Menu's `order`). Once shrunk the Plus stays first on every device: a rule in `website-scroll.css` (ADR 0057). Test: `test/website-scroll.test.mjs`. No release.
- 2026-12-30: In a button with a bubble the Icon and the words turn once it is full (ADR 0061): `--wex-template-turn-wait`, set in `website-button-bubble.css`, used in `website-icon-hover.css`.
- 2026-12-30: A Menu's row underlines the entry pointed at, and fades the others (ADR 0055): `menu-row-hover`, `src/website/website-row-hover.css`, `underlines` in `src/website/render-template.js`.
- 2026-12-30: A Dropdown that opens Only in More is plain words or a link in the row (ADR 0058): `dropdown-opens`, `opensInMore` in `src/website/render-template.js`.
- 2026-12-30: An entry's Place may be Both, in the row and behind the button, and Order places the button of a Menu shown as Both (ADR 0057): `menu-place`,
  `src/website/website-scroll.css`, `showTemplateMenuButtons`. Scuba's Desktop Header has the hamburger after Book Now.
- 2026-12-30: A Div fills with a bubble when pointed at, which bursts on a click (ADR 0061): `hover-bubble`, `src/website/website-button-bubble.css`, `buttonBubbles` in
  `src/website/website-full-menu.js`. `hasHover` in `src/website/render-template.js` gives it the page Preview.
- 2026-12-30: A Text has other words to turn to, a cube that falls (ADR 0061): `content.hover`, `createHoverTextField` in `admin-station-template-text.js`, `drawWords` in
  `src/website/render-template.js`, `data-wex-words-cube` in `src/website/website-icon-hover.css`.
- 2026-12-30: Book Now's icon turns up like a cube to a checked calendar when pointed at (ADR 0061). Icon setting `icon-hover`; `drawIcon` in `src/website/render-template.js` marks `data-wex-cube`; `src/website/website-icon-hover.css` moves it; icon `calendar-check`. On in scuba's saved Header only. Test: `test/website-icon-hover.test.mjs`. No release.
- 2026-12-29: Scuba's refined Header is published in the kit (scroll, More, pictures, Book Now, the business's logo), so a Studio release sends it to the business as a draft (ADR 0052). Its version is added to `kits/scuba/versions/header.json`.

- 2026-12-29: The full screen menu stays when it is opened from a plus that was hovered, not clicked (ADR 0057). `hoverHeaderMenus` in `website-scroll.js` leaves its panel open while `data-wex-full` covers the page: More is in that panel, so closing it closed both. Test: `website-menu-hover.test.mjs`. No release.
- 2026-12-29: The business's logo in templates (ADR 0060). Image setting `image-source`; `src/business-logo.js` holds the logo that `studio-host.js` resolves from the host's `profile.logo` connection, for the canvas, cards, page Preview and the website part. Scuba's saved Header uses it; the local WEX Studio is given the address in `studio-workspace/index.html`. Test: `test/business-logo.test.mjs`. No release.

- 2026-12-29: Owner-authorised Studio release 532, source `e24f033f`: Round and Side padding choices, expanded two-line hamburger / X with shrunk Plus, mouse-hover opening, and saved scuba Header refinements and labels. Full type-check and test suite passed (445 runtime, 109 other package tests), retained releases/digests and pointer checked. The kit's published Header is unchanged: the refined saved Header remains a WEX draft, and QSD adoption/publication is a separate boundary.

- 2026-12-29: Default Header icon is two lines / X, with Plus retained when shrunk (Owner's narrowed icon-only request, ADR 0057). Menu icon choice `bars-2-plus`, two-line system icon, `render-template.js`, `website-scroll.css`, and closed-canvas `admin-station-template-menus.js`; selected in scuba's saved Header. Chromium Preview: closed lines, open X, Escape reset, shrunk Plus and hover opening verified. `website-menu-icons.test.mjs` checks unchanged panel contents/destinations. No menu-layout or destination change, no release.

- 2026-12-29: Shrunk Header plus opens on mouse hover with `(hover: hover) and (pointer: fine)` in `website-scroll.js` (`hoverHeaderMenus`, ADR 0057). Native click/touch/keyboard remain; the pointer can cross the existing panel gap. Shared by page Preview and website script. Checks: type-check, Studio build, 44 focused tests including `website-menu-hover.test.mjs`; Chromium Preview mouse entry, Escape, Enter and click verified. Real touch, Safari and Firefox not run. No release.

- 2026-12-29: Div Side padding (`padding-inline`, ADR 0046) uses existing spacing choices through the registration, editor rules and generated website CSS. Scuba's saved Book Now is 12 above/below, 16 at the sides; no release.

- 2026-12-29: Owner-approved Round element Radius (`9999px`, ADR 0046), applied to scuba's saved Book Now composition. Registered in `packages/wex/src/registrations/elements.mjs`, drawn by `admin-station-template-properties.css` and generated website CSS. Header padding is now 12, shrunk sides 24. Local refinement; no release.

- 2026-12-29: Picture hover (ADR 0059). Setting `menu-hover`, which needs `menu-behind`; `drawCards` marks `data-wex-cards-bubble` and `website-full-menu.css` has the bubble; it pops on a click, which `readyBubbles` in `website-full-menu.js` marks. More is the round arrow in `drawCards`.
- 2026-12-28: Pictures behind the menu button (ADR 0059). Setting `menu-behind`, which needs `menu-more`. `drawCard` in `src/website/render-template.js` draws each entry again as `data-wex-card`, beside the list;
  `website-full-menu.css` shows the one or the other by `data-wex-full-ready`. Scuba's pictures: `public/kits/scuba/pictures`, shown in the local WEX Studio by `studio-workspace/kit-pictures-worker.js`.
  Test: `test/website-picture-menu.test.mjs`.
- 2026-12-28: A full screen menu (More) and a split button (ADR 0058). Settings `menu-more`, `full-color`, `dropdown-opens` and the third `menu-place` in `packages/wex/src/registrations/elements.mjs`; a Div may hold a
  Dropdown. `small-show` leaves what a shrinking Header holds out of its bar (`data-wex-small-hide`).
  `src/website/render-menus.js` writes both from entries already drawn; `website-full-menu.js` is joined to the website's one script and `website-full-menu.css` is its look. More is not drawn on the canvas.
  Test: `test/website-full-menu.test.mjs`; by hand: `studio-host/website.html?scroll`.
- 2026-12-28: A Header that moves on scroll, and a Menu shown as Both (ADR 0057). Settings: `packages/wex/src/registrations/elements.mjs`; a property's `needs` and a section's `on`
  decide in `-properties.js` what is offered. `src/website/website-scroll.js` is the website's one script (`scripts/website-script.mjs` makes the release's file from it), `website-scroll.css` its
  states; how the shrunk bar looks the generator makes from the editor's own rules. `drawTwice` in `render-template.js` writes such a Menu as a row and a panel. `admin-station-template-page.js`
  is their Preview, the page in a frame; `createRow` in `-menus.js` draws the row on the canvas. `websiteDraws: ['scroll']` lets one be published. Test: `test/website-scroll.test.mjs`; by
  hand: `studio-host/website.html?scroll`.
- 2026-12-27: QSD's work order for Display Conditions and menus: `docs/integration/qsd-brief-conditions-and-menus.md`, over the two contracts beside it.
- 2026-12-27: Menu and Dropdown (ADR 0055). Registered in `packages/wex/src/registrations/elements.mjs` with `parts` (a Dropdown's entry and panel,
  which stay), `nests` and `starts`. `mayHoldType` and `allowedPlace` in `-elements.js` say what goes where. `src/admin-station-template-menus.js` is the
  menu button and opening in Preview; `-menu.css` is drawn in both places, `-menu-open.css` in the Editor only, `src/website/website-menu.css` on the
  website only (button and `popover`, or `details` where a browser cannot place a panel). `WEBSITE_LACKS_MENUS` in `admin-station-website-parts.js`
  keeps a menu from a host without `websiteDraws: ['menus']`. Test: `test/admin-station-template-menus.test.mjs`.

- 2026-12-28: The kit's whole Foundation is sent (ADR 0054): `kitFoundation` in `studio-workspace/kit-plugin.mjs` fills `KIT_FOUNDATION` and
  `KIT_FOUNDATION_VERSIONS`; `createFoundationProfileStore` shows each record as a draft. `takeIn` stores the added colours a template uses, and no others. `src/admin-station-template-sent-colours.js`
  does that before a template is saved or published. Test: `test/admin-station-kit-colours.test.mjs`.
- 2026-12-28: Delete on a card asks in its own prompt, `askTemplateQuestion` (`admin-station-template-question.js`, `.css`), from the trash can and the menu alike (ADR 0049).
- 2026-12-28: The sections list the templates there are, then `createWireframeCard` for each kind with none. Add New (`admin-station-template-add-new.js`, `.css`) has the wireframes: its button is the Modal
  header's `action`, in place of the three dots; it is Back while they show. `startAdding` in `-editor.js` switches to them, and Templates opens on it while there is none (ADR 0049).
- 2026-12-27: `nameEditor` in `-configuration.js` sets a template's name wherever its editor has it.
- 2026-12-27: Display Conditions of a Header and a Footer (ADR 0053): `src/admin-station-template-conditions.js` reads and stores them through the
  host's optional `templateAdapter.conditions`, `-conditions-panel.js` is their place in the Editor's sidebar, opened by the first Publish, the bar's menu and
  the cards. `createSmallSelect` in `admin-station-property-controls.js` is the shared dropdown, now with groups. The rows under Header and Footer and the state
  on each card come from the optional `overview()`. The WEX Studio's and the fixture's places: `studio-host/website-places.js`. Styles: `admin-station-template-conditions.css`. Test: `test/admin-station-template-conditions.test.mjs`.
- 2026-12-27: Newer versions of a sent template (ADR 0052, rule 6): `src/admin-station-template-versions.js` tells an untouched copy by the digests
  in `kits/scuba/versions` (`KIT_VERSIONS`). The library and the store then show WEX's as a draft; for a changed copy the card has
  Use WEX version (`differsFromSent`, `takeSent`). Test: `test/admin-station-template-kit.test.mjs`.
- 2026-12-27: A Studio release sends the kit (ADR 0052): `studio-workspace/kit-plugin.mjs` puts what is published in `kits/scuba` into
  `src/admin-station-template-kit.js`, empty in the source. `createTemplateLibrary` lists it and `createTemplateStore` opens it (`sent`)
  where the host has none under that identity. Test: `test/admin-station-template-kit.test.mjs`.
- 2026-12-27: The WEX Studio on this computer saves into `kits/scuba` (ADR 0052): `pnpm --filter @weerax/web-runtime studio`, then
  `http://localhost:5180/studio-workspace/`. `apps/web-runtime/studio-workspace/`: `kit-adapters.js` in the page, `kit-files.mjs` behind
  `vite.workspace.config.ts`. `WEX_KIT_FOLDER` is another folder, for trying things. Test: `test/studio-workspace.test.mjs`.
- 2026-12-27: Save makes no template: `relatedTemplates` in `-library.js` leaves a website part's own record (its id is its kind) out of the
  Templates tab (ADR 0049).
- 2026-12-27: Website versions (ADR 0051): `src/website/render-template.js` draws a record as data, `write-website.js` writes that as HTML
  and CSS, and `website-version.js` binds it to the record's exact text. `admin-station-website-parts.js` sends it with Publish, only to a
  host with `website()`. Contracts: `packages/schemas/src/website/`. After a change to the contract, the registration or a test snapshot run
  `node apps/web-runtime/scripts/generate-website-fixtures.mjs`; `test/website-version.test.mjs` fails until then. A tag, attribute or value
  shape the contract lacks is a new contract version. Menus are the one exception, kept from hosts that do not name them (ADR 0055).
- 2026-12-27: The Foundation's type, padding and gap settings are drawn in place of the WEX values, on the canvas, the cards and the website
  (ADR 0050): `admin-station-foundation-values.js`, `admin-station-template-colours.js`. Rows and sections of the Settings are now in
  `admin-station-property-sections.js`, shared with the Foundation page.
- 2026-12-27: The cards view is flush, as the editor: no gap, border, radius or Modal handle (`admin-station-template-bar.css`, ADR 0043).
- 2026-12-26: The cards' three dots and trash can work: `createTemplateCard` (`admin-station-template-card.js`), what they do is `cardWork` in
  `-editor.js`. Layers and cards share `createTemplateActions` (`-actions.js`). `remove` joins the host adapter (ADR 0047, 0049).
- 2026-12-26: Every kind opens with one empty Main wrapper (no `BUILT_KINDS` any more), and the Templates tab lists by kind, the open one
  first: `relatedTemplates` in `-library.js`, drawn by `createTemplateShelf` (ADR 0043, 0049).
- 2026-12-26: Layers are dragged in the list: `admin-station-template-layer-drag.js` (`layerLanding` is where a row takes it), marks in
  `-layers.css` (ADR 0049).
- 2026-12-26: The tabs are Layers, Editor and Templates; pages are in Editor: `admin-station-template-page-picker.js`, filled by `placesOf` in
  `-editor.js`. It and the layer picker are both `createTemplatePicker` (`admin-station-template-picker.js`) (ADR 0049).
- 2026-12-26: Reuse, several Main wrappers and pages (ADR 0049). `admin-station-template-library.js`: saved templates and copies.
  `-shelf.js`/`.css`: their pictures, the Templates tab, the forms. `-outside.js`: the plus under the last Main wrapper.
  `-elements.js`: Move, Swap, Duplicate. `startPlacing` in `-canvas.js` and `answersPlacing` in `-layers.js`: choosing a place by a click.
  `nestSections` in `-editor.js`: the lists under each section. Tests: `admin-station-template-library.test.mjs`.
  A layer's own name is `data-template-label` (`renameTemplateElement`), a label only; no numbers are shown.
- 2026-12-26: Website CSS (ADR 0048): `scripts/generate-website-css.mjs` makes `src/website/wex-website.generated.css` from the editor's
  own rules, and `src/website/render-template.js` makes the HTML. After changing a rule that draws an element run
  `pnpm --filter @weerax/web-runtime generate:website-css`; `test/website-render.test.mjs` fails until then.
- 2026-12-26: The blue tab stands outside a small element, as an Icon (`tabPlace` in `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-26: The Main wrapper and a Div show their icon only while empty or while an element is dragged, so only their Padding makes room
  (`admin-station-template-properties.css`, ADR 0043).
- 2026-12-26: Div, Text, Image and Icon have a Link, the Main wrapper none (`admin-station-template-link.js`, `WexTemplateLinkSchema`); it, a Text's words and
  Alt text are typed in `createTextBox` (`admin-station-property-controls.js`), not the outlined field (ADR 0046, 0047).
- 2026-12-26: An Icon's settings look as an Image's: chosen from a wide preview (the `preview` control), Size and Rotate as
  sliders, and Normal / Hover above Colour (`hoverRows` in `admin-station-template-properties.js`; ADR 0046).
- 2026-12-26: Default spacing is the Foundation's: page padding on the Main wrapper, 8 in a Div, the grid gap between elements
  (`admin-station-template-properties.css`, ADR 0046).
- 2026-12-26: An Image's sizes are a slider with a field and a unit dropdown (`createSizeField`, `admin-station-property-controls.css`),
  and its picture is chosen from a wide preview (`showAsPreview` in `admin-station-template-media.js` and `.css`), ADR 0046.
- 2026-12-26: An Image's Width and Height are typed, px or % (ADR 0046): the `size` control and `parsePropertySize` in
  `element-registration.schema.ts`, `createSizeField` in `admin-station-property-controls.js`, `sizeRow` in
  `admin-station-template-properties.js`, `showSizes` in `admin-station-template-media.js`.
- 2026-12-26: Visibility's switches say On and Off, in size 12 (`admin-station-template-visibility.css`, ADR 0043).
- 2026-12-26: Every element has Layout in Advanced: Align self, Size and Order, per device (`shared` in
  `packages/wex/src/registrations/elements.mjs`, rules in `admin-station-template-properties.css`, ADR 0046).
- 2026-12-26: The layer dropdown has Layers' plus beside the Main wrapper and every Div
  (`plusFor` in `admin-station-template-layer-picker.js`, ADR 0043).
- 2026-12-26: Image and Icon have their settings, and an Image its picture and Alt text (`admin-station-template-media.js` and
  `.css`, registered in `packages/wex/src/registrations/elements.mjs`, ADR 0046).
- 2026-12-26: The body shell shows no names: a Div its faint icon, an empty Text sample words in Heading Large, an Image a
  placeholder landscape (`admin-station-template-placeholder-picture.js`; `createTemplateStandIn` in `admin-station-template-element-icons.js`, ADR 0043 and 0046).
- 2026-12-26: The Text element: its words, a Foundation type and that type's values (ADR 0046): `admin-station-template-text.js`
  and `.css`, `limits` and `base` in the registration contract, `trackTyping` in `admin-station-template-history.js`.
- 2026-12-26: Colours changed or added on the Foundation page reach Background and Border colour (ADR 0046):
  `admin-station-template-colours.js`, `addedColours` in `packages/wex/src/registrations/elements.mjs`, `withAdded` in
  `admin-station-template-properties.js`.
- 2026-12-26: A template can be saved, published and opened again through the host's `templateAdapter`, and its elements have
  permanent identities (ADR 0047): `packages/schemas/src/composition/template-configuration.schema.ts`,
  `admin-station-template-configuration.js`, `createTemplateElementId` in `admin-station-template-elements.js`. Fixture:
  `studio-host/template-test-adapter.js`, `?templateStorage=fail` or `=off`.
- 2026-12-26: A div's settings come from the WEX Element registration (ADR 0046): `packages/wex/src/registrations/elements.mjs`, its
  contract `packages/schemas/src/registration/element-registration.schema.ts`, read in `admin-station-element-registration.js`,
  drawn by the shared `admin-station-property-controls.js` and `.css`. A new property or element is added there, with its rule in
  `admin-station-template-properties.css`.
- 2026-12-26: The Style tab is hidden; the Advanced tab has Visibility, a Show / Hide switch for each device:
  `propertyRows` in `admin-station-template-properties.js`, `admin-station-template-visibility.css`, `separateAttribute` in `admin-station-template-responsive.js` (ADR 0043).
- 2026-12-26: Settings per device, with the devices in every section title, one switch with the top bar:
  `admin-station-template-responsive.js` (what is kept and what follows), `sectionDevices` and `propertyRow` in
  `admin-station-template-properties.js`, `devices.onChange` in `admin-station-template-form-editor.js`. None, No wrap and 0 take away what a wider device has (ADR 0043).
- 2026-12-25: Every div has one set of settings, the Main wrapper being one, now with Items (Direction, Justify, Align, Wrap, gaps)
  and Content width: `admin-station-template-properties.js` and `.css`; drops follow the Direction (`directionOf`, `fromEnds` in
  `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-25: The element's Content tab is named Settings; its sections there are Content (with Element,
  `data-template-tag`, and Overflow), Appearance and Border: `drawSettings` in `admin-station-template-form-editor.js`,
  `admin-station-template-properties.js` (ADR 0043).
- 2026-12-25: The layer dropdown shows its layer in the selected layer's accent blue
  (`admin-station-template-layer-picker.css`, ADR 0043).
- 2026-12-25: The Main wrapper's Content tab: eight properties in sections, small dropdowns and buttons from the Foundation's values,
  `admin-station-template-properties.js` and `.css`; each choice is a step in `trackPropertyChange`
  (`admin-station-template-history.js`, ADR 0043).
- 2026-12-28: The page keeps its device's width while it is edited and the body shell scrolls sideways
  (`admin-station-template-editor.css`, `-preview.css`; the tabs follow in `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-28: An eye before Publish previews in one click, as Preview in the menu does; Edit takes its place meanwhile
  (`admin-station-template-bar.js`, ADR 0043).
- 2026-12-28: The Editor's heading has an x in place of the edit icon; like Cancel it closes the editor back to the cards, the
  focus on the template's card (`nameHeading` in `admin-station-template-form-editor.js`, `leaveEditor` in
  `admin-station-template-editor.js`, ADR 0043).
- 2026-12-25: While an element is edited, a dropdown under the heading holds the whole layer tree and edits the layer
  chosen: `admin-station-template-layer-picker.js` and `.css` (ADR 0043).
- 2026-12-25: While an element is edited the heading reads Editing and its name, and Content, Style and Advanced replace
  the Editor's own tabs in the same Toggle Stretched mode, panels empty; its back chevron returns to Layers (`editingTabs` and `nameHeading` in
  `admin-station-template-form-editor.js`, ADR 0043).
- 2026-12-25: The template Editor's Editor tab is empty; Layout and Advanced are out. Their look stays: the
  `wex-admin-accordion` classes in `admin-station-form-builder.css` and `admin-station-template-editor.css` (ADR 0043).
- 2026-12-25: The icon buttons in Layers are Circular, as the three dots beside them
  (`admin-station-template-layers.js`, ADR 0043).
- 2026-12-25: A collapsed Editor opens on Editor from a click on an element, on Layers from its handle
  (`admin-station-template-form-editor.js`, ADR 0043).
- 2026-12-25: The template Editor's General tab is labelled Editor; its key stays `general`
  (`editorTabs` in `admin-station-template-form-editor.js`, ADR 0043).
- 2026-12-25: The Main wrapper shows its icon and name in the body shell (now `createTemplateStandIn`), and each name is
  indented by its Layers level (`setLevels` in `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-25: Selecting an element puts the others at 50% opacity, not the Divs around it; the Div it is moved over
  returns to full (`focusLanding` in `admin-station-template-canvas.js` and `.css`, ADR 0043).
- 2026-12-25: A Div keeps its icon and name in the body shell when it holds elements; Preview leaves them
  out (`admin-station-template-preview.css`, ADR 0043).
- 2026-12-25: Only an empty Div's outer 4 pixels drop beside it; the rest drops inside (`landing` in
  `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-25: Text, Image and Icon have no plus, on the canvas or in Layers; only the Main wrapper and a
  Div add, last inside themselves (`holdsTemplateElements`, ADR 0043).
- 2026-12-25: A small square tile with the moved element's icon and name follows the pointer while it is
  dragged on the canvas (`carry` in `admin-station-template-canvas.js` and `.css`, ADR 0043).
- 2026-12-25: The drop point of a dragged element is a thick blue bar inside the edge it lands at
  (`showDrop` in `admin-station-template-canvas.js` and `.css`, ADR 0043).
- 2026-12-24: While an element is dragged on the canvas, the element that receives it has the blue
  outline (`admin-station-template-canvas.js` and `.css`, ADR 0043).
- 2026-12-24: A filled Div's outer edge drops an element beside it (`filledDivEdge` in
  `admin-station-template-canvas.js`, ADR 0043).
- 2026-12-24: The Publish split button's chevron is the darker action blue; Publish stays light
  (`admin-station-template-bar.css`, ADR 0043).
- 2026-12-24: Only the Main wrapper and a Div hold elements; from Text, Image and Icon a new one
  goes right after (`holdsTemplateElements` in `admin-station-template-elements.js`, ADR 0043).
- 2026-12-24: The selected layer's row ends with a pencil that shows the General tab
  (`admin-station-template-layers.js` and `.css`, ADR 0044).
- 2026-12-24: A new element becomes the selected one, added on the canvas or from Layers
  (`admin-station-template-element-menu.js`, ADR 0043).
- 2026-12-24: Elements are pointed at, selected, added, moved and removed on the canvas:
  `admin-station-template-canvas.js` and `.css`, with the Layers tab's own dropdown and actions. ADR 0043.
- 2026-12-24: The element dropdown shows only its tiles: no Search Input or Browse all while every element is in
  view. It (`admin-station-template-element-menu.js`) and the add, remove and move actions
  (`admin-station-template-elements.js`) are files of their own. ADR 0043.
- 2026-12-24: The top bar and the logo square are dark blue while a template is edited
  (`admin-station-template-bar.css`, `admin-station-template-devices.css`, ADR 0043).
- 2026-12-24: Publish is a split button: it acts at once, its chevron opens the menu without
  Publish (`admin-station-template-bar.js` and `.css`, ADR 0043).
- 2026-12-24: Added and removed elements, and an added element's settings, count as changes for
  Publish, Save, Undo and Discard (`admin-station-template-history.js`, ADR 0043).
- 2026-12-24: Preview, first in the Publish menu, shows the page alone; Edit or Escape goes back
  (`admin-station-template-preview.css`, `admin-station-template-bar.js`, ADR 0043).
- 2026-12-24: The template editor is two columns at every width; at 767px and below the Editor
  comes and goes over the body shell, as the Sidebar (`admin-station-template-editor.css`,
  `admin-station-template-form-editor.js`, ADR 0043).
- 2026-12-24: While a template is edited the frame is flush (no gap, border or radius), the
  canvas is white (grey on Tablet and Mobile), and a blue top bar, spacing 48 tall, holds the devices and Publish (Undo and Cancel are in its menu); the
  Editor has no footer (`admin-station-template-bar.js` and `.css`, ADR 0043).
- 2026-12-24: While the Editor controls a template there is no Modal header; Cancel
  closes the editor (`admin-station-template-editor.css`, ADR 0043).
- 2026-12-23: Fixed: the Modal's handle no longer squeezes the template editor's height;
  Default and Wide change its width only (`admin-station-template-editor.css`, ADR 0043).
- 2026-12-23: The body shell has no padding while a template is edited; the build shell
  meets its edges (`admin-station-template-editor.css`, ADR 0043).
- 2026-12-23: The Editor heading's On / Off switch is replaced by a device switcher after
  Elementor's: a Desktop circle at the heading row's right corner that opens Tablet and Mobile
  (`admin-station-template-devices.js` and `.css`, ADR 0043). The build shell takes
  the chosen device's width from the Foundation's Break Points.
- 2026-12-22: While a template is edited the Modal takes the main Header's room; the logo
  square stays on top of the Sidebar (`admin-station-template-editor.css`, ADR 0043).
- 2026-12-22: Fixed: added layers show their three dots again; the rule that hides the
  Modal header's three dots while editing covers the header only (ADR 0043).

- 2026-12-22: Side by side, the Modal header's x keeps the header's spacing 16
  inset, the same as its start and as in one column (ADR 0043).

- 2026-12-22: The build shell stretches across the body shell at every width, up to the
  Content Width (`--wex-layout-max-wide`), centred past it (ADR 0043).

- 2026-12-10: The Editor's corner x is gone; while editing, the Modal header shows a
  box-less x in place of its three dots (ADR 0043).

- 2026-12-10: Added layers show the three dots menu by default; the Main wrapper keeps
  its plus (ADR 0044).

- 2026-12-10: Opening a layer's dropdown brings its row to the top of the Editor's
  scroll, the dropdown below in the Layers flow (ADR 0044).

- 2026-12-10: The element dropdown and three dots menus open upward when there is no room
  below (ADR 0044).

- 2026-12-10: Layer rows go compact one by one, only when their own content does not fit
  (ADR 0044).

- 2026-12-27: A compact layer row keeps its name; only the body shell has no names
  (ADR 0044).

- 2026-12-10: Two columns, the Editor's least width is the narrowest at which its rows
  fit; dragged below it, it collapses (ADR 0044).

- 2026-12-10: Two columns narrowed, layer rows show chevron and icon only, with plus and
  trash in a three dots menu (ADR 0044).

- 2026-12-10: The Editor heading name shortens before the On / Off switch as the Editor
  narrows (ADR 0044).

- 2026-12-10: Two columns, the Editor handle drags the Editor's width, up to its set
  width, never wider (ADR 0044).

- 2026-12-10: One column, the Editor handle drags; the Editor stops at any height up
  to its content, never taller (ADR 0044).

- 2026-12-10: An Editor collapse handle (the Modal handle's pill) on the Editor's top
  in one column and its start line in two; collapsed, only the handle shows (ADR 0044).

- 2026-12-10: Stacked, the dropdown's element tiles run four across (ADR 0044).

- 2026-12-10: Stacked, the template Editor and its footer are one fit-content module
  docked at the Modal's bottom; the design scrolls above it (ADR 0044).

- 2026-12-10: Stacked, the template Editor fits its content (growing with the dropdown)
  and its footer is always at the Drawer's bottom (ADR 0044).

- 2026-12-10: A click on a layer row opens or closes its tree and selects it (ADR 0044).

- 2026-12-10: Stacked, a line across the Drawer separates the template Editor from
  the build shell, with spacing 16 above its content (ADR 0044).

- 2026-12-10: Stacked, the template Editor content sits at the Drawer body inset
  (spacing 16), its tab track, Layers lines and footer line run full width, and the
  footer sits at the bottom of the Drawer (ADR 0044).

- 2026-12-10: Stacked (tablet and below) the Layers plus dropdown sits in the
  Editor's flow, so the Editor footer stays below it instead of covering it (ADR 0044).

- 2026-12-10: The dropdown's element tiles are squares that fill their three columns
  (ADR 0045 amended).

- 2026-12-09: The Image and Icon element glyphs moved into the system icon
  registry (`photo`, `star`); no inline SVG remains in the template files.

- 2026-12-09: The first element is named Div, not Div/section.

- 2026-12-09: The Layers plus dropdown follows the reference: a Search Input that
  filters, Div, Text, Image and Icon as icon-over-label tiles in three
  columns, and an unconnected Browse all (ADR 0044). The tiles and Browse all use the
  Action Button Editor mode (ADR 0045).

- 2026-12-09: The Header section, Editor tabs, accordions and Main wrapper layers
  share spacing 24 left and right; the Editor Layers inline padding token is spacing
  24 (ADR 0044).

- 2026-12-09: Layer actions are borderless icon only buttons: a plus on every layer opens
  the element dropdown under its row (no Add New rows), added layers also have a
  trash can, the Main wrapper none. The dropdown is full width, square, with its
  text on the Editor's content line (ADR 0044).

- 2026-12-08: The Main wrapper shell's `--wex-space-64` minimum height is
  restored; added elements still have none (ADR 0044).

- 2026-12-08: The Modal's Header label prints the open template's kind
  (Templates otherwise) (ADR 0043).

- 2026-12-08: Full-width layer dividers, content-only indentation, per-type
  glyphs, X deletion except Main wrapper, and empty element frames in the body
  shell. Selection/deletion follows the actual Header hierarchy (ADR 0044).

- 2026-12-08: Expanded empty Header layers offer + Add New, opening the existing
  dropdown for Div, Text, Image and Icon. Selection inserts an empty
  element under that parent; the tree reflects nested local elements (ADR 0044).

- 2026-12-08: Dedicated Editor Layers navigator rows replace the body tab
  styling: square, divided, full-width accent selection, disclosure column and
  element icon (ADR 0044). Header still has only its empty Main wrapper.

- 2026-12-08: Header Editor opens on Layers, before General and Global, with
  its actual Main wrapper selected. Refine Header only; other parts and page
  editing are deferred (ADR 0043).

- 2026-12-08: Removed the template body shell's radius at Owner direction;
  the selected outline has square corners and no body edit icon (ADR 0043).

- 2026-12-08: The selected shell (the Header's) shows the blue outline, drawn
  with the direct admin UI outer-ring tokens as the colour picker's ring
  (ADR 0043).

- 2026-12-07: Options menu Add New: a select of every kind and Create, opening
  a fresh blank editor with the template's path; only the Header's holds its
  one shell, every other kind's body shell stays empty. The body shell takes
  no interaction in the editor (ADR 0043).

- 2026-12-07: The Templates modal has no Close in its Header, and Escape, an
  outside click or the handle do not close it; choosing another Sidebar place
  does (`dismiss: false`, a per-requester Modal option; other modals keep
  Close) (ADR 0041, 0043).

- 2026-12-07: Site → Templates opens the existing modal directly. The former
  page body and its three module shells and rows/cards are removed; closing
  returns focus to Templates above an empty page body (ADR 0043).

- 2026-12-06: A card opens its kind's own standalone Editor
  (`admin-station-template-form-editor.js`), built beside the locked service
  Editor and never importing it: the Form Editor style only (no content editor),
  the build shell is the one field (On / Off, Layout, Undo, Discard, Cancel, x).
  The editor and its frames use WEX root tokens only (ADR 0043).
- 2026-12-06: Template Parts' Add New opens the template editor in the Modal
  Editor (Full mode), on the service Drawer's Full frame: the three sections in
  the navigation, each kind's wireframe card under its section. Cards are not
  connected (ADR 0043).
- 2026-12-06: Site → Templates added between Foundation and Pages, with three
  modules: Template Parts, Page Templates and Section Templates. Rows are
  unconnected (ADR 0043).

## Purpose and scope

Navigates Site → Templates to its modal, sections, wireframe cards and standalone
Editor. A host stores templates through `templateAdapter` (ADR 0047).

## Governing authority

- [ADR 0043: Admin Templates workspace](../decisions/0043-admin-templates-workspace.md)
- [ADR 0049: Reusable compositions](../decisions/0049-wex-reusable-compositions.md) (first step built)
- [ADR 0028: Admin Body and Drawer shell](../decisions/0028-admin-body-and-drawer-shell-authority.md)

## Source and checks

- `apps/web-runtime/src/admin-station-navigation.js`: Sidebar inputs and the page request.
- `apps/web-runtime/src/admin-station-templates.js`: the groups and direct modal entry, clearing the page body.
- `apps/web-runtime/src/admin-station-module-rows.js` / `.css`: the name and edit
  rows and the row of three modules, shared with [Foundation](admin-foundation.md).
- `apps/web-runtime/src/admin-station-overview.js`: `createOverviewFrame`, the module frame.
- `apps/web-runtime/src/admin-station-products.css`: the page wrapper rules.
- `apps/web-runtime/src/admin-station-template-editor.js` / `.css`: the template
  editor, its sections and cards; `admin-station-template-wireframes.js`, the
  wireframes.
- `admin-station-template-layers.js` / `.css`: Header's Layers tree;
  `packages/wex/src/foundations/editor-layers.css`: Editor Layers tokens.
- `apps/web-runtime/src/admin-station-product-sections.js`: `createSectionNav` and
  `createSectionHead`, shared with the service Drawer.
- `apps/web-runtime/src/admin-station-modal-editor.js`: `layout: 'sections'` marks the
  Modal as the Drawer's Full frame; the shared rules are in
  `admin-station-drawer-full.css`, `admin-station-add-new-sections.css` and
  `packages/wex/src/foundations/drawer-body.css`, `drawer-sidebar.css`.
- `apps/web-runtime/test/admin-station-templates.test.mjs`,
  `admin-station-sidebar.test.mjs` and `admin-station-foundation.test.mjs`.

## Related documents

- [Admin Foundation page](admin-foundation.md)
- [Admin Shell](admin-shell.md)
