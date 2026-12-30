# 0062: Pages with pictures in the full screen menu

## Status

Accepted — the Owner approved the drawn layout and the eight drawings on 30 December 2026 and it was built the same day. Not released. It adds to [ADR 0058](0058-full-screen-menu-and-split-button.md) and
[ADR 0059](0059-picture-menu.md).

## In short

A group of the full screen menu can show its pages as pictures instead of a list of names: large ones, for places that sell by a photo, or small ones, for things to choose between.

## In the Editor

- Dropdown, Panel, Settings, **Full screen menu**, **Pages**: List, Small pictures, Large pictures or Pictures beside words, for all devices. With nothing chosen, a list as before.
- **A page is a Div with an Image and its words** in the Panel, one or two Texts. All of them are ordinary elements: the picture, the words, their type and colour, and the page's link are chosen as anywhere.
- **What is no Dropdown** can be pages too (Owner, 31 December 2026): Menu, Settings, **Full screen**, **Intro pages** and **Other pages**, with the same choices. Such an entry is a Div with an Image. With two
  Images, the first is the picture behind the button (ADR 0059) and the last is for the full screen menu alone; with one, it is in both.
- **Pictures beside words** (Owner, 31 December 2026): a card that lies down, its picture at the left as wide as the Image's own Width and square by its Shape, its words beside it. Two beside one another, on Mobile one under the other.
- How big a small picture is, is the Image's own Width. A large one is as wide as its page, and on Mobile as its own Width there, at most 40% of the page; its Shape says how high.
- The canvas shows the pages under one another. Preview shows them as the website does.

## On the website

| | Large pictures | Small pictures |
| --- | --- | --- |
| Desktop and Tablet | Two beside one another, each in a frame, its words below | Four beside one another, words below |
| Mobile | One under the other, words beside the picture (Owner, 31 December 2026) | One under the other, words beside the picture |

- Only the full screen menu does it: `data-wex-full-pages` on its group. A panel that opens elsewhere, and the list without the script, show the same pages as before.
- CSS only, in `website-full-pages.css`. The part's shape is the same, and a template without it is written byte for byte as before.
- **An Image with no picture yet** is a grey box in Preview and is not on the website.
- **Not done:** the pictures are not kept back until the menu is opened, as a website part cannot say so (`loading` is not in its closed list). The drawings are under 3.1 KB each; photos need it looked at before a release.

## Scuba's saved Header

- **Certified Dives**, large: Wonder Reef and Other Dive Locations. Both wait for the business's photos.
- On Mobile the pictures of Intro and Certified Dives are 96 pixels and square, as those of Contact.
- **Introductory Scuba and Snorkelling**, large, in Intro: each has its drawing behind the button and an empty Image for a photo in the full screen menu.
- **Private Charters and Contact**, beside words, in the last group, called Contact: each has an empty square Image.
- **PADI Courses**, small: Scuba Diver, Open Water, Advanced Open Water, Advanced + Wonder Reef, Rescue Diver and Dive Master, then Refresher and Dive Master Intern. Only the lengths that are known are there: 2, 3 and 10 days.
- None has a link yet. `header.published.json` is as it was.
