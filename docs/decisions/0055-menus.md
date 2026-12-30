# 0055: Menus that open

## Status

Accepted — approved by the Owner on 27 December 2026 with the three proposals under "The Owner's decisions", and built the same day. Not released. It takes up "a menu that opens on Mobile" from
[ADR 0051](0051-wex-website-delivery.md), and adds the dropdown.

## In short

Two new elements in the Editor. A **Dropdown** is one entry with a panel that opens under it. A **Menu** holds the entries once: a row on Desktop, and behind a
menu button where there is no room for a row. The Owner's designs show both only closed, so how they look open is the Owner's choice.

## How they work

| | Dropdown on Desktop | Menu on Tablet and Mobile |
| --- | --- | --- |
| Opens | On pointing at it or clicking it; by keyboard with Enter or Space | On pressing the menu button |
| Where | Under its entry, over the page | Under the bar, the full width, over the page |
| Closes | On clicking elsewhere, Escape, or opening another | On the same button, Escape, or pressing outside it |
| Dropdown inside it | None: one level only | Opens in its place and moves the entries below it down |
| Logo and Book Now | Stay | Stay in the bar, beside the menu button |

An entry with a dropdown only opens it. If its own page is needed, that is the first entry in the panel, as pointing does not exist on a phone.

## In the Editor

1. **Menu** and **Dropdown** are registered elements (ADR 0046), with the settings a Div has for colours, padding, gaps, border and radius. No settings are invented for them.
2. **Menu** has one setting of its own, Shown as: Row or Button, by device. A new Menu starts as Button from Tablet down. The Menu button's colour is the registered icon colour.
3. **Dropdown** has two parts in Layers: its entry and its panel. The panel takes Text, Icon, Image and Div, so a picture or a short line can be added later.
4. **To edit what is hidden,** choosing a Dropdown, or anything in it, in Layers or on the canvas shows it open; choosing something else closes it. That is never saved.
   In Preview it opens and closes as on the website.
5. The draft Header's entries are moved into them, with nothing typed again.

## On the website

- **No script.** A part cannot hold one (ADR 0051, rule 3), and that stays. The browser's own opening of a panel by a button (`popover`) is used: it closes on Escape and
  outside, and tells screen readers whether it is open. Opening by pointing is an addition in CSS.
- **The host must add to its closed list** the tags `button`, `details` and `summary`, and the few attributes that tie a button to its panel, with their exact shapes
  ([contract](../integration/qsd-website-delivery.md), section 2). It then says so with `templateAdapter.websiteDraws: ['menus']`. A host that has not is never sent such a part:
  the Studio says that this website cannot show menus yet, and the template can be saved but not published there.
- **An older browser** that cannot place a panel at its entry (no CSS anchor positioning) gets the browser's own `details` instead: the same places and looks, but there a
  dropdown and the phone menu close only by what opened them, not by Escape or a press outside.
- **An entry holds no link**, but for a split button ([ADR 0058](0058-full-screen-menu-and-split-button.md)). It only opens, so a link chosen on what is in it, or around a Menu, is left out on the website; the Editor says so beside the setting.

## Order

1. A throwaway trial of opening, placing, keyboard and touch in Chrome, Safari and Firefox. If it fails, this comes back to the Owner before anything is built.
2. Both elements in the Editor and the website CSS, used in the draft Header.
3. The contract and test cases for QSD; QSD adds them on staging.
4. Release and proof on staging, at the Owner's word.

## The Owner's decisions

Each as proposed.

1. **The dropdown's look.** White with Navy words, or Navy with white words. Proposed: white, as it stands apart from the bar and from dark pictures.
2. **Phone menu.** The full width under the bar, in Navy. Proposed: yes.
3. **Tablet.** The menu button there too, instead of today's second row. Proposed: yes.

## What was tried

27 December 2026, on the draft Header as the website renderer writes it, at Desktop, Tablet and phone widths: Chrome and WebKit (Safari's engine), and in both the older
browser's way. Opening, one at a time, closing by Escape, outside and link, and a dropdown inside the phone menu worked. Opening by pointing was seen in Chrome only, as the
WebKit trial could not move a pointer. **Firefox was not run**, and no real phone; both are for the staging proof (Order, 4).

## Not in this

- A Header that stays at the top while scrolling, menus made from the site's pages, a second level, and marking the page one is on.

## The row when it is pointed at (Owner, 30 December 2026)

Menu, Settings, Content, **Row hover**: None or **Underline, others fade**, for all devices. With nothing chosen, None.

- Pointing at an entry in the row draws a line under its words from left to right in 0.6 seconds. Once 80% of the line is drawn, 0.41 seconds in as it eases, the other entries start to go to 40%, as the groups of the full screen menu do. Leaving it takes the line back and the others return.
- The line is 1 pixel, 4 below the words, in the words' own colour, and takes no room, so nothing moves.
- Nothing more happens once the line is whole. A line that moved as waves or water, and words that then turned over one time, were both tried the same day and removed (Owner).
- The keyboard does the same once the entries are links. Where less motion is asked for the line and the fade are there at once. What is behind the button does not do it.
- CSS only: `website-row-hover.css`, marked `data-wex-row-underline`. Scuba's saved Header has it on.
