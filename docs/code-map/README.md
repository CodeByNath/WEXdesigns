# Code Map

Code Map is maintained navigation evidence for demonstrated repository subjects. It helps an agent find the governing authority, current implementation, focused verification, dependency boundary, and safe change route without becoming a second specification.

## Operating order

For a demonstrated subject, open its map before opening a large authority or
implementation file. Read the map's current verification and newest work first,
then follow its links to the governing authority and source. The map is an
operating aid; current source and its governing authority always win.

## Subject-map format

Each subject map contains:

- purpose and scope;
- `Last visited`, `Last updated`, and verified branch/ref or commit/SHA for
  paths and boundaries;
- newest related work first;
- links to relevant Foundation, architecture, and accepted ADRs;
- actual source and focused test/check locations;
- dependency path and boundary;
- safe change routing; and
- related documents.

Maps link to source and authority; they do not restate contracts, tokens, APIs, or test assertions.

## Freshness

Create a subject map only for a demonstrated repository area. The owner changing a mapped subject updates its map when paths, dependency boundaries, governing authority, or safe routing changes, and refreshes its verification metadata after checking the linked implementation. Review or maintenance work may correct or defer a stale map through normal work control.

If source moves or a map becomes stale, source and governing authority win. Correct the map through authorised work; a Code Map entry is navigation evidence, not an independent architecture authority.

## Subjects

- [Colour](colour.md)
- [Typography and font delivery](typography-font-delivery.md)
- [Global Tokens / Typography DNA](global-tokens.md) — navigation to the
  accepted Typography-aligned Global Tokens authority.
- [Global Components Catalogue](global-components.md) — navigation to the
  shared-component catalogue entrypoint and its registration boundary.
- [Component Manager](component-manager.md) — navigation to the isolated
  shared-component validation sandbox.
- [Header Shell and Logo Component](header-component.md) — navigation to the
  Admin Station shell and its first reusable child component.
- [Admin Shell](admin-shell.md) — navigation to the Admin Station runtime
  layout.
- [Admin Foundation page](admin-foundation.md) — navigation to Site → Foundation.
- [Admin Templates page](admin-templates.md) — navigation to Site → Templates.
- [Drawer section editors](drawer-section-editors.md) — Overview and Pricing
  editors, repeater and currency fields, next-section route.
- [Form configuration](form-configuration.md) — Form Editor / Renderer
  configuration schema and host storage adapter contract.
- [Drawer product preview](admin-drawer-product-preview.md) — current combo and
  Single sections, content provenance, styling audit and released preview evidence.
- [Deployment](deployment.md) — the WEX Shell, the package that puts WEX on a
  website, its installer and the reference host.
- [Media library](media-library.md) — a business's files: the library on its
  website, Site → Media and the picker.
- [Identity Station](identity-station.md) — navigation to the WEX UI
  allocation Authority runtime and durable ledger boundary.
- [Actions and interaction](interaction-focus.md)
- [Button system](button-system.md) — first demonstrated subject map.
- [Spacing](spacing.md)
- [Layout](layout.md)
- [Sizing and tier system](sizing-tier-system.md)
