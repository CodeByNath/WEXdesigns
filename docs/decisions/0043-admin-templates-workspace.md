# 0043: Admin Templates Workspace

## Status

Accepted — Owner-directed from preview, 6 December 2026.

## Context

The Site group listed Foundation and Pages. The Owner's plan is Foundation →
Templates → Pages: Foundation defines the site's visual values, Templates
defines reusable structures, and Pages holds actual pages that use them. The
Owner asked for the menu entry and its subdivisions first, to test the plan
before anything inside them is built.

## Decision

1. **Menu.** The Site group lists Foundation, Templates and Pages, in that
   order, as the same leaf tabs. Foundation stays the landing page. The Header
   location label and Header search take Templates from the same Sidebar inputs.
2. **Three modules.** Selecting Templates mounts three modules side by side,
   in the Owner's order, each on the shared module frame (title and plus menu)
   with one row for each kind of template:
   - Template Parts: Header, Footer, Sidebar, Navigation.
   - Page Templates: Single Page, Search Results, Archive, 404 Page, Dynamic
     Detail.
   - Section Templates: Hero, Content, Services Grid, Call to Action,
     Testimonials.
3. **Rows.** Each row is a name and an edit button, the Foundation rows'
   design. The row builder and the three-module row moved to one shared module
   (`admin-station-module-rows`), so Foundation and Templates use one
   definition; Foundation's computed layout is unchanged. The modules stack
   below 768px.
4. **Not connected.** The edit buttons and the plus menus' Add New open
   nothing yet. Each name is a kind of template, not a single template. No
   template record, schema, editor, host adapter or persistence is defined, and
   Pages still has no workspace of its own.

5. **Template editor** (Owner-directed, 6 December 2026). Template Parts' plus
   menu Add New opens the template editor in the Admin Modal Editor
   ([0041](0041-admin-modal-editor-shell.md)); the page itself is unchanged and
   the other modules' Add New open nothing yet. The editor is the service
   Drawer's Full frame: the section navigation and the main content shell,
   which stretches from the navigation to the frame's end, past the Drawer's
   content maximum, with the Header actions following it (no connections
   shell and no footer while it only presents; Owner-directed). The navigation holds All
   Templates (selected on opening; every card in one list), then the three
   sections, Template Parts, Page Templates and Section Templates; below an
   840px frame it runs across the top, as in the Drawer. The main content
   shell shows the selected section: its heading with the step count, then one
   card per kind under it, as many columns as fit. A card has its title above a
   line, with the service list item's three dots button and a Remove (trash)
   button at its top end, and a wireframe of that website part, drawn from the Foundation colours
   (White page, Light bands, Light Grey shapes, Dark Grey words), spacing,
   radius and type (`admin-station-template-wireframes.js`). The menu and
   Remove open nothing yet. It opens in
   Full mode (Owner-directed); the handle still narrows it to Wide or Default.
