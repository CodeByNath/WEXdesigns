# Admin Foundation page

## Current operating status

- Last visited / updated: 2026-12-01.
- Verified source: `main` after `aeac3adfaff486e20d2886a458f3699b394ead4b`.
- Registration: application/runtime page, not a Shared UI component.

### Recent work (newest first)

- 2026-12-01: The swatch groups have no inner border or padding; the cards sit
  directly in their module (ADR 0042).
- 2026-12-01: Foundation is the landing page for now, in place of All Services
  (`admin-station-navigation.js`). The Sidebar Add New is bound at startup
  (`bindSidebarAddNew`, `admin-station-products.js`).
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
- `apps/web-runtime/src/admin-station-foundation.js` / `.css`: Colours and Status modules and swatches.
- `apps/web-runtime/src/admin-station-overview.js`: `createOverviewFrame`, the module
  frame shared with Overview; page layout rules are in `admin-station-products.css`.
- `apps/web-runtime/src/admin-station-colour-picker.js` / `.css` and
  `admin-station-colour-math.js`: the picker and colour conversions.
- `apps/web-runtime/src/admin-station-modal-editor.js` / `.css`: the Modal Editor
  shell, its modes and footer action order.
- `apps/web-runtime/src/admin-station-colour-editor.js` / `.css`: the colour block and
  the one-column editor and its presets.
- `apps/web-runtime/src/admin-station-foundation-profile.js`: changed colours, undo
  steps and the host `foundationProfileAdapter` (load, save, publish).
- `packages/schemas/src/forms/foundation-profile.schema.ts`: the record contract.
- `apps/web-runtime/studio-host/foundation-profile-test-adapter.js`: fixture storage;
  `?foundationStorage=fail` or `=off`.
- `apps/web-runtime/test/admin-station-foundation.test.mjs`,
  `admin-station-foundation-profile.test.mjs`, `admin-station-modal-editor.test.mjs`,
  `admin-station-overview.test.mjs` and
  `packages/schemas/test/foundation-profile.test.mjs`.
- Colour values: `packages/wex/src/foundations/colour.css` and its generated chromatic tokens (read only).

## Related documents

- [Admin Shell](admin-shell.md)
- [Colour](colour.md)
