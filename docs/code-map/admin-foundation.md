# Admin Foundation page

## Current operating status

- Last visited / updated: 2026-12-27.
- Verified source: `main` after `aa2d15657d4bd723f0926e9e69d75bda25345b8a`.
- Registration: application/runtime page, not a Shared UI component.

### Recent work (newest first)

- 2026-12-27: The twelve sizes, Paddings and Gaps open their settings in the Modal Editor (ADR 0050):
  `admin-station-foundation-settings.js` / `.css`. What they come to on a device: `admin-station-foundation-values.js`, read by the
  template editor (`admin-station-template-colours.js`) and the website (`renderBusinessFoundation`; sent with Publish to a host with `website()`, ADR 0051). Break Points moved to
  `admin-station-break-points.js`. Content Width, Border and the typeface are still unconnected.
- 2026-12-27: Profile version 2 with `settings`, the contract only (ADR 0050): `foundation-profile.schema.ts`, the targets in
  `packages/wex/src/registrations/elements.mjs` (`foundation`), kept as read by `admin-station-foundation-profile.js`. For the host:
  `docs/integration/qsd-foundation-profile-v2.md` and its fixtures.
- 2026-12-06: The name and edit rows and the row of three modules moved to a shared
  module (`admin-station-module-rows`) for Templates; the page looks the same
  (ADR 0043).
- 2026-12-04: Break Points has four cards, two by two, each one px value
  then its device icon (ADR 0042; icons in `admin-station-system-icons.js`).
- 2026-12-04: Layout prints 1440px under Content Width, to read only;
  Paddings, Gaps, Border and Break Points stay plain rows, with a divider
  between Border and Break Points (ADR 0042).
- 2026-12-02: Layout lists Content Width, Paddings, Gaps, Border and Break
  Points as rows with unconnected edit buttons (ADR 0042).
- 2026-12-02: Typography (IBM Plex Sans, Headings) and Navigations (renamed
  from Buttons: Navigation rows, then Body) are modules in the row with
  Layout. Edit buttons are not connected yet
  (ADR 0042).
- 2026-12-02: A row of Typography, Buttons and Layout modules, title and plus
  menu only, below the colour modules (ADR 0042).
- 2026-12-01: The colour editor follows the Drawer: left mode handle, Cancel,
  Undo,
  Publish/Save/Discard, header menu for Reset or Remove, and the Drawer's place
  beside the Sidebar (ADR 0041).
- 2026-12-01: Foundation is the landing page for now, in place of All Services
  (`admin-station-navigation.js`). The Sidebar Add New is bound at startup
  (`bindSidebarAddNew`, `admin-station-products.js`).
- 2026-12-01: An added swatch can be removed from its editor; the removal is
  written at once (ADR 0040).
- 2026-12-01: Modules are Base colours and System colours. Add New creates a named
  swatch (profile `custom`), listed under a divider and its own label
  (ADR 0040, 0042).
- 2026-12-01: The swatch groups have no inner border or padding; the cards sit
  directly in their module (ADR 0042).
- 2026-12-01: Below 768px no eyedropper is shown; its button covers the card, so the
  whole card opens the editor and the name is centred (ADR 0040).
- 2026-12-01: Colours and Status modules side by side, content wrapper (since removed)
  and one card per colour; the divider is gone (ADR 0042).
- 2026-12-01: The colour editor is one column with business-palette Presets; the
  preview column is gone.
- 2026-12-01: A colour opens in the Admin Modal Editor (ADR 0041) with picker and
  preview; footer Undo, Publish, Save, Reset replace save on close.
- 2026-11-30: HEX in each block, per-colour picker with Undo and Reset, business
  Foundation profile (ADR 0040).
- 2026-11-30: Colours module with Accent/neutral and status swatch groups.
- 2026-11-30: Site lists Foundation before Pages (`admin-station-navigation.js`).

## Purpose and scope

Navigates the Admin Station page under Site → Foundation.

## Governing authority

- [ADR 0028: Admin Body and Drawer shell](../decisions/0028-admin-body-and-drawer-shell-authority.md)
- [ADR 0040: WEX Foundation profile contract](../decisions/0040-wex-foundation-profile-contract.md)
- [ADR 0041: Admin Modal Editor shell](../decisions/0041-admin-modal-editor-shell.md)
- [ADR 0042: Admin Foundation colour modules](../decisions/0042-admin-foundation-colour-modules.md)

## Source and checks

- `apps/web-runtime/src/admin-station-navigation.js`: Sidebar inputs and the page request.
- `apps/web-runtime/test/admin-station-sidebar.test.mjs`: Sidebar order.
- `apps/web-runtime/src/admin-station-foundation.js` / `.css`: Base colours and System colours modules, swatches and added swatches; the
  Typography, Navigations and Layout frames.
- `apps/web-runtime/src/admin-station-module-rows.js` / `.css`: the name and edit
  rows and the row of three modules, shared with [Templates](admin-templates.md).
- `apps/web-runtime/src/admin-station-overview.js`: `createOverviewFrame`, the module
  frame shared with Overview; page layout rules are in `admin-station-products.css`.
- `apps/web-runtime/src/admin-station-colour-picker.js` / `.css` and
  `admin-station-colour-math.js`: the picker and colour conversions.
- `apps/web-runtime/src/admin-station-modal-editor.js` / `.css`: the Modal Editor
  shell, its modes and footer action order.
- `apps/web-runtime/src/admin-station-mode-handle.js`: the mode handle behaviour
  shared with the Drawer.
- `apps/web-runtime/src/admin-station-colour-editor.js` / `.css`: the colour block and
  the one-column editor and its presets.
- `apps/web-runtime/src/admin-station-foundation-profile.js`: changed colours, added
  swatches and settings by target, undo steps and the host `foundationProfileAdapter` (load, save, publish).
- `apps/web-runtime/src/admin-station-foundation-settings.js` / `.css` and
  `admin-station-foundation-values.js`: the settings' editor and what they come to.
- `packages/schemas/src/forms/foundation-profile.schema.ts`: the record contract.
- `apps/web-runtime/studio-host/foundation-profile-test-adapter.js`: fixture storage;
  `?foundationStorage=fail` or `=off`.
- `apps/web-runtime/test/admin-station-foundation.test.mjs`,
  `admin-station-foundation-profile.test.mjs`, `admin-station-foundation-settings.test.mjs`, `admin-station-modal-editor.test.mjs`,
  `admin-station-overview.test.mjs` and
  `packages/schemas/test/foundation-profile.test.mjs`.
- Colour values: `packages/wex/src/foundations/colour.css` and its generated chromatic tokens (read only).

## Related documents

- [Admin Shell](admin-shell.md)
- [Colour](colour.md)
