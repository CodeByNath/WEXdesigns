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
The layer's left and right padding uses spacing 24 (Owner-directed,
9 December 2026, superseding the earlier 24 left and 16 right): the Header section,
the Editor tabs, the General and Global accordions and the Main wrapper layers all
share spacing 24 on both sides, so the Header toggle, the last tab and the layer
actions end on one line, without adding the Toggle track padding.
Surface and dividers use existing primary background and subtle border. Owner-directed removal of
the blue selection fill uses the neutral Editor selected background.
Owner-directed selected text uses `--wex-color-text-accent`, keeping the
background subtle and neutral.
Other root values are unchanged.

Every layer, the Main wrapper included, has the three dots menu (Owner-directed, 26 December 2026). Its actions, several Main
wrappers, choosing a place by a click and dragging a layer are [ADR 0049](0049-wex-reusable-compositions.md).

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
Div, Text, Image and Icon. Choosing one adds an empty local DOM element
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
parent offers Add New again. Div, Text, Image and Icon have distinct
glyphs, all from the system icon registry (`photo` and `star` added there,
9 December 2026, replacing inline SVG in the template file).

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

Owner-directed (9 December 2026), superseding the Add New rows above: layer
actions are borderless icon only buttons (the neutral grey of the Foundation rows and Modal icon buttons) at the row's end. Every layer, the Main wrapper
included, has a plus that opens the existing element dropdown (Div,
Text, Image, Icon) straight under that layer's own row and adds the chosen
element under it; there are no + Add New rows. Added layers also have a trash can
(replacing the X) that deletes the layer and its descendants; the Main wrapper has
none because it is the default and cannot be deleted. The dropdown spans the full
width of the Editor at any depth, with square corners like the Layers rows so it
reads as part of the Editor. Owner-directed (9 December 2026), it follows the
supplied reference: a Search Input (Small) on top, icon first then the text like every
WEX search input, that filters the elements, the
elements as icon-over-label tiles in three columns (borderless, Action Button
Editor mode stacked, ADR 0045), and a primary Browse all button at the bottom
(Action Button Editor mode stretched), not connected yet because there is nothing
further to browse. Search, tiles and Browse
all sit on the Editor's content line (spacing 24 both sides, less the menu border),
with spacing 24 above, below and between them like the Editor's fields.
The search field takes focus on opening, and Escape, arrows and an outside click
behave as before.
Stacked (tablet and below, Drawer width under 840), the dropdown sits in the
Editor's flow instead of floating, so the Editor grows to hold it and the Editor
footer stays below it (Owner-directed, 10 December 2026: it went under the footer).
Stacked, the template Editor also follows the service Editor stacked: its content
keeps the Drawer body inset (spacing 16) instead of adding the side by side 24, and
the tab track, Layers lines, dropdown and footer line run the full width of the
Drawer (Owner-directed, 10 December 2026).
The Editor and its footer are one module at the bottom of the Modal, fitting its
content and growing and shrinking with the dropdown; the design takes the room above
and scrolls on its own, so it always shows. Only a module taller than the Modal body
scrolls inside itself.
In the single column Editor the element tiles run four across instead of three.

A collapse handle opens and closes the Editor (Owner-directed, 10 December 2026). It
takes the Modal handle's look unchanged (`drawer-handle.css`, the subtle small Button
pill, reused by class and never edited): lying flat, centred in the spacing 16 under
the Editor's top line in one column; upright, centred on the Editor's start line in
two. Collapsed, the Editor shows the handle alone: in one column a bar at the Modal's
bottom, in two the Editor column closes and the handle stays at the frame's end. A
click opens it again; reopening a template always shows the Editor open.
In one column the handle also drags (Owner-directed, 10 December 2026): the Editor
stops at any height between its collapsed bar and its content, never taller than its
content, scrolling inside with its footer in view. Dragged fully down it collapses;
pulled back to its content it fits its content again. The dragged height is a runtime
measure carried in `--wex-admin-template-editor-block-size`, as the Header results
carry theirs; it is not a design value. In two columns the upright handle drags too
(Owner-directed, 10 December 2026): left or right, the Editor column stops at any width
between closed and its set width (the service Editor's three parts), never wider; dragged
fully right it collapses, pulled back to its set width it takes it again. The width is
carried on the frame in `--wex-admin-template-editor-inline-size`. The Editor has a least
width (Owner-directed, 10 December 2026): the narrowest at which none of its rows (heading,
tabs, layer rows, footer) overflows, found on each grab by trying widths, so nothing overlaps
or wraps. Dragged below it, the Editor is fully collapsed; pulled out from collapsed, it
opens only once it reaches that width.
As the Editor narrows, the heading's name shortens with an ellipsis and never runs under
the On / Off switch, which keeps its size.
Each layer row on its own (amended 10 December 2026: not the whole Editor at once): while
its name, plus and trash can fit on its line it shows them; a row that does not fit keeps
its chevron and icon and hides its name, and its plus and trash can fold into one
three dots button (the template card's Actions button, small subtle Option Button) whose
Dropdown Menu (the Modal header's Edit options list) offers Add New and Delete; the Main
wrapper offers Add New only. Each item presses the action it stands for. Amended
10 December 2026 (Owner-directed): every added layer shows the three dots menu by default,
not its plus and trash can; the Main wrapper keeps its plus, and shows the three dots only
when it does not fit. Amended 27 December 2026 (Owner-directed): a row that does not fit
keeps its name too, cut short only where it has to be; only the body shell has no names.
A name never wraps;
rows are fitted again whenever the Editor's width or its layers change.
The three dots menus open where the room is (Owner-directed, 10 December 2026): below
their button, or above it when they do not fit before the Editor footer or the window's
bottom and there is more room above. The element dropdown sits in the Layers flow at every
width (amended 10 December 2026: opened upward it was covered by the tabs): opening it
brings its layer's row to the top of the Editor's scrolling area, just under the tabs,
and the dropdown opens below it, the rows beneath moving down, so the row and the
dropdown are always in view. In one column the Editor, fitting its content, stops at the
Modal body's height and scrolls inside with its footer in view.
A line across the Drawer separates it from the build shell, with spacing 16 above
the Editor's content, as the service Editor stacked.

A click on a layer row opens or closes its tree and selects that layer
(Owner-directed, 10 December 2026); the chevron and the arrow keys behave as before.

The selected layer's row, the Main wrapper's included, ends with a pencil icon button after
its plus or three dots (Owner-directed, 24 December 2026). It shows the layer's settings,
the General tab, and stays when the row is compact.

Owner-directed (9 December 2026): the first element's name is Div (the words
"section" removed), in the dropdown tile and as the layer name.

## Evidence

- Consumer: `admin-station-template-layers.js` and `.css`.
- Token reference verification: `editor-layers-foundation.test.mjs`.
- Existing Templates and service-layout lock checks remain required.

25 December 2026 (Owner-directed), superseding "every layer has a plus" above: only the Main wrapper and a Div add
elements. Text, Image and Icon layers have no plus and no Add New; their three dots menu holds Delete (ADR 0043).
A filled Div also keeps its icon and name in the body shell, superseding the placeholder that hid and was restored.