6. **One frame for Drawer and Modal.** The Drawer's Full layout rules
   (`admin-station-drawer-full.css`, `admin-station-add-new-sections.css`,
   `drawer-body.css`, `drawer-sidebar.css`) each carry a matching selector for
   a Modal marked `data-admin-drawer-mode="full"` (its surface, frame and body
   in place of the Drawer's), at the same specificity, so both use one
   definition. The navigation and section heading are shared builders
   (`createSectionNav`, `createSectionHead`). The service Drawer's computed
   layout was compared before and after, in View and Edit: unchanged.
7. **Template editor, standalone** (Owner-directed, 6 December 2026). The
   service Drawer and everything it uses is locked (`AGENTS.md`, test
   `service-layout-lock.test.mjs`): its editor is never edited or shared. The
   template editor is its own Editor (`admin-station-template-form-editor.js`),
   built beside it in the Form Editor style only, never a content editor. A
   card's wireframe opens that kind's editor: the section navigation is
   hidden, the body shell takes its room (no left shell or line) and holds,
   with no heading, the shell the website part is built in. That shell is the
   form's one field, selected on opening; the Editor shell at the frame's end
   (the service Editor's 3-part width, its start line the one divider) holds
   the heading with the On / Off switch, General and Global, Layout (Width,
   Position, Alignment, Row) and Advanced, and the footer (Cancel, Undo,
   Publish / Save / Discard); the x on its top-start corner and Cancel return
   to the cards, as does choosing a section. It draws the same classes; the
   pure toolkit parts (field options, the status switch, the change history,
   the footer's action choices) are used unchanged. The editor and its frames
   take the WEX root tokens only, nothing of the Foundation. Nothing is built
   inside the shell yet; Save and Publish came later (ADR 0047).

8. **Direct navigation entry** (Owner-directed, 7 December 2026). Selecting
   Site → Templates opens the existing Templates modal directly, using that
   navigation button as its trigger and focus return target. The former page
   body, its three module shells and their rows/cards are removed; closing the
   modal leaves the Templates page body empty. The modal's sections, wireframe
   cards and standalone Editor are unchanged. This supersedes the page-module
   entry and Template Parts' Add New entry described above.

9. **Header label names the template** (Owner-directed, 8 December 2026).
   While a template's editor is open, the Modal's Header label prints that
   kind's name (Header, Footer, Single Page, and so on), whether opened from a
   card or Add New. Leaving the editor restores Templates. The Modal itself
   is unchanged; the template editor sets the label text.

Existing spacing tokens and shared rules only. No Global Component is
registered, and no root or Global Token changes.

## Add New and the locked body shell — 7 December 2026

Owner-directed. The Templates modal's options menu (three dots) holds Add New.
It opens, inside the same menu, a select of every kind grouped by its section,
drawn as the Search Input, Small, as the colour editor's HEX field, and a small
neutral Create button under it at the end (Owner-directed). Create opens a fresh blank editor for that kind with the
template's path assigned (`data-admin-template-path`, for example
`template-parts/footer`). Every kind's editor holds one empty Main wrapper, ready to build in, from Add New and
from its card alike (Owner-directed, 26 December 2026, replacing an empty body shell for every kind but the Header):
at the top of the body shell, a new Footer's at the bottom, with the plus for another section in view under it. Leaving the editor discards it,
unless it was saved (ADR 0047).

While an editor is open the body shell takes no interaction: nothing in it can
be clicked, selected, moved or dragged. Everything is controlled from the Editor.

## Selected shell outline — 8 December 2026

The selected shell in the body shell (the Header's) shows the blue outline of
the Global Tokens' focus state. It is drawn with the direct admin UI tokens,
the same as the colour picker's ring: `--wex-outer-ring-width` in
`--wex-outer-ring-color`, drawn inside the frame with a negative ring-width offset. No new token and no
Foundation token; the admin UI keeps its direct tokens until the Owner moves it
to the Foundation tokens.

Owner-directed, 8 December 2026: the template body shell has square corners;
its radius declaration is removed. The selected outline needs no edit icon on
the body element; the standalone Editor remains its control surface.

## Default selection and Layers — 8 December 2026

Owner-directed: the Editor always opens with the default div selected and its
controls loaded. That div is the main wrapper; for a page, it is the first
section's main wrapper. A new editor starts with an empty div selected.
Refine this workflow on Header only before applying it to other template parts
or pages. Other kinds keep their existing empty-body behaviour for now.

The Header Editor initially shows the new Layers tab, before General and
Global: the hierarchy of the actual editable
wrappers. The selected layer is identified in the tree and its ancestor path
is expanded to reveal it. The reference illustrates future pages containing
Headers and other sections; it does not introduce sample sections or content
into an empty template. Page editing and persistence remain future work.
At this stage the Header has one empty main wrapper, so Layers contains that
single selected row, identified by the wrapper's field ID. There are no child
layers to expand yet; no sample descendants are fabricated.

The Layers tree presentation and dedicated Editor token mode follow
[ADR 0044](0044-editor-layers.md). It is not a tab control inside the body.

## Amendment, 10 December 2026: the editor's close

Owner-directed: the round x on the Editor's top corner is removed. While a template is
edited, the Modal header's three dots (Add New, a cards view action) give way to a box-less x,
the Modal's own Close button (small borderless circular icon only), which closes the editor
back to the cards; the cards view keeps its three dots.

## Amendment, 22 December 2026: the build shell's width

Owner-directed: while a template is edited its build shell stretches across the body shell at
every width (its spacing 16 insets were removed on 23 December 2026: the body shell has no
padding); the service editor's content maximum no longer holds it narrower in one column. It
never exceeds the Foundation's Content Width, `--wex-layout-max-wide` (1440px), and is centred
past it. No new token.

Owner-directed, the same day: side by side, the Modal header's x keeps the header's own
spacing 16 inset, the same as its icon at the start and as in one column.

Corrected the same day: hiding the Modal header's three dots while editing applies to the header only. The
layers' three dots menus share its class and had been hidden with it since the 10 December amendment.

## Amendment, 22 December 2026: the main Header while editing

Owner-directed: while a template is edited the Modal stretches up into the main Header's room, whose page title,
Search and actions are hidden. The logo square stays, on top of the Sidebar, which keeps its place. Compact, where no
Sidebar shows, it covers the whole Header. Closing the editor brings the Header back. The cards view and every other
workspace keep it. No new token.

## Amendment, 23 December 2026: the device switcher

Owner-directed, after Elementor's responsive control: the Editor heading's On / Off switch is replaced by separate
round icon buttons at the right corner of the heading row, the selected part's name at the left, with no track. On
Desktop only its pale circle shows; pressing it opens Tablet and Mobile beside it, pressing it while they are open,
whichever is chosen, returns to Desktop alone. While the three are open the chosen one, Desktop included, is a
white icon on the Modal header icon's blue (accent, on accent). Each circle is spacing 24 around a 16 icon, the
heading's edit icon size, with spacing 4 between circles. The template editor has no On / Off; the locked service
Editor keeps its own. Opening a template starts on Desktop, closed. The choice is held in `data-template-device`
and is not a step in the change history. The build shell follows it: Desktop is the Content Width, Tablet and
Mobile their widths in the Foundation's Break Points (1024px and 767px), read from the Foundation's own list. It is
a most width: a narrower body shell still fills. Tried and reverted at Owner request: one joined tab track, and
light blue (accent selected) on the chosen circle. No new token.

Owner-directed, the same day: the Modal's handle changes the template editor's width only. In the Default and Wide
modes it keeps the full height, not those modes' 14 : 11 shape, which had squeezed the body shell in one column.

## Amendment, 24 December 2026: no Modal header while editing

Owner-directed: while the Editor controls a template there is no Modal header (icon, label, x); the body shell and the
Editor start at the frame's top. The Editor's Cancel returns to the cards. A kind not built yet shows no Editor and so
no Cancel; it keeps the header with its x. The cards view is unchanged. Tried first: a spacing 4 stripe. No new token.

## Amendment, 24 December 2026: flush frame, canvas and top bar

Owner-directed. While a template is edited the Modal has no gap, border or radius: the Sidebar, the canvas and the
Editor meet edge to edge, a thin line between them. It is always the full width, so the Modal's own handle is hidden;
the Editor's collapse handle stays. The cards view keeps its frame, radius and handle. The Sidebar is unchanged: hovered
it lies over the canvas, pinned it narrows it.

The canvas (the body shell) is white on Desktop, after Elementor's. On Tablet and Mobile it is the Sidebar's grey,
`--wex-color-layer-01`, so the device's width shows. Tried first: grey on every device.

A bar is the frame's first row and always in view, in the logo square's accent blue and spacing 48 tall; while it shows the
logo square and the Sidebar's start are at that height too. Its controls are flat and
as tall as the bar, after Elementor's: the devices sit between two thin lines with a white line under the chosen one,
and Publish is a solid light accent block in the corner with
the shared button's own paddings and gap (ADR 0010, ADR 0038), dark blue while there is nothing to
publish. Hovered or pressed it keeps its colour, never white (Owner-directed); the menu keeps its look. It is a Small button (tried: Default). The bar holds the device switcher
in the middle and Publish at the end. Its menu lists Publish, Save, Undo, Discard and, last, Cancel
(Owner-directed; tried first: Undo and Cancel in the bar). It stays open on Undo, for another step back. Cancel is always there, so that menu opens even with nothing to publish. It shows no name: the Editor's heading does. The
Editor has no footer; it keeps its place, its heading with the selected part's name and its tabs. In the bar the device switcher shows all three
devices, no longer opened from Desktop. On Mobile they are at the bar's start. A kind
not built yet keeps the Modal header with its x. This supersedes the footer, the closed device switcher and "no Modal
header" row above where they differ. No new token.

## Amendment, 24 December 2026: two columns at every width

Owner-directed, after Elementor's. While a template is edited the body shell and the Editor are always side by side; the
Editor is never stacked under the body shell. This supersedes the one column layout above (the module at the bottom, its
flat handle and dragged height, and element tiles four across).

- From 768px: the Editor keeps its 3-part width, never narrower than the open Sidebar, and stays in the frame.
- At 767px and below, the Sidebar's own compact breakpoint: the Editor comes and goes over the body shell from the end, as
  the Sidebar does from the start, as wide as it. Its handle opens and closes it; a press on the body shell or Escape
  closes it. It is open when a template opens.
- The heading and the tabs stay in view; the open tab scrolls below them.

The editing surface is a container of its own name, `wex-admin-template-editor`, so the service Drawer's 840px layout
(locked files) never applies to it. The cards view keeps that layout. No new token.

## Amendment, 24 December 2026: preview in the editor

Owner-directed. Preview is the first item of the Publish menu and always offered. It shows the page alone under the top
bar: no Editor, no Sidebar or logo square, no selection ring, dashed frames or dimming. An element's stand-in icon and
name stay until elements hold content of their own. It is the canvas itself, so unsaved changes show. The devices still work. Edit, plain beside Publish, and Escape go back to the
Editor as it was; opening or leaving a template ends the preview. A separate preview page waits until templates are
stored. No new token.
An eye before Publish opens the same preview in one click, and Edit, a pencil of the same size, takes its place meanwhile (Owner-directed, 28 December
2026). Leaving the preview puts the focus on the eye. The blue line beside the devices also stands between the eye and Publish.

## Amendment, 24 December 2026: added and removed elements are changes

Owner-directed. Adding or removing an element, at any depth, is a change like a layout setting: Publish and Save are
offered, Undo goes back one change and Discard all of them, the latest first. The settings of an added element count too;
they did not before. The template editor keeps this order in its own history; the service Editor's history (a locked
file) is used unchanged for the layout steps. When the selected element is undone the Main wrapper is selected.

## Amendment, 24 December 2026: Publish is a split button

Owner-directed. In the top bar Publish is a button of its own and acts at once; beside it a chevron button opens the
menu: Preview, Save, Undo, Discard, Cancel. Publish is no longer in the menu. This supersedes the one Label Only Small
Menu button (ADR 0038) here only; the Drawer and Modal footers keep it. The two are the existing Small and Small Icon
Only buttons, a thin accent blue line between them. With nothing changed Publish is disabled, both are dark blue
and the menu offers Preview and Cancel. No new token.
With changes, Publish is light blue and the chevron alone the darker action blue
(`--wex-color-background-accent`) with a white icon (Owner-directed, later the same day).

## Amendment, 24 December 2026: the top bar is dark blue

Owner-directed, superseding the bar's accent blue. The whole bar is the dark blue Publish has with nothing to publish
(`--wex-color-background-accent-hover`), and the logo square takes it while a template is edited. The bar's thin lines
and its hover colour are the accent blue, so they show on it. Black was tried and returned at Owner request. The bar's
buttons show no ring when pressed or clicked; keyboard focus still shows it. No new token.

## Amendment, 24 December 2026: the element dropdown shows only its elements

Owner-directed. The element dropdown shows neither its Search Input nor Browse all while every element is in view. They
return when there are more elements than fit. Adding, removing and moving an element are shared actions, each one step in
the change history whatever parents it touches.

## Amendment, 24 December 2026: add, move and remove on the canvas

Owner-directed, from an Elementor reference, superseding "the body shell takes no interaction" (above). Pointing at an
element outlines it; a click selects it and shows the General tab. A small tab with slanted sides hangs from the top
centre of its outline: plus (the Layers' element dropdown, adding inside it), six dots (move) and x (remove). It is the
accent blue with white icons and shows on the selected and the pointed-at element; where the two would meet, only the
selected one's shows. The Main wrapper has only the plus. The whole tab answers as one shape: pointed at, all
of it takes the darker accent; pressed, open or focused it keeps the outline's blue.

The plus opens the dropdown inside the element's blue outline. The outline grows to the height it needs as an overlay: the
template keeps its size beneath. The overlay is the top bar's solid dark blue, its icons and labels white,
with a gloss: a white shine from both lower corners at the existing Overlay Glass tint, kept to
the two sides so nothing in the dropdown stands on it, and fading out with no visible edge.

Opening the plus, adding, moving and removing on the canvas show the Layers tab; only a click on an element itself jumps
to General, whose tab is labelled Editor (Owner-directed, 25 December 2026; the service Form Editor keeps General). A new element, added on the canvas or from Layers, becomes the selected one.

When the Editor is collapsed, a click on an element opens it on its Editor tab; opened with its handle, dragged or clicked,
it is on Layers (Owner-directed, 25 December 2026). On mobile the press that closes the Editor never opens it again.

The Editor tab is empty (Owner-directed, 25 December 2026): Layout (Width, Position, Alignment, Row) and Advanced are taken
out of the template Editor. Its heading, the Layers, Editor and Global tabs and the accordion's styles stay for what comes
next. The service Form Editor keeps its own.

While an element is edited, the Editor's heading says so (Editing Main wrapper, Editing Text) and the element's own tabs,
Settings, Style and Advanced, take the place of Layers, Editor and Global (Owner-directed, 25 December 2026). They are the
same Tab Navigation Toggle Stretched row, from the same builder; an underlined icon tab layout after Elementor's was tried
and rejected by the Owner: WEX's own design is used, never a copy. An element always opens on Settings, named
Content at first: Content is one of its sections (Owner-directed). A plain Settings label in place of the three tabs was tried
and put back: the tabs stay.
The heading then takes the full width: a back chevron at the start, in place of the edit icon, leaves editing for Layers,
and the label stands at the end (Owner-directed). While no element is edited, an x stands there in place of the edit icon: it
closes the editor back to the Templates page, as Cancel in the top bar's menu does (Owner-directed, 28 December 2026). The chevron is the same button as the plus
and the pencil in Layers, with its states; the service Editor's circular button was tried and was too big, and a layer's own
small chevron has no hover state. The row keeps the 24px content line on both sides: the
chevron's circle starts with the tabs, and the label ends where the pencil's circle does.
Between the heading and the tabs a full width dropdown shows the edited layer and opens the whole layer tree; the layer chosen
is the one edited (Owner-directed). It is the existing select (the chooser field with its Dropdown Menu Default) without its
label pill, its rows with the Layers indent, icon and name.
The picker takes the Search Input's fill and height; the layer it shows, icon and name, is the selected layer's accent blue. The tabs stay the full width strip connected to the shell, which divides
the Editor by itself: lines around the tabs and an inset track were tried and taken out. One full width line stays, between
the heading and the picker, and the heading has 8px above it and below it (Owner-directed).
The Editor's icon buttons (plus, trash can, pencil and the back chevron) are Circular, the shape of the three dots beside
them (Owner-directed).

The Main wrapper is a div, and divs are what sections and inner sections are built of, so there is one set of settings: the
wrapper and every new Div have the same, all at Default (Owner-directed, 25 December 2026). Text, Image and Icon have none yet,
and the Style and Advanced tabs stay empty. The settings stand in
sections, with a line between them and none under the tabs: Content (what the element is about: here its Element, Width, Content width, Padding and Overflow), Items
(Direction, Justify, Align, Wrap, Column gap, Row gap), Appearance
(Background, Radius, Shadow) and Border (Width, Colour). Content always comes first; for a Text it will be the words, for an
Image the picture. Element is what the div is on the page (div, header, footer, main, article, section, aside, nav, a; the Owner's list) for browsers, search and screen
readers; it looks the same, and the canvas only holds the choice, as nothing is stored or published yet. Each section opens and closes with the Editor's accordion header, all open at
first, and stays as it was left; its chevron starts on the 24px content line, level with the rows. Each property is a row, its name at the start and a small control at the end. Short choices
(Direction as arrows, Wrap, Radius, Border width) are buttons on the Editor track, the rest a small dropdown: the Search Input Small's field with the
Dropdown Menu Small. A stack of full width chooser fields was tried and was too big. The arrangement follows a reference of the
Owner's; the look is WEX's own. All start at Default, whose spacing is the Foundation's since 26 December 2026 (ADR 0046). A row to add elements and a list of those inside, above them, was tried and taken out: it repeated Layers.
The choices are only the
Foundation's, apart from Element and Overflow (Visible, Hidden, Scroll, Auto: the browser's own): Width (Full width, 1440, 1200), Padding and the gaps (the spacing tokens), Background (the 18 colours by name),
Border (1px), Border colour, Radius and Shadow. The Radius buttons show their pixels, and the Foundation's middle shadow is
named Medium, apart from our Default. Items is the browser's own flexbox, so its words are no invented values. Height has no Foundation values, so it is left out; Grid
and part widths (a half, a third) are for later. A border colour shows once
Border is 1px. Width narrows the div and its background; Content width keeps only what it holds to a width, in the middle, with the background
across the whole div. Beside others in a row it has no effect. Items take effect once the div holds an
element; without a Direction they stand one under the other. The div's name is not one of them: it keeps a line of its own at
the top, which Preview takes back. Dragging follows the Direction: side by side drops left and right, and reversed the last comes first.

Every setting but Element has a value per device (Owner-directed, 26 December 2026). Desktop, Tablet and Mobile stand as icon
buttons, the Editor track's, at the end of each section's title, one switch with the top bar's: any of them changes them all
and the body shell. Desktop is the base; Tablet follows Desktop and Mobile follows Tablet until a value is chosen there, and
Default follows again. A followed value is shown in grey, at the canvas's 50%, as the Foundation has no grey text. Element is
one for all, as a page cannot change its tag by screen size. Choices are kept as `data-template-on-<device>-<property>`; the
shown device's are written to `data-template-<property>`, which the CSS and the canvas read. Undo goes to the device whose
setting it puts back. As Default follows, what a wider device has is taken away
with a choice of its own: None for Radius, Shadow and Border, No wrap, and 0 for Padding and the gaps (Owner-directed).

The Style tab is hidden while it holds nothing; Settings and Advanced stay (Owner-directed, 26 December 2026). Advanced has
Visibility for a div, the Main wrapper being one: a switch each for Desktop, Tablet and Mobile, the Editor's own On / Off
switch, its words On and Off in the Foundation's size 12 (Owner-directed, replacing Show and Hide). Buttons on the Editor's track were
tried in its place and rejected by the Owner. Each device is on its own, none follows another, and On is the default. While
editing, a div hidden on the shown device is at the disabled opacity, as a field that is off, so it can still be worked
on; Preview leaves it out. Each press is one step in the change history and never changes the shown device.

Only the Main wrapper and a Div hold elements (Owner-directed, 24 December 2026). Text, Image and Icon hold nothing, so
they have no plus, on the canvas or in Layers (Owner-directed, 25 December 2026, replacing the plus that added after
them): their tab has the six dots and the x, their Layers menu only Delete. A plus always adds last inside its own
element, and the new element is then dragged where it belongs. Nothing can be dropped into them. One rule, `holdsTemplateElements`, decides it for adding and moving alike.

While an element is edited, the layer dropdown has Layers' plus beside the Main wrapper and every Div (Owner-directed,
26 December 2026). It opens the same elements under that row; the one added is then edited.

The body shell has no names (Owner-directed, 26 December 2026, replacing the icon and name below): the Main wrapper and a Div
have only their icon, faint at the disabled opacity; an empty Text has sample words, an Image a placeholder
landscape as wide as there is room, after the Owner's Elementor reference, an Icon its glyph. Only a Div's icon is indented. Names are in Layers.

The Main wrapper and a Div have that icon only while they are empty (Owner-directed, 26 December 2026, replacing an icon kept above
what they hold): it took room there, and their Padding alone decides that room. Filled, they are seen by their dashed frame
and in Layers. While an element is dragged they show it again, in their corner and over what they hold, so nothing moves. An empty Div's icon is indented by one `--wex-editor-layers-indent` for each element around it; Preview has no
indent.

The blue tab stands outside an element it would cover, as an Icon (Owner-directed, 26 December 2026): beside it, or under it when
others stand beside it, and touching it. So the element itself can still be clicked, which opens its settings.

An element narrower than the dropdown is outlined as wide as it.
The outline is the dropdown's frame there: it has no border or shadow of its own, and its elements stand four in a row.

The six dots drag an element before or after another, or into a Div; a thick blue bar (`--wex-space-8`,
Owner-directed, 25 December 2026, after Elementor's) inside the edge it lands at, or a dashed box in an empty Div, shows
where it lands. A small square tile (`--wex-space-64`) with the moved element's icon and name follows the pointer
(Owner-directed), beside it so the bar stays in view. The element that receives it, the Main wrapper included, has the blue outline while the element is dragged
(Owner-directed), so inside a Div and beside it are told apart. At the outer edge of a Div, 4 pixels, it lands beside that
Div even when the Div's own elements cover the edge; where the edges of Divs in one another meet, each Div has its own 4
pixels, the outermost first. From the moment an element is selected, and
while it moves, the others are at 50% opacity, the Owner's own value: the elements beside it, never what it holds or the
Divs around it. The Div it is moved over returns to full with its blue outline; what that Div already holds stays at 50%
(Owner-directed, 25 December 2026). The tabs, the browser's hint and any other selection ring are hidden until it is dropped. An empty Div has the
same 4 pixels, not a quarter of its height, so the rest of it drops inside (25 December 2026). Escape drops it where it was. With the keyboard, the arrows move it among the elements beside it. Layers keeps
its own add and delete; both use the same actions, each one step in the change history. A move that parts a shared row
makes both fields rows of their own. Preview has none of this. No new token; `move` joins the system icons.

The Editor's tabs are Layers, Editor and Templates, with the pages in a dropdown inside Editor, above the layer dropdown; each section of the Templates modal lists its kinds under it, and a template may have
several Main wrappers (Owner-directed, 26 December 2026): [ADR 0049](0049-wex-reusable-compositions.md).

## Amendment, 27 December 2026: the cards view is flush

Owner-directed. The cards view fills the Admin Body as a page, as the editor does: no gap, border or radius, and no
Modal handle. This replaces "The cards view keeps its frame, radius and handle" of 24 December. Its header, sections and
cards are unchanged, and so is every other Modal.

## Amendment, 28 December 2026: the page keeps its device's width while it is edited

Owner-directed. Beside the Editor the page was squeezed into the room left, so a Header's menu wrapped that does not on the
website. The build shell now has the width the preview gives it, and the body shell scrolls sideways to the rest. Desktop is
the window's width, never narrower than the Foundation's Laptop (`--wex-layout-max-laptop`, 1200px) nor wider than its Content Width;
Tablet is always 1024px. Mobile stands for any phone, so it still narrows with the body shell. This supersedes "a most
width: a narrower body shell still fills" for Desktop and Tablet. The other way the Owner named, the page scaled down to fit, was
not taken: its text and spacing would not be seen at their size. An
element chosen in Layers or in the layer dropdown is brought in view. No new token.
