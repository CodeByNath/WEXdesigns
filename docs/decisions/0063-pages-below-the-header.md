# 0063: Pages in cards right below the Header

## Status

Accepted — the Owner asked for it on 31 December 2026, for scuba's Certified Dives and PADI Courses on Desktop, and it was built the same day. Not released. It adds to [ADR 0055](0055-menus.md),
[ADR 0058](0058-full-screen-menu-and-split-button.md) and [ADR 0062](0062-pages-with-pictures.md).

## In short

Pointing at a section in the Header's row shows its pages right below the Header, over its whole width, as cards with a square picture at the left and the words beside it.

## In the Editor

- Dropdown, Settings, Content, **Opens by**, **Below the Header**, for all devices. The pages are those of its Panel, held once: the same are its group in the full screen menu.
- The Panel's Background and Padding are the panel's. How its pages stand in the full screen menu, **Pages**, changes nothing here.
- It is for a Menu that has a row and a button. In a Menu that is drawn once, and in what is behind the button, it opens as Whole entry does.

## On the website

- **The cards** are those of Pictures beside words, each picture 96 pixels and square whatever the Image's Width and Shape. Four beside one another; fewer are as wide, in the middle. The panel's cards are at most 1200 pixels wide together.
- **A mouse** opens it by being on the entry, and it stays while the mouse is on the entry, on the way down or on the panel, and 200 milliseconds after. Going to another section shows that one at once.
- **A press** by keyboard or finger opens it too, and Escape or a press elsewhere closes it. An entry with a link is that link; the keyboard then opens the panel by being on it.
- The entry has no icon. The line under it and the fading of the others (ADR 0055) stay while the panel is open.
- CSS only, in `website-below.css`; the marks are `data-wex-below` and `data-wex-below-panel`. Tablet and Mobile have no row in scuba's Header, so nothing changes there, nor in a Header that has shrunk.
- **Not done:** one that a mouse opened by pointing does not close on Escape, only by moving away. A page's picture is on the page twice, as one file.

## Scuba's saved Header

Certified Dives and PADI Courses have it; their Panels are navy with a Padding of 24 on Desktop. `header.published.json` is as it was.
