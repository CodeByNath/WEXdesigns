# 0041: Admin Modal Editor Shell

## Status

Accepted — Owner-directed, 1 December 2026.

## Context

Editing one record, starting with a Foundation colour, needs a focused editor
that is part of the Admin Station and looks like the Drawer.

## Decision

1. **Shell.** A centred frame with a Header, Body and Footer over the Admin
   Body, on the Overlay Glass mode (`admin-station-modal-editor.js`). The
   requester supplies the label, the Body and what the actions do.
2. **Drawer styles.** Header, Footer, menus and buttons carry the Drawer
   classes. No new tokens or Global Component registration.
3. **Header.** The label of what is being edited, a three-dots menu of the
   other modes, and Close (x).
4. **Modes.** Default 580px, Wide 720px (offered only where it is wider than
   Default) and Full width. Never narrower than the content or wider than the
   Admin Body. Default and Wide keep the 14 : 11 shape of the Owner's reference
   as a minimum height and grow to the available height; Full width takes all
   of it. Each opening starts in Default.
5. **Footer.** The Drawer's left chevron (undo one change) and one split button
   listing Publish, Save and Reset. The button names the next action: Publish
   when it applies, otherwise Save, otherwise Reset; an untouched record shows
   a disabled Publish.
6. **Closing.** Close, Escape, an outside click or choosing another page closes
   it, as with the Drawer. Changes are kept for the session and are not saved.
7. **Focus.** While open, the Admin Body behind it is inert.

## Not decided

A save or failure message, and mode memory between openings.
