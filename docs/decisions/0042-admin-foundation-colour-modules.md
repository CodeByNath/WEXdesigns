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
   modules, one row: Typography, Buttons and Layout, each on the shared module
   frame with only its title and plus menu; Add New has no command yet. They
   stack on small screens.

Existing spacing, border and radius tokens only. No Global Component is
registered.
