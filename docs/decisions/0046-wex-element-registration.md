# 0046: WEX Element Registration

## Status

Accepted — Owner-approved, 26 December 2026: the machine-readable registration and the template structure. The CSS that
draws them on a website is [ADR 0048](0048-wex-website-css.md).

## Context

The template Editor held its own list of a div's settings. Text, Image and Icon, and later the Site Foundation, would each
have added another. The Owner's architecture plan asks to register once and use it anywhere.

## Decision

1. **One registration.** `@weerax/wex/elements` holds `wex-element-registration@1`: the properties, each registered once,
   and the elements, each naming by id the properties it has, in which tab and section, and which elements it may hold.
2. **The contract is a schema.** `WexElementRegistrationSchema` in `@weerax/schemas` checks it: nothing twice, nothing
   unregistered, no undeclared fields. WEX keeps no dependency on the schemas package; readers parse the registration.
3. **Tokens by name.** A choice names its WEX token and never holds its value. Without a token it is None or 0, or the
   browser's own word. A size in a name is tested against its token.
4. **Default is not registered.** Nothing chosen inherits. Choosing Default removes what was kept.
5. **Devices.** `follow`: a smaller device follows the wider one. `separate`: each device on its own. `all`: one choice.
6. **Shared controls.** `createPropertyControl` draws a dropdown, buttons or a switch from a registered property. It knows no
   template, storage or history; the surface using it keeps the choice. They are the controls the Editor already had.
7. **The template Editor is the first reader.** The Main wrapper is a `div`. Text, Image and Icon have their own below.

## Side padding

Owner-directed, 29 December 2026: a Div's Content settings also offer Side
padding (`padding-inline`), from the existing spacing choices. It overrides left
and right only, follows devices, and inherits Padding when unset. Scuba's saved
Book Now uses 16 at the sides and 12 above and below. The shrunk Header's own
Side padding remains a separate state setting.

## Round radius

Owner-approved, 29 December 2026: the element Radius setting also offers Round,
using the same `9999px` pill radius as the shrunk Header (ADR 0057). This extends
that existing named choice to elements, including scuba's Book Now composition;
it does not add or change a Foundation token. The editor and generated website
CSS draw the same radius. Scuba's saved Header uses it on Book Now; no release
is authorised by this refinement.

## Business colours

Background and Border colour are registered with `addedColours`: after their own choices they offer the colours the business
added on its Foundation page, by the names given there, once
they are saved. The chosen code is `added-` and that colour's id, so a new name or
value keeps the choice; no registered choice may begin so. A colour the business changed keeps its WEX code and shows its new
value. `admin-station-template-colours.js` hands these values to the body shell alone; the Studio's own colours never change.
An added colour that was removed stays chosen, reads "Colour not found" and draws nothing.

## Text

Text is one element (Owner-directed, 26 December 2026). `Type` makes it any of the Foundation's twelve type sets (Heading, Title,
Navigation and Body, each Large, Default and Small), and Size, Weight, Style, Line height, Align and Colour then change that
type's values, each from the Foundation's own scale. There is no HTML tag to choose. With nothing chosen it is
Heading Large (Owner-directed, 26 December 2026), and an empty Text shows "This is the heading", which is never stored.

- A choice may set `limits`: a type offers only the weights it has in the Foundation. `base` is the choice a property is the same
  as with nothing chosen. A weight the type does not have on a device is not in effect, not stored, and is refused.
- With a Size of its own and no Line height, the lines are as high as the letters need (`line-height: normal`).
- Its words are `content`, never a property: the same on all devices, drawn as plain text with their line breaks. What is typed
  in one go is one step back.

## Image and Icon

Owner-directed, 26 December 2026. Each is as large as its picture or icon, so what it shares with a div (Radius, Shadow, Border,
Background, Padding) goes around that.

- Image: its picture and Alt text are `content`, the same on all devices; then Width, Height, Shape (Original, 1:1, 4:3, 16:9), Fit, Radius,
  Shadow and Border. With a Shape and no Fit it is Cover. The shapes have no WEX token: they are the browser's aspect ratio.
- Width and Height are typed by the user (Owner-directed, 26 December 2026, replacing Full width, 1440 and 1200), with none to begin
  with: the picture then has its own size, never wider than the room there is. Width is in px or %, Height in px, whole numbers, each
  per device. With only one of them the picture keeps its proportions.
