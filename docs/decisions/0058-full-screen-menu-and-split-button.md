# 0058: A full screen menu and a split button

## Status

Accepted — the Owner approved the drawn design on 28 December 2026 and it was built the same day. Not released. It adds to [ADR 0055](0055-menus.md) and
[ADR 0057](0057-header-on-scroll.md), and replaces the table of scuba's Header in the second. The behaviour is that of the Owner's Quack'R'Duck site, looked at on its staging site.

## In short

Once scrolled, scuba's Header is the same small bar on every device: the plus, the logo and Book Now. The plus opens a short list. **More**, the last in that list, opens every page on the
whole screen. A button can also have two parts: the button is a link, and the arrow beside it opens its own list. Scuba's **Book Now** had them at first and is one button since (Owner, 28 December 2026).

## In the Editor

| Where | Setting | Choices |
| --- | --- | --- |
| Menu, Settings, **Full screen** | Full screen menu | On or Off, for all devices; Off at first |
| The same, shown while it is on | Button opens | What is behind it, as at first, or Full screen menu, for all devices (Owner, 31 December 2026) |
| The same | Highlight | A colour, by device: the chosen tab and the headings |
| What a Menu holds, Advanced, **In the menu** | Place | In the row, Behind plus or, new, **Only in More**. By device |
| Dropdown, Settings, Content | Opens by | Whole entry, Arrow only, Only in More (30 December 2026) or Below the Header ([ADR 0063](0063-pages-below-the-header.md)), for all devices |
| What a Header that shrinks holds, but not in a Menu, Advanced, **When shrunk** | Show | On or Off, for all devices; On at first |

- **A Dropdown may stand in a Div too**, not only in a Menu. Still never in another Dropdown or Menu, at any depth.
- **Arrow only** needs an icon at the end of the entry. It becomes the button that opens the panel, and the rest of the entry is the Dropdown's link. With Whole entry, or with no such icon, a link chosen
  on the Dropdown is not used, and the Editor says so beside it. Until a link is chosen the main part is plain words.
- **Only in More** (Owner, 30 December 2026): in the row the entry is plain words, or a link once one is chosen, with no icon at its end and nothing that opens. Its pages are its group in the full screen menu as before.
  Scuba's saved Header had it on Certified Dives and PADI Courses until 31 December 2026; Introductory Scuba is one experience, so it has no pages under it (Owner, 30 December 2026). With Full screen menu off it opens as Whole entry does, so that no page is lost.
- **Button opens, Full screen menu**: the menu button opens it at once, on every device. Once the Header has shrunk its button still opens what is behind it, and so does every one without the website's script. Scuba's saved Header has it.
- With Full screen menu off, an entry set to Only in More is behind the plus. No entry is ever lost.
- More looks as the first Dropdown of the list does, and is not made or chosen by hand. The canvas does not draw it while editing; Preview does.

## The full screen menu

Tabs are along the top with a cross beside them, and the groups are below. Each Dropdown of the Menu is a group with its words as the heading; all else is in the last group, **Other**, or **Contact** where the Menu's **Other is called** says so, as scuba's does (Owner, 31 December 2026), but what stands before the first Dropdown in the Menu is in the first group, **Intro** (Owner, 31 December 2026). Either can show pictures ([ADR 0062](0062-pages-with-pictures.md)). Groups are at most 728 pixels wide. Every line in it, between the groups and around tabs and cards, is the light accent at 30%; a group has its line below it only while it is folded (Owner, 31 December 2026).

| | Tablet and Mobile | Desktop |
| --- | --- | --- |
| When it opens | The first group is open | All are open |
| Pressing a tab | Its group goes to the top and opens, the others fold | Its group comes into sight, as below; the order stays |
| Pressing a heading | It opens or folds where it is, and an opened one comes into sight, as below; several may be open | The same |
| Scrolling | Tabs and cross stay. The highlighted tab is the group being read. The order stays | The same |

**An opened group comes into sight** (Owner, 31 December 2026). One wholly in sight stays. Cut off below, it moves up until its last item is at the bottom of the screen; cut off above, its heading comes right under the tabs.
One too high for the screen has the start of its first content brought near the middle, so that it has the lower 60% of the screen, unless it is higher already. The movement is smooth, or at once where less motion is asked for.

**With a mouse one group is lit and the others are at 40%** (Owner, 28 December 2026, as on the Quack'R'Duck menu): the first when it opens, then the one under the pointer; off the list all are full again. A tab and the keyboard
take the light along. Never on a touch screen. The change takes 0.3 seconds, or none where less motion is asked for.

## On the website

- **In the same script.** The release's one script now also has [website-full-menu.js](../../apps/web-runtime/src/website/website-full-menu.js). A host has nothing more to load, mark or say: `'scroll'` in `websiteDraws` means that the
  script is there, and Publish refuses a full screen menu without it. The part's shape is the same.
- **Without the script there is no More**, and every entry is in the plus list. A split button needs no script.
- The full screen menu is written from the Menu's own entries, so nothing is entered twice. Other templates are written byte for byte as before.
- It is a dialog: the keyboard stays in it, Escape and the cross close it, and the page behind does not scroll.

## Scuba's Header

Set in the kit's saved Header; the published one is as it was.

- **Desktop, at the top of the page:** the whole Header with its six entries. **Tablet and Mobile, from the start, and every device once scrolled:** the plus, the logo and Book Now.
- **Logo:** one group with an Image, for the business's present round logo, and its name as Text: QSDC and Queensland Scuba Dive Company. Once scrolled only the Image is there. On Mobile the name is hidden from the start: there is no
  room for it beside Book Now. The Image is a placeholder, and the words are in WEX's font, not the brush letters of the mock-up.
- **Behind the plus:** Try Scuba, Snorkel, Certified Dive, PADI Courses and More. They are pictures side by side since [ADR 0059](0059-picture-menu.md), More is an arrow after them, and their pages are in it.
- **In More:** Try Scuba, Certified Dive, PADI Courses, and Other with Snorkel, Private Charters and Contact. The highlight is white, as the words behind the button are, so both menus look the same (Owner, 28 December 2026).
- **Book Now:** its link is empty until the page with all activities is there. One button, with no arrow or list: the Owner took the split off this Header on 28 December 2026. The split button itself stays in the Editor.
- **Corners:** Book Now is Round, the same `9999px` pill as the bar once scrolled (Owner, 29 December 2026; saved composition only, no release yet). Previously Book Now was Large, 12 pixels; the bar has been Round since 28 December 2026.

## What was tried

28 December 2026, in the app's browser (Chromium), with scuba's saved Header at 1440, 1300, 1024 and 375 pixels: the bar, both lists, More, tabs, headings, scrolling and closing. **Not run:** Safari, Firefox and a real phone. They are for the proof on staging.

## Not in this

- Waves, pictures or other decoration in the full screen menu, and words of one's own for More and Other.

## Group label (Owner, 31 December 2026)

The first group's fixed label, formerly Intro, is Diving and Snorkelling in both its tab and heading. No new setting is added. The later trial connecting the shrunk plus directly to More and Book Now to the four-picture panel was reverted at the Owner's request; the previous button behaviour remains.
