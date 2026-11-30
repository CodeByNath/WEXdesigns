# ADR 0028 companion: Drawer section editors

Companion to [ADR 0028](0028-admin-body-and-drawer-shell-authority.md). The
product presentation companion
([0028-admin-drawer-product-presentation.md](0028-admin-drawer-product-presentation.md))
is at its line limit; section editor decisions from 27 November 2026 continue
here. The Form configuration contract is [ADR 0039](0039-wex-form-configuration-contract.md).

## Section editors share one behaviour (27 November 2026)

Owner direction: from Edit, activate the field sections one at a time, "same
everything" as Overview, starting with Pricing.

- Every section editor is a `.wex-admin-product-editor` with its own Form
  configuration key (`data-form-id` = section id, `data-form-scope` = record).
  A field is any direct child with `data-field-name` (outlined field, repeater,
  currency). Width, Position, Alignment, Row, On/Off, history, Publish and
  restore work on every such field unchanged.
- The active editor is the selected section's (`data-admin-product-selected`
  on the Drawer body; hover previews do not move it). The Form Editor card
  selects that editor's first field; selecting another section while the Form
  Editor is on moves the Editor to that section's first field. The Editor
  footer works on the active editor's steps.
- **One editor gap (Owner rule):** in the editor view every section heading
  ends with the Drawer heading gap and the editor adds 12px, so heading to
  first field is the same for every section: 28px (16 + 12) on desktop. A new
  section editor never sets its own top spacing (`admin-station-drawer-editor.css`).
- The Drawer footer's content state combines every section editor (edited if
  any is, publishable if all are); Discard resets all of them. Publish makes
  every editor's current values its starting values (`publishProductEditors`;
  each editor registers `publish`), so the state reports clean and Publish
  returns to disabled until the next edit (Owner fix, 28 November 2026; before,
  Publish stayed active after publishing).
- **An editor always opens from the top** (Owner rule, 28 November 2026): the
  main content shell scrolls to the top when Edit opens the editor view, when a
  section is chosen while editing, and when the Form Editor turns on or off
  (back to the value editor; `showEditorFromTop`).
- **No visible scrollbar** (Owner-directed, 28 November 2026): in Full the
  main content and connections shells, and the Editor panel, scroll with the
  scrollbar hidden (`scrollbar-width: none` and `::-webkit-scrollbar`), the
  same as the product navigation (`admin-station-drawer-full.css`,
  `admin-station-form-builder.css`). Before, it kept the scroll position of the
  presentation or of the previous section.
- Off status is kept per record and per form, and mutes the matching
  presentation row in Overview and Pricing ("(inactive)", original value
  nodes restored on On).

## Pricing editor (27 November 2026)

Fields, in order (Owner-directed):

1. **Currency** — editor and form only, never in presentation. An outlined
   field whose value is chosen in the existing Dropdown Menu Default: AUD (A$,
   default), NZD (NZ$), USD (US$), EUR (€), GBP (£), then Custom, which shows
   a text value to type the currency manually. The chosen symbol is written
   only in presentation, before each price ("A$259"). **Labels never carry
   values** (Owner rule, 28 November 2026, global): editor labels are the field
   names only ("Advertised price", "Price"); the earlier "(A$)" label suffix is
   removed.
2. **Advertised price** — single field (amount).
3. **Price list** — repeater of price rows (see Price rows below).
4. **Badges** — text repeater; one Badge per item.
5. **Featured** — single field.

Currency and Advertised price share the first row (the existing Row share,
50% / 50%; Owner-directed 27 November 2026).

