# 0061: An Icon and words that turn, and a button that fills, when pointed at

## Status

Accepted — Owner-directed, 30 December 2026, for scuba's **Book Now**. Built the same day, not released. It adds to [ADR 0046](0046-wex-element-registration.md).

## In short

Pointing at Book Now fills the button with a bubble, as the pictures in the Menu do ([ADR 0059](0059-picture-menu.md)). Once it is full (Owner, the same day; at first all was at once) the calendar turns up like a cube, and the side that comes up from below is a calendar with a check mark. At the same time the words BOOK NOW turn as a cube the other way, falling, to **DIVE IN!** Clicked, the bubble bursts. Leaving it puts all back.

The words first shook a little after the turn; the Owner took that out the same day.

**On trial** (Owner, 30 December 2026): both are reversed, so the calendar falls to the one with the check mark and the words turn up. The rest of this record describes them as they were before the trial.

## In the Editor

- Icon, Settings, Content, **On hover**: None or **Cube to checked calendar**, for all devices. With nothing chosen, None.
- Text, Settings, Content, **On hover**: the words it turns to, typed under its own. Empty, it stays as it is.
- Div, Settings, **On hover**, **Bubble**: On or Off, for all devices. Off with nothing chosen. A Main wrapper does not have it.
- The canvas shows the Icon and the Text still. Preview shows it turn.

## On the website

- **What sets it off** is the element the Icon is in, so the whole button. An Icon directly in the Main wrapper turns only when it is itself pointed at.
- The cube turns in 0.45 seconds. In a button with a bubble it starts when the bubble is full, after 0.85 seconds, so all is done after 1.3; without one it starts at once. Leaving turns it back at once.
- **The words** turn with the Icon, in the same time, about a cube one line deep. They need no Icon beside them. The Text is always as wide as the longer of its two words, so the button never changes size; the shorter are in the middle.
- **The keyboard** does the same once the button has a link and can be reached. A touch screen has no pointing, so nothing moves there.
- **Where less motion is asked for** the checked calendar is there at once, without a turn, and there is no bubble.
- **The bubble:** a small one comes up from the button's lower edge, swells and spreads to the button's own shape in 0.85 seconds, behind the Icon and the words, and stays while it is pointed at. It takes no room, so nothing moves.
- **Clicked, it bursts:** drops fly out past the button's edge and are gone in half a second. A link opens at once. Another comes once the pointer has left and come back. The website's script marks the click (`data-wex-bubble-popped`); without the script it fills and does not burst.
- **Kept** as `hover` beside `text` in the Text's content (`wex-template-configuration@2`), absent when there is none. A host that checks templates with an earlier `@weerax/schemas` refuses one that has it, so it takes the release first.
- The turns are CSS only. The burst is in the website's one script, which a host with a Header that stays on screen has already. A template without it is written byte for byte as before.
- The calendar with a check mark is drawn by WEX from the Studio's own calendar, as Heroicons has none. It is not one of the icons to choose.

## Scuba's Header

Chosen in the kit's saved Header. The published one is as it was, so it is not sent.

## What was tried

In the app's browser (Chromium), Preview of scuba's saved Header with a mouse: the turn, the bubble filling, its burst on a click, and the turn back. The words fall to DIVE IN!, and the button is 136.39 pixels wide in every frame of it. **Not run:** Safari, Firefox, the keyboard (Book Now has no link yet) and a real phone.
