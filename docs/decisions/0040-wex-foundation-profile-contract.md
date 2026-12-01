# 0040: WEX Foundation Profile Contract

## Status

Accepted — Owner-directed Foundation colour work, 30 November 2026. Scope is the
Foundation page's colours only.

## Context

A business website will be built under Site and will use the WEX system: root
tokens, global tokens and design rules. The Owner asked for the Foundation page
to let a business change those colours "from the middle", saved as the
business's own foundation profile, without touching the WEX root foundation or
the Studio.

## Decision

1. **A profile records changes only.** `wex-foundation-profile@1` in
   `@weerax/schemas` holds `colours`: the changed root colours by name
   (`accent` maps to `--wex-color-accent`), as lowercase `#rrggbb`. An absent
   colour is the WEX value.
2. **Upstream is never written.** No token file or Studio style changes. Only
   the Foundation swatch shows the business value. Applying the profile to a
   business website is later work and is not defined here.
3. **Host adapter.** `foundationProfileAdapter` in the Studio host options:
   `load()` → `{ profile, published }`, and `save(profile)` and
   `publish(profile)` → `{ persisted: true, revision }`, already scoped by the
   host to one business. WEX stores nothing itself. Without an adapter, changes
   last until the page reloads and Publish is not offered.
4. **Each colour is a record.** Save and Publish write only that colour over
   what the host last confirmed; Publish saves it first. Nothing is saved on
   close. A profile that could not be read is never overwritten.
5. **Undo, Discard and Reset, per colour.** Undo goes back one change of that
   record. Discard reverts the session, back to what was last saved. Reset, in
   the editor's header menu, returns the WEX value and can itself be undone. Undo
   steps are not persisted.
6. **Editor.** A colour opens in the Admin Modal Editor
   ([0041](0041-admin-modal-editor-shell.md)), in one column: colour area, hue
   bar, a HEX field (HEX only, no mode menu) with screen eyedropper where the
   browser offers one and copy, then Presets. The presets are the 18 business
   colours as they stand when the editor opens. No opacity: a colour stays
   solid. It is application UI, not a registered Global Component. No inline
   CSS: chosen colours are SVG attributes.

7. **Small screens** (below 768px). No eyedropper is shown: its button covers
   the whole card, so a tap anywhere opens the editor and keyboard and screen
   reader access stay. Larger screens show it and open from it only.

8. **Added swatches** (Owner-directed, 1 December 2026). A module's Add New
   opens the same editor with a required Name field above the picker. The
   profile records them in `custom`: `{ id, group: base | system, name, value }`,
   absent when there are none, so earlier profiles stay valid. A swatch starts
   from its module's first colour and exists once it has a name. Each is its own
   record with the same Undo, Discard, Save and Publish; an emptied name is not saved.
   It maps to no root token, so it has no Reset.
9. **Remove** (Owner-directed, 1 December 2026). An added swatch's editor lists
   Remove in its header menu; root colours do not have it. Remove writes at once,
   to the published profile and then the saved one, and closes the editor; it
   cannot be undone. A rejected write keeps the swatch and the editor open.

## Not decided

Reordering added swatches. A product name for this area, names or links that expose the profile to
components, deriving tones from a changed base colour, what a published profile
changes on a website, versioning, and any visible save status.
