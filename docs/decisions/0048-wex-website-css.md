# 0048: WEX Website CSS

## Status

Accepted — Owner-directed, 26 December 2026: the CSS step that [ADR 0046](0046-wex-element-registration.md) and
[ADR 0047](0047-wex-template-configuration.md) left waiting, with the Header as its first proof. The Owner set its limits: keep the
existing WEX presentation authority, leave room for reusable Business Style Sets without building them, and no second styling system.

## Context

A published template is a record of choices. Nothing turned it into a page, so it looked right only in the editor.

## Decision

1. **One set of rules.** `wex-website.generated.css` is made from the rules the editor draws with
   (`admin-station-template-{editor,properties,text,media,visibility}.css`) by `scripts/generate-website-css.mjs`. Nobody edits it. A
   test fails when it is not what those rules now give, and the generator stops at a rule it cannot carry over.
2. **A website is the editor in Preview, without the editor.** Selection, dragging, dimming and stand-ins are left out. An empty
   Text or Image is not content, so it is not on the page, and an empty Div has no icon in it.
3. **Devices are media queries**, at the Foundation's Break Points. Each element carries what it comes to on each device.
4. **The record becomes HTML.** `renderTemplate` gives a template's HTML and the little CSS no rule can hold: typed sizes, and which
   added colour an element has. It checks the record first and refuses one that is not valid or registered. It needs no browser.
   A linked element is an `a`; a link inside another is left out.
5. **Every value stays a WEX token**, by name. The tokens the rules use come with them, as the foundations give them.
6. **The business's colours stand apart.** `renderBusinessFoundation` gives the Foundation profile once for the whole site, as
   `--wex-business-*`: its colours, and by device its type, padding and gap settings ([ADR 0050](0050-wex-foundation-settings-contract.md)). Templates only name them, so a changed colour needs no template published again.

A Business Style Set can later give other values to the same tokens and `--wex-business-*` names. None is defined here.

## Proof

`studio-host/website.html` is a page with none of the Studio. `studio-host/website-compare.js` measures it against the editor's Preview:
style, place and size of every element on Desktop, Tablet and Mobile. The Header and 30 random templates were the same.

## Not decided

- How a website gets the HTML and CSS. The host's `publish(template)` is unchanged, and the Studio release does not carry these files.
- Where a website loads IBM Plex Sans from. Without it the browser's own sans-serif is shown.
- A name for a linked Icon, which a screen reader needs, and which heading a Text is; every Text is a `div` or a link.
