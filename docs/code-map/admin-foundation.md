# Admin Foundation page

## Current operating status

- Last visited / updated: 2026-12-01.
- Verified source: `main` after `5927dfc5f635847c0599027cb06f80cac9ac9660`.
- Registration: application/runtime page, not a Shared UI component.

### Recent work (newest first)

- 2026-12-01: Admin Modal Editor shell with Default, Wide and Full width (ADR 0041).
- 2026-11-30: Colours module with Accent/neutral and status swatch groups.
- 2026-11-30: Site lists Foundation before Pages (`admin-station-navigation.js`).

## Purpose and scope

Navigates the Admin Station page under Site → Foundation.

## Governing authority

- [ADR 0028: Admin Body and Drawer shell](../decisions/0028-admin-body-and-drawer-shell-authority.md)
- [ADR 0041: Admin Modal Editor shell](../decisions/0041-admin-modal-editor-shell.md)

## Source and checks

- `apps/web-runtime/src/admin-station-navigation.js`: Sidebar inputs and the page request.
- `apps/web-runtime/test/admin-station-sidebar.test.mjs`: Sidebar order.
- `apps/web-runtime/src/admin-station-foundation.js` / `.css`: Colours module and swatches.
- `apps/web-runtime/src/admin-station-overview.js`: `createOverviewFrame`, the module
  frame shared with Overview; page layout rules are in `admin-station-products.css`.
- `apps/web-runtime/test/admin-station-foundation.test.mjs` and `admin-station-overview.test.mjs`.
- `apps/web-runtime/src/admin-station-modal-editor.js` / `.css`: the Modal Editor
  shell, its modes and footer action order; `admin-station-modal-editor.test.mjs`.
- Colour values: `packages/wex/src/foundations/colour.css` and its generated chromatic tokens (read only).

## Related documents

- [Admin Shell](admin-shell.md)
- [Colour](colour.md)
