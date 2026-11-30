# Admin Foundation page

## Current operating status

- Last visited / updated: 2026-11-30.
- Verified source: `main` after `5927dfc5f635847c0599027cb06f80cac9ac9660`.
- Registration: application/runtime page, not a Shared UI component.

### Recent work (newest first)

- 2026-11-30: Colours module with Accent/neutral and status swatch groups.
- 2026-11-30: Site lists Foundation before Pages (`admin-station-navigation.js`).

## Purpose and scope

Navigates the Admin Station page under Site → Foundation.

## Governing authority

- [ADR 0028: Admin Body and Drawer shell](../decisions/0028-admin-body-and-drawer-shell-authority.md)

## Source and checks

- `apps/web-runtime/src/admin-station-navigation.js`: Sidebar inputs and the page request.
- `apps/web-runtime/test/admin-station-sidebar.test.mjs`: Sidebar order.
- `apps/web-runtime/src/admin-station-foundation.js` / `.css`: Colours module and swatches.
- `apps/web-runtime/src/admin-station-overview.js`: `createOverviewFrame`, the module
  frame shared with Overview; page layout rules are in `admin-station-products.css`.
- `apps/web-runtime/test/admin-station-foundation.test.mjs` and `admin-station-overview.test.mjs`.
- Colour values: `packages/wex/src/foundations/colour.css` and its generated chromatic tokens (read only).

## Related documents

- [Admin Shell](admin-shell.md)
- [Colour](colour.md)
