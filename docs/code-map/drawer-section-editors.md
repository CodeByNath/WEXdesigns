# Drawer section editors

Latest local change (30 November 2026): Owner removed Related Tours from
presentation, content editor and Form Editor, including preview data and the
unused checkbox-list helper. Owner authorised release on 30 November 2026.

Catalogue destinations now uses the existing card repeater: Label, Absolute
path, Category ID beside Slug; mobile stacking and Form Editor list behavior
come from the shared rules. Booking and Reviews remain shared across combos.

Owner split, 30 November 2026: 10. FAQs holds only activity Q&As;
11. Booking holds shared booking codes, Reviews and Catalogue destinations,
including the reference description. Each section has its own editor, heading
and Form Editor. The FAQ form retains its existing `faq-booking` key; Booking
uses `booking`. Field names are retained. No content persistence.

Verification: runtime type-check and 221/221 runtime tests passed. Local
browser checked separate FAQ/Booking navigation, eleven-section counts,
Booking Form Editor selection, Catalogue description and card fields; the
card stacks at mobile width. Publication evidence is recorded in the handover.
Content values remain local preview edits, without persistence integration.

Navigation for the product section editors opened from Edit. Authority:
[ADR 0028 section editors companion](../decisions/0028-admin-drawer-section-editors.md);
configuration contract: [Form configuration](form-configuration.md). The
Admin Shell map ([admin-shell.md](admin-shell.md)) is at its line limit.

| Part | Source | Tests |
| --- | --- | --- |
| Editor registry: active editor, combined state, Discard all | `apps/web-runtime/src/admin-station-product-editors.js` | `admin-station-product-pricing-editor.test.mjs` |
| Overview editor (Type, text fields, pulled Booking ID and Price, Labels) | `admin-station-product-overview-editor.js`; pulled values composed in `admin-station-add-new-sections.js` | `admin-station-drawer-editor.test.mjs` |
| Checkbox field (Type) | `admin-station-checkbox-field.js` | same |
| Pricing editor (Currency, Advertised price, Price list, Badges, Featured) | `admin-station-product-pricing-editor.js` | `admin-station-product-pricing-editor.test.mjs` |
| Description editor (Product description, Quick Highlights, per combo) | `admin-station-product-description-editor.js` | `admin-station-product-description-editor.test.mjs` |
| Media editor (Video URL, Hero image, Gallery images) | `admin-station-product-media-editor.js` | `admin-station-product-media-editor.test.mjs` |
| Image field (heading, framed images, Remove, add and clear actions) | `admin-station-image-field.js` | same |
| Snapshot editor (nine paired text fields and Languages, per combo) | `admin-station-product-snapshot-editor.js` | `admin-station-product-snapshot-editor.test.mjs` |
| Meeting editor (Meeting points cards, per combo) | `admin-station-product-meeting-editor.js` | `admin-station-product-meeting-editor.test.mjs` |
| Itinerary editor (numbered, movable step cards with an image, per combo) | `admin-station-product-itinerary-editor.js` | `admin-station-product-itinerary-editor.test.mjs` |
| Info editor (three lists and six policy texts per combo, shared Why Book Direct) | `admin-station-product-info-editor.js` | `admin-station-product-info-editor.test.mjs` |
| Keywords editor (three keyword lists, Browse or select) | `admin-station-product-keywords-editor.js`, `admin-station-keyword-field.js` | `admin-station-product-keywords-editor.test.mjs` |
| FAQs editor (Q&A cards per combo) and Booking editor (shared booking fields and Catalogue destinations) | `admin-station-product-faq-booking-editor.js` | `admin-station-product-faq-booking-editor.test.mjs` |
| Shared combo section editor (new combo sections build on it) | `admin-station-product-combo-editor.js` | same |
| Repeater field | `admin-station-field-repeater.js` | same |
| Combo activity tabs (all six combo sections) | `admin-station-product-combo-tabs.js` | `admin-station-product-combo-tabs.test.mjs`, and each section's test |
| Currency field, symbols, `formatPrice` | `admin-station-currency-field.js` | same |
| Chooser field (Currency, price row Type) | `admin-station-choice-field.js` | same |
| Repeater (price row card) and chooser styles | `admin-station-product-editor-fields.css` (imported by `admin-station.css`) | same |
| Pricing presentation (currency + amount, field rows) | `admin-station-product-pricing.js` | `admin-station-product-pricing-editor.test.mjs` |
| Editor visibility per section | `admin-station-drawer-editor.css` | `admin-station-drawer-editor.test.mjs` |
| Selected section (`data-admin-product-selected`) | `admin-station-product-sections.js` | same |
| Form Editor / Editor footer follow the active editor | `admin-station-form-builder.js`, `admin-station-editor-footer.js` | `admin-station-drawer-editor.test.mjs` |
| Form Editor active field (Focused state, value hidden) | `admin-station-form-builder.css`, `admin-station-outlined-field.css` | `admin-station-drawer-editor.test.mjs` |
| Connections shell side drawer (editor view, desktop Full) | `admin-station-connections-toggle.js`, `admin-station-connections-toggle.css` | `admin-station-connections-toggle.test.mjs` |
| Off status per record and form, presentation mute | `admin-station-field-status.js`, `admin-station-field-status.css` | `admin-station-field-status.test.mjs` |