Repeater: no box of its own; the field's label is a heading like the section's
(Navigation Small Semibold, 29 November 2026, Owner design, replacing the boxed
wrapper), 24px between heading, items and Add for the label pills; items'
fields side by side, one column below 768px. A Remove button per item (existing
Action Button Icon Only Small, system x) and Add at the end (existing Button
Small Neutral, system plus icon and what it adds: "+ Price option", "+
Badges"). Add/Remove and typing are content changes, not Form configuration.
Required: Currency, Advertised price, each Price, the Custom label when Type is
Other, each Badge. Values are preview content (Save only emits its event; no
value persistence).

Presentation output is unchanged: the fixture now holds the currency (AUD)
and amounts, and the presentation writes the symbol before each price.

## Price rows (29 November 2026)

Owner design, value editor only (the Form Editor follows later). Each Price
list item is a card: its outlined label pill reads "Price option", with Type,
Custom label under it; Price beside Type; Note full width; the Remove icon
button at the bottom end of the card (29 November 2026, Owner-directed). The
plus "Price option" button sits at the end. The editor field is labelled "Price
options" (field name `price-list` unchanged; presentation still reads "Price
list"). Every repeater, Badges included, has no box: its label ("Price
options", "Badges") is a heading, and selected in the Form Editor it takes the
accent label colours and pill ends. One column below 768px. Type is a chooser
in the existing Dropdown Menu Default: Adult, Child, Concession / Senior,
Infant, Other; a new row starts at Adult. Custom label is always shown and
required only for Other. Price holds the amount only. Remove is Action Button
Icon Only Small (x); Price option is Button Small Neutral with the plus icon.
The card uses the subtle border, Large radius, space-24 plus space-12 top (12px
between the pills) and space-16 side and bottom padding, space-24 between rows
(label pills) and space-16 between columns. Currency and Type share
`createChoiceField` (`admin-station-choice-field.js`). Badges Add reads "+
Badges".

## Evidence

- Code Map: [Drawer section editors](../code-map/drawer-section-editors.md).
- Browser (fixture): Currency list and Custom update both price labels;
  Add/Remove price and badge; Discard restores currency and items; Form
  Editor on Pricing selects Currency first, selects the Price list, Off shows
  "(inactive)" in Pricing presentation; Publish then refresh restores Off and
  Center; switching Overview/Pricing moves the Editor to each first field.
- Browser (fixture, 29 November 2026): Price options and Badges are headed
  lists with no box; each price card's pill reads "Price option"; add and remove
  work; the Form Editor selects Price options with the accent heading; at 375px
  the card is one column with no horizontal overflow.

## Form Editor active field (28 November 2026)

Owner-directed: while the Form Editor is active, the selected field
(`data-form-builder-selected`) is not shown disabled (full opacity; the
selected rule now outranks the dimming rule) and its value is hidden, keeping
the field's height. It takes the outlined field's own Focused (clicked) state,
the border and the outer ring, without the extra value space. The other fields
stay at the disabled opacity. Sources: `admin-station-form-builder.css`,
`admin-station-outlined-field.css`; tests in `admin-station-drawer-editor.test.mjs`.

## Connections shell as a small side drawer (28 November 2026)

Owner-directed, editor view on desktop Full (Drawer frame 840px and wider):
the connections shell (Quick actions, Editor, Editor footer) collapses to a
strip that keeps only a chevron, by default. The strip is half the chevron's
button (36px, so 18px) plus the 16px end inset counted
from that button, right against the main content shell:
half the chevron sits inside the strip, half outside over the main content
shell's end line (Owner-directed). It is at the Drawer end; the
main content shell takes the rest (no empty shell is left) while its content
keeps the 720px content maximum; the main content shell's end padding is half
the button plus 16px, so its content stops 16px before the chevron. The chevron
is Action Button Icon Only Small, Circular, Neutral (Owner-directed): chevron-left collapsed, an x
open (Owner-directed; same place, not the Form Editor's position or fixed shell), on the section heading line, always centred on the shell's start line
(collapsed, open or fixed; Owner-directed), so the shell's heading needs no room
for it. While the Form Editor is active it is an x that cancels the editor workflow
(the Editor footer's Cancel, `resetFormBuilder`), centred on the shell's
top-start corner, half outside its top (the body stops clipping meanwhile);
otherwise the chevron. Closing the Form Editor (the x or the Editor footer's
Cancel) collapses the shell with it; a click outside the open shell collapses
it too while the Form Editor is not active (Owner-directed). Open, the shell lies over
the content from the strip end at its own 3-part width, with the subtle start
line and the layer-02 background. With the Form Editor active the open shell is
fixed in the frame at the same width (Owner-directed): the main content shell
narrows to the rest, so the editor and its fields are never covered. Below 840px nothing changes. State:
`data-admin-connections-open` on the Drawer. Pricing editor work is paused.
Note: while open, the panel covers the Drawer footer's end (Publish).

## Default width is full width (28 November 2026)

Owner-directed fix: the Width default shows as 100%, so a field at its default
is full width (`inline-size: 100%`, was `auto`). Position therefore has no
effect until the width is below 100%; before, Center shrank a default-width
field to its content. Source: `admin-station-field-layout.css`; test in
`admin-station-field-rows.test.mjs`.

## Form Editor names fields by label and selects any field (28 November 2026)

Owner rules, global for every field:

- The Editor heading uses the field's form label name (`data-field-label`, set
  by the outlined, Currency and repeater field builders), never its value
  ("Advertised price (Field)"). No label, in the form or the Editor, ever
  carries a value.
- While the Form Editor is active every value control inside a field (text
  values, the Currency trigger, a repeater's Add and Remove) is disabled and
  takes no pointer, so a click anywhere on any field, alone or sharing a row,
  selects it. Before, the disabled Currency trigger swallowed the click. The
  selected field's hidden value covers the Currency value too.

Sources: `admin-station-form-builder.js`, `admin-station-form-builder.css`, the
three field builders; tests in `admin-station-drawer-editor.test.mjs`.

## One footer while the Form Editor is active (29 November 2026)

Owner-directed: while the Form Editor is active the Drawer footer's content is
hidden at every width; the footer keeps its place and lines and stays inert,
and is no longer dimmed. Source: `admin-station-form-builder.css`.

Below a 1024px screen width the Editor footer also takes the Drawer's bottom,
stretched across the shell, over the Drawer footer's row, so nothing scrolls
under it. Stacked (Drawer under 840px) it is placed on the frame, so it stays
there while the body scrolls; side by side it reaches back from the connections
shell across the Drawer. Source: `admin-station-editor-footer.css`.

Beside the content, the editor (connections) shell's start line is the one
divider and runs down past the Editor footer, which draws no side line of its
own; the main content shell and the Drawer footer drop their end line in this
state (Owner: the editor's left border must show as its shell's). Source:
`admin-station-connections-toggle.css`; tests in
`admin-station-drawer-editor.test.mjs`.

## Stacked Editor dividers (29 November 2026)

Owner-directed: where the Editor sits under the form (Drawer under 840px, which
includes screens below 767px), a subtle divider across the Drawer separates it
from the form, and its tab track and section lines stretch edge to edge, as
they already do side by side. Source: `admin-station-form-builder.css`; test in
`admin-station-drawer-editor.test.mjs`.

## Content editor footer width (29 November 2026)

Owner-directed: in the content editor the Drawer footer's actions do not pass
the content's width. Side by side they end where the fields end; stacked they
follow the centred content. The footer's own box keeps its place. Sources:
`admin-station-connections-toggle.css`, `admin-station-drawer-full.css`; test
in `admin-station-drawer-editor.test.mjs`.

Side by side (Owner-directed, replacing the full-width top line above): the
footer's top line stops at the content shell, spacing 16 past the last action
as before Cancel, and a side line closes it there. The column's own side lines
stay. A column narrower than the content maximum, the Form Editor state and the
stacked layout are unchanged.

The content shell carries the same side line (Owner-directed), so one line runs
from the top of the content down the footer, spacing 16 past the fields. It is
drawn as the shell's background and stays put while the content scrolls.

Fix (29 November 2026): in the edit view side by side, the positioned Drawer
body painted over the Drawer footer's lines since the side-drawer change; the
footer is positioned too, so its top and side lines show again. Source:
`admin-station-connections-toggle.css`.

## Repeater dividers (29 November 2026)

Owner-directed, content and Form editors: a repeater's label (the sub section
label) has a divider above it, except after another repeater whose closing line
already serves, so lines never double. A repeater that has more fields after
it ends with a divider (existing subtle line, the editor's 24px above and
below), stretched to the content shell's side lines, spacing 16 past the
fields on each side, and never past the content maximum's side line. In the
Form Editor the line stays as drawn while the repeater's content takes the locked look; an
Off repeater is muted whole. A repeater that is last has no divider. Source:
`admin-station-product-editor-fields.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

The space reads equal on both sides of a divider (Owner-directed): the line
sits 24px under what precedes it, and a sub section label under a line is pulled
up spacing 4 to take back its line leading.

## Combo activity tabs share one builder (29 November 2026)

Description, Snapshot, Meeting, Itinerary, Info and FAQ / Booking build their
activity tabs with the one `createComboTabs`, so the tabs can be renamed, added
and removed together (`setComboTabs`). A combo keeps its own content by its key;
a combo without content has an empty panel; an emptied starting name keeps its
tab. Tabs that do not fit scroll sideways. Source:
`admin-station-product-combo-tabs.js`; test in
`admin-station-product-combo-tabs.test.mjs`.

## Overview fields and pulled values (29 November 2026)

Owner-directed. Fields, in order: **Type**, Name, Platform ID, Booking ID,
Marketing Title, Tagline, Rating, Review count, Price, Duration, Language,
Category, then the **Labels** repeater ("+ Labels").

- **Type** is a checkbox above Name with "This is a Combo", with no box,
  background or description text. Checked means Combo; unchecked is the regular
  (Single) product. It is one field (`createCheckboxField`): the browser's own
  checkbox with the accent colour, because no WEX checkbox family exists. It
  shows and hides the combo field group.
- **Combo field group:** the "Combo short names" repeater right under Type (item
  "Combo short name", "+ Combo"), shown and required only while Type is ticked.
  Any number of combos. Each name produces one activity tab in Description,
  Snapshot, Meeting, Itinerary, Info and FAQ / Booking, as it is typed;
  removing a name removes its tab. A combo keeps its own content when others are
  removed (the repeater is `keyed`); an added combo has no content yet, so its
  panel is empty. An emptied starting name keeps its tab. Tabs that do not fit
  scroll sideways. The six sections build their tabs with the one
  `createComboTabs`. Unticking Type does not yet change the presentation's tabs.
- **Read only:** Platform ID (system), Booking ID (FAQ / Booking's primary
  product code) and Price (Pricing's Advertised price with its currency, as
  presented; the editor value follows as it is typed). A pulled value is never
  an Overview change. The presentation shows the same two sources.
- Rating, Review count and each Label are required. Presentation rows Rating,
  Type and Labels now follow those fields' Off status.

Sources: `admin-station-product-overview-editor.js`,
`admin-station-checkbox-field.js`, `admin-station-product-combo-tabs.js`,
`admin-station-add-new-sections.js`; tests in
`admin-station-drawer-editor.test.mjs`.

## Gap under a divider counts to the label pill (29 November 2026)

Owner rule: a label pill stands half outside its field, so when a divider is
followed by a field with a pill and no sub section label of its own (Name after
Combo short names, Featured after Badges), the 24px is counted from the pill's
top: the field takes spacing 12 more. Both fields of a shared row take it.
Applies to every section editor. Source:
`admin-station-product-editor-fields.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

## Last field to footer (29 November 2026)

Owner-directed: in every section editor the last field ends 24px above the
footer (before, the content shell's 16px side by side). Source:
`admin-station-drawer-editor.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

## Description editor (29 November 2026)

Owner-directed: the third section editor, built like Overview and Pricing with
the same builders, gaps, labels, dividers and Form Editor behaviour.

- Fields, the presentation's two values: **Product description** (outlined
  field, plain text) and the **Quick Highlights** repeater (item "Highlight",
  "+ Highlight"). Both are required; each presentation row follows its field's
  Off status.
- **Combos (Owner correction, 30 November 2026):** every combo has its own two
  fields (`product-description-combo-<place>`, `quick-highlights-combo-<place>`),
  and the one product its own plain pair; fields are never shared, so the Form
  Editor can switch one combo's field off or lay it out alone. The
  presentation's activity tabs, named by Overview's Combo short names, choose
  which pair shows; a new combo's pair starts empty and every combo is required.
  While Type is unticked the tabs are hidden and the product's pair shows. The
  Form Editor, Row moves and dividers work on the shown fields only.
- Under combo tabs there is spacing 12 more, for the first field's label pill.
- Not built: a rich text toolbar (Visual / Code) on Product description; no WEX
  component exists for it. Edits stay in the editor; presentation copy does not
  change.

Sources: `admin-station-product-description-editor.js`,
`admin-station-product-combo-tabs.js` (`onChange`); tests in
`admin-station-product-description-editor.test.mjs`.

## No edit padding in the Form Editor (29 November 2026)

Owner-directed: the extra top and bottom padding a field takes while it is
edited (Pressed or Focused) never shows in the Form Editor. Source:
`admin-station-form-builder.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

## Form Editor fields are one size (29 November 2026)

Owner-directed: the Form Editor builds the form, so every field shows no value
and has its empty, one line size, whatever it holds (all combos alike). The
content editor still sizes each field to its content. This replaces "the field
keeps its height" for the selected field. Source:
`admin-station-form-builder.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

## Media editor (30 November 2026)

Owner-directed: the fourth section editor, following the same rules; the
Owner's reference was an idea only.

- Fields, the presentation's three values: **Video URL** (outlined field),
  **Hero image** and **Gallery images** (the image field,
  `createImageField`). No combo tabs, as the presentation has none.
- The image field is built like a list: a heading, each image in the
  presentation's frame (hero 128px, gallery 96px) with an icon only Remove
  beside it, then icon and label actions: "+ Hero image", "+ Gallery images"
  and "x Clear gallery". Dividers and gaps are the shared ones.
- Video URL and Hero image are required; the gallery may be empty. Each
  presentation row follows its field's Off status. In the Form Editor no image
  shows.
- The add actions open the device's image chooser (several files for the
  gallery, one for the hero) and show what is chosen; "+ Hero image" shows only
  while there is no hero (Form Editor shows it as the empty field). A host with
  its own library may cancel `wex:admin-media-pick`; chosen files are announced
  as `wex:admin-media-files`. WEX uploads and stores nothing.

Sources: `admin-station-product-media-editor.js`,
`admin-station-image-field.js`; test in
`admin-station-product-media-editor.test.mjs`.

## Snapshot editor (30 November 2026)

Owner-directed: the fifth section editor, built by the handover steps.

- Per combo (own fields behind the activity tabs; the product's own when Type
  is unticked), the presentation's ten values: Duration, Walking, Departure
  time, Return time, Fitness, Group size, Min age, Pickup, Operated by, then
  the **Languages** list ("+ Language").
- The nine text fields share rows as in the Owner's reference (Duration with
  Walking, Departure with Return, Fitness with Group size, Min age with
  Pickup; Operated by alone), the existing Row share, changeable in the Form
  Editor.
- Walking and Return time may be empty (the presentation omits empty rows);
  everything else is required.
- Field names start `snapshot-`, so Off here never mutes another section's
  field of the same label.
- New combo sections build on `createComboSectionEditor`.

Sources: `admin-station-product-snapshot-editor.js`,
`admin-station-product-combo-editor.js`; test in
`admin-station-product-snapshot-editor.test.mjs`.

## Form Editor opens on the first combo (30 November 2026)

Owner rule: turning the Form Editor on, or choosing another section while it is
on, starts on the first combo tab with its first field selected, whichever tab
was being edited. Choosing a combo tab afterwards moves to that combo's first
field. Source: `admin-station-form-builder.js`; test in
`admin-station-product-snapshot-editor.test.mjs`.

## Meeting editor (30 November 2026)

Owner-directed: the sixth section editor, built by the handover steps; the
Owner's images are a reference only.

- Per combo (own field behind the activity tabs; the product's own when Type
  is unticked), the presentation's one value: the **Meeting points** list.
- Each point is a card ("Meeting point" pill, Remove at the bottom end) with
  Time beside Label, then Address and Map URL full width, as in the reference;
  one column on mobile. "+ Meeting point" adds an empty card.
- Time, Label and Address are required; Map URL may be empty (the presentation
  omits it).
- The Form Editor treats the list as one field; Off keeps the presentation's
  point titles and labels and replaces each value with "(inactive)".
- The shared combo section editor now keeps a list's whole items, so lists with
  several parts compare, discard and publish.

Sources: `admin-station-product-meeting-editor.js`,
`admin-station-product-meeting.js`; test in
`admin-station-product-meeting-editor.test.mjs`.

## Form Editor: one item per list (30 November 2026)

Owner-directed, for every section: while the Form Editor is on, a repeater or
group shows one item (its first) instead of a run of blank ones. The heading and
Add action stay; an empty list shows no item. The other items are only out of
view, so values, state and the content editor are unchanged.

Source: `admin-station-product-editor-fields.css`; test in
`admin-station-product-pricing-editor.test.mjs`.

## Itinerary editor (30 November 2026)

Owner-directed: the seventh section editor, built by the handover steps; the
Owner's images are a reference only.

- Per combo (own field behind the activity tabs; the product's own when Type is
  unticked), the presentation's steps: the **What You’ll Experience / Itinerary**
  list.
- Each step is a card: its pill counts it ("Step 1"), then Step title, Step
  description and Image, each full width. At the bottom, icon only Move up and
  Move down at the start (unavailable at the ends) and Remove at the end.
  "+ Step" adds an empty card.
- Image is the Media editor's image field: "+ Image" opens the device chooser
  while there is none; the framed image has an icon only Remove beside it.
- Title and description are required; the image may be empty (the presentation
  omits it). Combo steps start without images, as in the presentation.
- The list is one field in the Form Editor (one item shown); Off keeps step
  headings and labels and replaces each value with "(inactive)".

Sources: `admin-station-product-itinerary-editor.js`,
`admin-station-field-repeater.js`; test in
`admin-station-product-itinerary-editor.test.mjs`.

## Info editor (30 November 2026)

Owner-directed: the eighth section editor, built by the handover steps; the
Owner's images are a reference only.

- Per combo (own fields behind the activity tabs; the product's own when Type
  is unticked), in the presentation's order: the lists **What’s Included**
  ("+ Included"), **What’s Not Included** ("+ Not included") and **What to
  bring** ("+ Bring item"), each item one field with Remove beside it; then
  Fitness & accessibility, Weather policy, Cancellation, Child / Infant info,
  Safety and Tour disclaimer.
- Policy texts keep their paragraphs, separated by an empty line. Fitness with
  Weather and Cancellation with Child share rows, as in the reference; on
  mobile those pairs stack (`data-field-row-stack`), as half width left the
  long label pills over the text.
- **Why Book Direct** ("+ Benefit") is one list for the product, outside the
  combos, as in the presentation: `createComboSectionEditor` takes `shared`
  fields, which follow the combo's fields below a divider.
- Everything is required except the Tour disclaimer (the presentation omits an
  empty one).
- Field names start `info-`; Off replaces the matching presentation value with
  "(inactive)".

Sources: `admin-station-product-info-editor.js`,
`admin-station-product-combo-editor.js`; test in
`admin-station-product-info-editor.test.mjs`.

## Keywords editor (30 November 2026)

Owner-directed: the ninth section editor; the Owner's image is a reference only.

- No combo tabs, as the presentation has none. Three lists: Activity Type,
  Audience Level and Experience Group, each keyword one field with Remove.
- **Browse or select** shows a checkbox per known keyword; ticking adds it to
  the list, unticking removes it. **+ Keyword** adds a new one, which joins the
  choices while it is in the list.
- The lists start with the presentation's values. A list may be empty; a
  keyword in it may not. The choices are the preview vocabulary.
- The Form Editor treats each list as one field and shows no choices.

Sources: `admin-station-keyword-field.js`,
`admin-station-product-keywords-editor.js`; test in
`admin-station-product-keywords-editor.test.mjs`.

## FAQ / Booking editor (30 November 2026)

Owner-directed: the tenth and last section editor; the Owner's images are a
reference only.

- Per combo, the **FAQ** list: numbered, movable "Q&A" cards (Question,
  Answer, "+ FAQ"), both required.
- Once for the product, as in the presentation (shared fields): Booking system
  (chooser) beside Primary product code (required), Alt product code, Reviews
  embed / shortcode (kept as typed, never executed), **Catalogue destinations**
  ("+ Catalogue destination").
- Catalogue destinations uses the existing multi-field repeater card: Label
  and Absolute path full width, then Category ID beside Slug (stacked on
  mobile), the existing bottom Remove action and "+ Catalogue destination".
  Values remain plain text, with no validation, lookup or execution. Existing
  destination preview text seeds Label; the other parts start empty. The
  Form Editor treats the list as one field, shows one item with empty fields
  and retains the shared Off, layout, spacing and divider rules.
- Booking fields, Reviews and Catalogue destinations remain shared across
  combos; changing the FAQ activity tab does not replace their values.
- Overview's read only Booking ID follows the primary product code.
- The booking system chooser offers only the supplied system until a host
  supplies its list. The shared editor keeps the chooser's choice.
- Owner correction, 30 November 2026: remove Related Tours from the
  presentation, both editors and preview data. Its unused checkbox-list
  helper and styles are removed as well.

Sources: `admin-station-product-faq-booking-editor.js`,
`admin-station-product-combo-editor.js`;
test in `admin-station-product-faq-booking-editor.test.mjs`.


## FAQs and Booking split (30 November 2026)

Owner-directed: section **10. FAQs** contains only the activity-specific Q&A
lists, with the existing combo tabs. Section **11. Booking** contains Booking
system, Primary product code, Alt product code, Reviews embed / shortcode and
Catalogue destinations. These remain shared product fields with no activity tabs.
Both sections retain the existing presentation, content editor and Form Editor
behavior, counts now use eleven sections, and Next/Previous includes Booking.
The FAQ form retains its existing `faq-booking` key and Q&A field names;
Booking has its own `booking` form key and retains the booking field names.

Catalogue destinations prints the Owner's reference description under its
heading, in the existing body-small text and secondary text colour:

“Where a category or promotion page for this product lives, for example an
early-bird page. Give an absolute path, or a category ID and a slug. Stored as
typed; nothing is checked or used yet.”

The shared repeater accepts an optional description. Its heading uses the
existing 8px text gap; the established 24px list/card gaps, dividers, Form Editor
selection and first-item rules are unchanged. Content values remain local
preview edits, without persistence, URL validation or embed execution.
