# 0044: Editor Layers presentation

## Status

Accepted — Owner-directed reference and explicit token/mode authorisation,
8 December 2026.

## Decision

The Header Editor's Layers body is a navigator tree, following the supplied
reference: square rows separated by fine lines, a disclosure column followed
by the element icon and label, and a full-width accent selected row. It has no
Toggle track, rounded tab surface or tab shadow.

The dedicated `--wex-editor-layers-*` tokens in
`packages/wex/src/foundations/editor-layers.css` reference existing Editor mode
typography, icons, block/inline padding and focus values. Owner-directed row
minimum height is 56px, superseding 44px. Under the Owner's explicit permission
to create required tokens and subsequent exact 56px instruction, dedicated root
geometry `--wex-size-editor-layer-row: 56px` is registered in
`editor-geometry.css`; Layers target size references it. The general three-tier
scale is unchanged.
Row gap uses spacing 8; nesting indent uses the Editor icon size.
The layer's left padding uses spacing 24,
matching the Header's content inset; the first Editor tab also starts at that
inset without adding the Toggle track padding.
Surface and dividers use existing primary background and subtle border. Owner-directed removal of
the blue selection fill uses the neutral Editor selected background.
Owner-directed selected text uses `--wex-color-text-accent`, keeping the
background subtle and neutral.
Other root values are unchanged.

The template editor imports these tokens and its own Layers consumer styles.
The token family defines presentation only, not a Global Component or template
data schema. Existing Editor property controllers and the service Drawer do
not change.

## Current bounded implementation

Refine Header only. It has one empty Main wrapper, selected on opening and
identified by its field ID. Owner-directed: every layer has a left chevron,
including the empty wrapper. It opens expanded by default; the chevron toggles
open/collapsed, and clicking the row opens it. Left collapses; Right, Enter and
Space open it from the keyboard. The empty wrapper's child group has no content.
Owner-directed insertion: an expanded layer without child elements shows a
temporary child row, + Add New. Its existing WEX Dropdown Menu lists
Div/section, Text, Image and Icon. Choosing one adds an empty local DOM element
under that exact parent and replaces the temporary row with its real layer.
The new empty layer offers its own Add New row. All layers start expanded;
selecting a layer loads its Editor controls and reveals its ancestor path.
The Header tree reflects actual inserted elements, not reference-image sample
content. Values, image upload, icon selection, template persistence and other
template parts remain deferred.

Owner-directed refinements: nested rows and their dividers stay full width;
only the row's contents indent per level. Each inserted element has an X that
removes it and its descendants from the tree and body. Main wrapper has no
delete action. Deleting the selected element selects its parent; an emptied
parent offers Add New again. Div/section, Text, Image and Icon have distinct
glyphs; the existing locked service icon registry is untouched.

Inserted elements appear as empty placeholders in the body shell. Their type
label and glyph identify the empty element. Inserting a child hides its parent's
empty placeholder; deleting the last child restores it. No sample elements are
created on opening.

Owner-directed canvas guides: unselected elements and Main wrapper use a
subtle dashed inset outline with existing border width and colour tokens.
These guides occupy no layout space. Selection uses only the
existing blue focus outline and ring width, drawn inside the selected element.
It adds no padding, border width, minimum height or typography changes.
Inserted elements have no forced height, minimum height, padding or spacing.
Those values will come from the Editor controls. Owner-directed amendment
(8 December 2026): the Main wrapper shell is restored to its earlier minimum
height, `--wex-space-64`, so it shows before anything is added; it still has no
padding or spacing.
Selecting a descendant removes the wrapper selection.

## Evidence

- Consumer: `admin-station-template-layers.js` and `.css`.
- Token reference verification: `editor-layers-foundation.test.mjs`.
- Existing Templates and service-layout lock checks remain required.
