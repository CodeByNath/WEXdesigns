# 0045: WEX Action Button Editor Mode

## Status

Accepted — Owner-directed direct UI session, 9 December 2026. The Owner asked
for an icon and label action built from the Editor heading's tokens, then
asked for an Editor-based mode instead of a new family.

## Decision

Add an Editor mode to the Action Button family, in
`packages/wex/src/foundations/action-button-editor.css`. It carries five
tokens, `--wex-action-button-editor-*`, each a `var()` of an existing token and
no new value:

- target size: the Small Button target size;
- icon size: the Small Button icon size, the same as every Editor row, plus and
  search icon (amended 9 December 2026, replacing the heading's 16);
- gap: spacing 8, the Editor's gap;
- padding inline: the Button padding;
- stacked size: spacing 64, the side of a stacked tile (Owner-directed,
  9 December 2026: the icon and label button is a square).

The label keeps the Small Button type, Navigation Small semibold, which is the
heading's text style. The consumer selects the ordinary Button tone (tiles
borderless, Browse all primary); the mode supplies geometry only, so every
state stays the Button's.

Classes: `.wex-action-button-editor` (icon beside label),
`.wex-action-button-editor--stacked` (icon above label, centred) and
`.wex-action-button-editor--stretched` (fills the row). No Global Component is
registered.

## Consumer

The Header Editor's Layers plus dropdown (ADR 0044): the element tiles
(borderless, stacked) and Browse all (primary, stretched).

## Evidence

- `packages/wex/src/foundations/action-button-editor.css`
- `packages/wex/test/action-button-editor-foundation.test.mjs`
- `apps/web-runtime/src/admin-station-template-layers.js` and `.css`
