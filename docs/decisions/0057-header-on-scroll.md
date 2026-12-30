# 0057: A Header that moves on scroll

## Status

Accepted — the Owner approved the drawn settings and scuba's values on 28 December 2026, and it was built the same day. Not released. It takes up "a Header that stays at the top while
scrolling" from [ADR 0055](0055-menus.md). The behaviour is that of the Owner's Quack'R'Duck header, measured on its staging site.

## In short

A Header can stay on screen while the page is scrolled. Once the page has taken the whole Header away it comes back as a small bar, moves to the bottom of the window, comes back up when the footer is in view, and hides where it meets it. Some of its menu
entries stay in the bar and the rest are behind a plus. All of it is chosen in the Editor, and Preview shows it on a page that scrolls.

## In the Editor

| Where | Setting | Choices |
| --- | --- | --- |
| A Header's Main wrapper, Advanced, **On scroll** | Stay on screen, Shrink, Move to the bottom, Hide at the footer | On or Off, for all devices; Off at first. Without the first the others are not shown |
| The same, **When shrunk**, shown while Shrink is on | Background, Radius, Shadow, Side padding | By device. Radius is 4, 8, 12 or Round. Side padding is left and right only (Owner, 29 December 2026); top and bottom stay the Header's Padding |
| Menu, Settings, Content | Shown as | Row, Button or, new, **Both**. By device |
| Menu, Settings, Menu button | Icon | Lines or Plus. The plus turns into a cross while its panel is open |
| What a Menu holds, Advanced, **In the menu** | Place | In the row, Behind plus, Both or Only in More ([ADR 0058](0058-full-screen-menu-and-split-button.md)). By device |

- A Menu in a row becomes Both by itself once its Header has shrunk. One shown as Button stays that. With no entry behind the plus there is no plus.
- Owner-directed, 29 December 2026: the Menu icon choice **Two lines, Plus when shrunk** shows the existing hamburger's two outer strokes while expanded and the existing X while its menu is open. Once shrunk it shows the original Plus and its original open rotation. Scuba's saved Header chooses this variant. The closed canvas uses the same two-line icon; page Preview and the website use the same state rules. The latest bounded direction is icon replacement only: no change to menu destinations, entry layout or the full-screen More menu; no release.
- Owner-directed, 29 December 2026: on a device with hover and a fine pointer, a mouse entering the shrunk Header's plus also opens its native menu. It stays open across the gap and over its panel, and closes when the pointer leaves both unless keyboard focus is inside. While More's full screen menu, which is opened from that panel, covers the page, it stays, so that the full screen menu is not closed with it. Clicking, tapping, Enter/Space, Escape and outside dismissal keep their native behaviour. No hover opening for touch events or while the Header is expanded. This is in `website-scroll.js`, shared by Preview and the website's existing script; no release yet.
- **Round** is the full pill. It is no Foundation radius, and the radius tokens are as they were. The Owner extended it to the element Radius setting on 29 December 2026 (ADR 0046).
- **It never shrinks in sight.** Changed at the Owner's request on 28 December 2026, as squeezing the wide Header into the bar was a jerk. The whole Header goes away with the page, and the bar then comes in slowly from the
  edge of the window. On the way back the bar leaves first and the whole Header comes in with the page. The bar comes in as slowly at the bottom.
- **Distances and times are fixed**, with no settings: the bar comes in 140 pixels after the whole Header has gone and leaves at 100, goes down after 440 and comes back up at 360, so that it does not flicker between the
  two. It takes 0.9 seconds to come in and 0.26 to leave.
- In the registration a property may name another that it `needs`, and a section where it has a meaning (`on`). The Editor shows and the website writes neither without it.

## On the website

- **One script, and not in a part.** The browser cannot do this with CSS alone. A part still cannot hold a script (ADR 0051, rule 3). The script is a fixed file of the Studio release, the same for every
  website: [website-scroll.js](../../apps/web-runtime/src/website/website-scroll.js) as it stands, named in `website.json`. It reads and sets marks; the website CSS draws every state. Without it the Header stands still and all else works.
- **The Menu is written twice** where a row and a button are there at once: an entry cannot be in two places otherwise. The row looks as on the nearest wider device where the Menu is only a row, and the panel as on the nearest
  narrower one where it is not. So Desktop's panel looks like Tablet's, with nothing chosen twice. Other templates are written byte for byte as before.
- **The host must load the script and say so** with `'scroll'` in `templateAdapter.websiteDraws` ([contract](../integration/qsd-website-delivery.md), section 6). Until then Publish saves the template and says that this website cannot
  show such a Header yet.
- With less motion asked for, it changes place without moving. While the keyboard is in it, it is never hidden.

## Preview

A template with any of this is previewed as the page itself: the website version, the website CSS and the website script, in a frame as wide as the shown device, over plain areas and a footer. So what is seen there is what a website
gets. While editing, the canvas shows the Header as it is at the top of the page. Other templates are previewed as before.

## Scuba's Header

**Replaced** the same day by [ADR 0058](0058-full-screen-menu-and-split-button.md): the same bar on every device, with no entries in it. Kept here as the record.

Set in the kit's saved Header; the published one is as it was.

| | Desktop, shrunk | Tablet | Mobile |
| --- | --- | --- | --- |
| In the row | Try Scuba, Snorkel, Certified Dive, PADI Courses | Try Scuba, Snorkel | None |
| Behind the plus | Private Charters, Contact | The other four | All six |
| Always there | Logo and Book Now | Logo and Book Now | Logo and Book Now |

At the top of the page Desktop has the whole Header, and Tablet and Mobile have the same as once shrunk, over the full width. Shrunk it is Navy, Round, with a Medium shadow and 24 pixels at its sides.

## What was tried

28 December 2026, in the app's browser (Chromium), with scuba's saved Header in Preview at 1440, 1024 and 375 pixels: shrinking, moving down and up, coming up for the footer, hiding, and the plus opening upwards. **Not run:** Safari, Firefox and a real
phone. They are for the proof on staging.

## Not in this

- Distances or timings of one's own, other animations, and any of this for a template that is not a Header.

## The button at the end (Owner, 30 December 2026)

Scuba's saved Header has its hamburger last, after Book Now, on Tablet and Mobile: the Menu's own **Order**, Last. Once the Header has shrunk its plus is still first, before the logo, on every device, whatever Order is chosen.

## The word Menu (Owner, 30 December 2026)

Menu, Settings, Menu button, **Label**: On or Off, for all devices, Off at first. On puts the word **Menu** to the left of the button's icon, in the icon's colour and in Navigation Small, 8 pixels from it. It is part of the
button, so pressing the word opens the menu too. Once the Header has shrunk only the icon is there. Scuba's saved Header has it on.

## The hamburger on Desktop too (Owner, 30 December 2026)

Scuba's saved Header has, on Desktop at the top of the page: the logo, the four section menus in the middle, Book Now, then Menu and the hamburger. Private Charters and Contact are no longer in the row; they are in More. The button opens the
same four pictures as on Tablet. Tablet, Mobile and the shrunk bar are as they were.

- An entry's **Place** has a new choice, **Both**: in the row at the top of the page and behind the button as well, and only behind the button once the Header has shrunk.
- With a Menu shown as Both, its **Order** places its button, and the row stays where the Menu is. With no Order the button is first, as before.
- The Menu's **Size beside others** is Grow, so its row takes the room between the logo and Book Now, with the entries in the middle of that.