- They are the first properties with the `size` control: it names `units` and has no choices. What is typed is kept as `320px`
  or `50pct`, the one visual value WEX keeps, and is handed to the stylesheet as a property once it is checked.
- A size is shown after the Owner's Elementor reference (26 December 2026): its name with the unit at the end, a small dropdown
  where there is more than one, and below them a slider with the number's field. The slider ends at 1440 px, WEX's widest page width, or 100%;
  up to 9999 px can be typed. At its start nothing is set.
- The picture is chosen from one wide preview, after the same reference: the picture, or the placeholder, is the button, and Remove
  stands at the end of its name. Behind it the field is the service Media editor's, unchanged. WEX stores no files: one chosen from the device is shown and
  the Editor says it is not saved; the host stores it and hands back its https address (`studio-host/README.md`).
- Icon: any of the Studio's own outline icons, the same on all devices; then Align, Size, Rotate, Colour, Background, Padding
  and Radius. With nothing chosen it is the star at 24 in the theme's text colour.
- An Icon's settings have the look of an Image's (Owner-directed, 26 December 2026, after the Owner's Elementor reference). The icon
  is chosen from the same wide preview (the `preview` control), which opens the list of icons below it; it stands on a
  checkerboard, as an icon has no background of its own. Size (px, replacing 14
  to 32) and Rotate (deg, to 360) are sliders with a field. The Size slider ends at 300 (`slideTo`); more can be typed. `base`
  is the 24 it shows with nothing typed.
- Normal and Hover above Colour choose which one is changed. The Hover colour is a property of its own that names the one it
  replaces under the pointer (`hoverOf`); with none chosen the colour stays the same.

## Links

Owner-directed, 26 December 2026. A Div, a Text, an Image and an Icon may each have one link (`link` in the registration), the same on all
devices. `WexTemplateLinkSchema` takes a web, email or telephone address, a page of the same website or a place on the page, and
nothing else, so no link runs a script. One that is none of these stays in the field, is said not to be saved, and is not
stored. Nothing is followed in the Editor. A link does not change how the element looks.
A linked Div with a Text in it is a button, all of it pressed as one. The Main wrapper has no link. A page cannot have one link
in another, so the field says when an element around it or inside it has one too; both are kept until the user removes one.

The words, the link and Alt text are typed in the Editor's own field (`createTextBox`), not the form set's outlined field: the
name above it, and for a Text no name but a box of four lines that can be pulled taller.

## Default spacing

Owner-directed, 26 December 2026: Default is a value from the Foundation, not nothing. `layout.css` gives the page frame the page
padding and leaves what is inside to each container, so:

- The Main wrapper, the page frame, has the page padding left and right: 24, and the compact 16 on Mobile. Above and below it has 8, the Owner's choice, as in a Div.
- A Div has 8 on every side. The Foundation has no rule for it; the Owner chose 8 from its scale.
- Between the elements any of them holds is the grid gap, 8, stacked or in a row.
- 0 takes each away. Radius, Shadow and Border still have none by default.

## Layout, for every element

Owner-directed, 26 December 2026. Every element, a Div, the Main wrapper, Text, Image and Icon, has a Layout section in Advanced,
before Visibility, registered once and shared. It says how the element sits among the others in the one around it, for each device.

- Align self (Start, Centre, End, Stretch), Size (None, Grow, Shrink) and Order (None, First, Last). They are the browser's own
  flexbox words, so they have no tokens. The Size is registered as `flex-size`; `size` is a Text's.
- An element lays out what it holds, stacked unless it has a Direction. Stacked, Align
  self takes the place of the margins of a Width and of an Icon's Align.
- The Main wrapper is in no other element, so there they show nothing in the body shell.
- Order changes where an element is seen, not its place in Layers. An order by number is not offered.

## Not decided

- Which HTML tag a published Text gets.

- The Foundation page reading the registration. Until then a test keeps its colour and width names the same.
- Formatting or linking single words, and opening a link in a new tab.
- An Icon's View (Default, Stacked, Framed), also in that reference.
- Editable scopes for a property, and an Image's caption and resolution.
- Generating the editor's own rules from the registration. They are written by hand in `admin-station-template-properties.css`; a
  test checks every choice has one that uses its registered token, and the website's are made from them (ADR 0048).
