# 0059: Pictures behind the menu button

## Status

Accepted — the Owner approved the drawn design on 28 December 2026 and it was built the same day. Not released. It adds to [ADR 0058](0058-full-screen-menu-and-split-button.md), and for four
drawings to [ADR 0052](0052-wex-template-kits.md).

## In short

The plus of a Header can open pictures instead of a list: each entry is its picture over its words, up to four side by side on every device, with a small round arrow after them that opens **More**, the full screen menu (Owner, 29 December 2026; it was the word More under them). There is no panel behind them (Owner, 28 December 2026). Any
business may choose it, with its own pictures.

## In the Editor

- Menu, Settings, **Full screen**, shown while Full screen menu is on: **Behind button**, List or Pictures, for all devices. With nothing chosen, a list as before.
- **Picture hover**, None or Bubble, for all devices, shown while Behind button is Pictures. With nothing chosen, None (Owner, 29 December 2026).
- **The picture is an ordinary Image** in the entry: in a Dropdown's entry, or in a Div with the Text. It is chosen, changed and sized like any other.
- The canvas shows the entries as a list and an entry's picture while that entry is worked on. Preview shows them side by side.
- **The link** of a picture is the one chosen on the Dropdown or the Div. Until one is chosen it is no link.

## On the website

- A Dropdown's own pages are only in More, not under its picture. That is why Pictures needs the full screen menu.
- Pictures are only behind the button: not in the row at the top of the page, and not in More.
- **The arrow** has no word. It is level with the middle of the pictures, in a circle of the Menu's Background, in the Menu's Icon colour; a screen reader says More. With five or more pictures it is beside the middle of the rows.
- **Bubble:** pointing at a picture or its pill, or reaching it with the keyboard, sends a small water bubble out of the pill into the picture. There it swells into a glossy one over the whole picture and stays while it is pointed at.
  **Clicked, it pops** (Owner, 29 December 2026): drops fly out past the picture on every side and are gone in half a second. Another rises once the pointer has left and come back. A link opens at once and does not wait for the pop.
  The script marks the click (`data-wex-card-popped`); the rest is CSS, in WEX's white and light accent, the accent half white since 30 December 2026 (Owner: lighter), in a button's bubble too. A touch screen has no pointing, so there and where less motion is asked for nothing moves.
- **The words are in a pill of the Menu's Background**, as nothing else is behind them, and every pill is as wide as the widest (Owner, 29 December 2026), up to its picture's column: each holds the words of all, not seen or read out. The full screen menu keeps that Background over the whole screen, and so does the list.
- Five or more are in rows of four, not counting those only in More. On Mobile the words are 12 pixels, so that four fit, and the pills are tiles of one height with Large corners, as some have two lines.
- **Without the script** there is no More, so the list is shown with everything in it, and no pictures.
- The part's shape, the script and `websiteDraws` are the same. Every other template is written byte for byte as before.

## Scuba's four pictures

Try Scuba, Snorkel, Certified Dive and PADI Courses, drawn by WEX from nothing in scuba's colours: [the files](../../apps/web-runtime/public/kits/scuba/pictures). The stock picture the Owner showed was an
idea only; nothing of it is used.

- They are seen on a light page as well as on a dark one.
- Each is one SVG file of under 3 KB that moves by itself. It stands still where less motion is asked for. It has no script and draws nothing from elsewhere.
- **An exception to "WEX stores no files"** (ADR 0052), for drawings of WEX's own in a kit: they are at WEX's address, `https://codebynath.github.io/WEXdesigns/kits/scuba/pictures/`, from the first release that has
  them. Until then only the WEX Studio on the Owner's computer shows them, from its own files (`studio-workspace/kit-pictures-worker.js`).
- **A business keeps its own copies.** Before the Header is published, its Images are changed to files in the business's own storage, so that its website never needs WEX. WordPress refuses SVG files unless
  the host allows them, so QSD has to take these four in.

**Eight more for the PADI courses** (Owner, 30 December 2026), in the same folder, style and rules, named `padi-*`: Scuba Diver, Open Water, Advanced Open Water, Advanced Open Water with Wonder Reef, Rescue Diver and Dive
Master on teal, Refresher and Dive Master Intern on blue. They are for the PADI Courses group of the full screen menu, built the same day ([ADR 0062](0062-pages-with-pictures.md)).

## What was tried

28 and 29 December 2026, in the app's browser (Chromium), with scuba's saved Header at 1440, 768, 375 and 360 pixels: the pictures, the arrow, the menu it opens, and no sideways scrolling. **Not run:** Safari,
Firefox and a real phone.