## Defined editor behaviour (Owner rule, 29 November 2026)

Every section added from now keeps the content editor and the Form Editor as
defined so far. Change any item below only on the Owner's instruction, and then
in the shared rule, for every section. Detail: ADR 0028 companion.

Content editor:

- Shared field builders only; the editor's 24px between fields and the same
  heading-to-first-field gap in every section.
- A repeater has no box: a heading like the section's, its items, then Add
  (Button Small Neutral, plus icon and what it adds, e.g. "+ Badges").
- A repeater has a divider above its label and, when more fields follow, after
  it (one line between two repeaters), stretched to the content shell's side
  lines, in the content and Form editors.
- The last field ends 24px above the footer.
- Under a divider the gap is counted to what stands highest: a field with a
  label pill and no sub section label takes spacing 12 more for the pill.
- A single-field item has Remove beside it. A multi-field item is a card: the
  item name in the label pill, its fields, Remove at the bottom end. Field
  placement inside a card comes from the Owner (today's grid is keyed to the
  price option parts).
- Side by side, one line runs 16px past the content maximum from the top of the
  content down the Drawer footer, whose top line stops there; footer actions
  stay within the content width.

Combo sections: the editor shows the presentation's activity tabs (hidden while
Overview's Type is unticked) and gives every combo its own fields, named with
`-combo-<place>`, never shared. Build a combo section with
`createComboSectionEditor`, as Snapshot does. Hidden fields stay out of Form Editor selection, Row moves and
dividers.

Form Editor:

- Fields show no values and are all their empty, one line size.
- It opens on the first combo tab and first field, also after a section change.
- Any field can be selected and is named by its label; a repeater is one field
  and shows one item (its first), never a run of blank ones.
- The Drawer footer's content is hidden; the Editor footer is the one in use,
  and below 1024px it takes the Drawer's bottom across the shell.
- Side by side the Editor panel's start line is the divider. Stacked, a divider
  separates the Editor from the form and its tabs and section lines stretch.

## Safe change route for the next section

Field names are unique across sections (prefix the section, as `snapshot-`):
Off status is matched by name.

The ordered steps every section follows are also in the Drive handover ("How to
build a section editor"). In short: read the presentation, shared builders only,
field breakdown follows the presentation, shared spacing and Form Editor rules,
verify both editors, record, release only on "Release now".

1. Build `createProduct<Section>Editor(shell)` like Pricing: a
   `.wex-admin-product-editor` with `data-admin-product-editor`, `data-form-id`
   and `data-form-scope`, fields with `data-field-name`, `registerProductEditor`,
   `keepFieldStatus`, `restoreFormConfiguration`.
2. Add it to `mainShell` in `admin-station-add-new-sections.js` and its
   visibility selector in `admin-station-drawer-editor.css`.
3. Mark presentation rows with `data-presentation-field` and call
   `syncPresentationFieldStatus`; add the section's presentation class to the
   Off rule in `admin-station-field-status.css`.
4. Field breakdown (single, repeater, chooser) comes from the Owner.
5. Do not add spacing for the new editor: the shared editor gap rule in
   `admin-station-drawer-editor.css` already gives every section the same
   heading-to-first-field gap.
6. Build every field with the shared builders (`createOutlinedField`,
   `createCurrencyField`, `createChoiceField`, `createCheckboxField`, `createFieldRepeater`, `createImageField`); the global field rules then
   apply with no per-section work (Owner rule, 28 November 2026): Form Editor
   names a field by its form label (`data-field-label`), never a value; a click
   anywhere on any field selects it, alone or in a row; a repeater is a
   heading and its items, with no box. Never re-solve these per
   section; fix the shared rule instead.
