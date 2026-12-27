# 0042: Admin Foundation Colour Modules

## Status

Accepted — Owner-directed from preview, 1 December 2026.

## Context

The Foundation page showed all 18 colours in one Colours module with a divider.
The Owner asked for two modules side by side, wrapped and padded like the
service modules, with each colour in its own card, and later removed the inner
wrapper's border and padding.

## Decision

1. **Two modules.** Colours (accent and neutrals) and Status (Warning, Success,
   Error), each on the shared module frame with its own plus menu. Side by
   side, stacking once a module would be narrower than 448px.
2. **No content wrapper.** Each 3 by 3 group sits directly in its module, with
   no inner border or padding; the gaps between cards are 16px. Amended on the
   Owner's direction, 1 December 2026.
3. **Colour card.** The block fills the card's top and sides. The name and
   eyedropper row is padded 8px at the start, 4px at the end (the button holds
   its own space) and 8px below.
4. **Names and added swatches** (Owner-directed, 1 December 2026). The modules
   are Base colours and System colours. Added swatches
   ([0040](0040-wex-foundation-profile-contract.md)) follow the 3 by 3 group:
   a divider from side to side of the module, then Custom Base colours or Custom
   system colours, then the same cards. Nothing shows while there are none.
   Both modules keep their content at the top when one is taller.

5. **Three further modules** (Owner-directed, 2 December 2026). Below the colour
   modules, one row: Typography, Buttons and Layout (Buttons became Navigations, see 6), each on the shared module
   frame with only its title and plus menu; Add New has no command yet. They
   stack on small screens.

6. **Typography and Navigations** (Owner-directed, 2 December 2026). Typography
   holds the registered typeface, IBM Plex Sans (ADR 0003), as its first row
   with no label, then a divider from side to side of the module (the same
   divider as the added swatches) and the Headings label with Heading and
   Title, each Large, Default and Small. The Buttons module was renamed
   Navigations: Navigation Large, Default and Small under its title, then a
   divider and the Body label with Body Large, Default and Small. The two
   modules stay separate in the row with Layout (no wrapper). Each row has its name and an edit button; the
   buttons of the twelve sizes open their settings (27 December 2026, ADR 0050); the
   typeface's opens nothing yet.

7. **Layout rows** (Owner-directed, 2 December 2026). The Layout module lists
   Content Width, Paddings, Gaps, Border and Break Points, one row each in the
   same design as the type rows (name and edit button); Paddings
   and Gaps open their settings (27 December 2026, ADR 0050); the other buttons
   open nothing yet. Only these layout rules are taken from the
   Owner's Elementor Site Settings reference; the rest are not included.

8. **Content Width value** (Owner-directed, 4 December 2026). Content Width is
   a row like the others (regular name and edit button) and prints one value,
   1440px (`--wex-layout-max-wide`), right under it, to read only: no field,
   slider or link control. Paddings, Gaps, Border and Break Points stay plain
   rows under the full width divider, and a second one separates Border from
   Break Points. Further values (other band widths, paddings, gaps, border and
   break points) were tried and removed at Owner request.

9. **Break Points cards** (Owner-directed, 4 December 2026). Under the Break
   Points row, four small cards, two by two, to read only. Each is one line:
   the px value at its start and the device icon at its end, with no
   comparison signs: Wide Desktop 1440px, Laptop 1200px (the laptop content
   width), Tablet 1024px and Mobile 767px. The card follows the lower part of
   the colour card (Owner annotation): its border, radius, name text and icon
   size. Heroicons has no laptop glyph, so the icons are TV, computer desktop,
   tablet and phone.

Existing spacing, border and radius tokens only. No Global Component is
registered.
