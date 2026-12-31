# 0041: Admin Modal Editor Shell

## Status

Accepted — Owner-directed, 1 December 2026.

## Context

Editing one record, starting with a Foundation colour, needs a focused editor
that is part of the Admin Station and looks like the Drawer.

## Decision

1. **Shell.** A centred frame with a Header, Body and Footer over the Admin
   Body, on the Overlay Glass mode (`admin-station-modal-editor.js`). The
   requester supplies the label and icon, the Body and what the actions do.
2. **Drawer structure.** Header, Footer, menus, buttons and the mode handle
   carry the Drawer classes and follow the Drawer behaviour (Owner-directed,
   1 December 2026). No new tokens or Global Component registration.
3. **Header.** The icon tile and label, a three-dots menu of the record's own
   options (Reset or Remove, see
   [0040](0040-wex-foundation-profile-contract.md)), and Close (x).
4. **Modes.** Default 580px, Wide 720px (only where it is wider than Default)
   and Full. The handle on the left edge changes mode with the Drawer's drag,
   pull and arrow keys (`admin-station-mode-handle.js`, shared by both). Being
   centred, it grows evenly on both sides. Pulling narrower than Default closes
   it. Filling the width, the handle sits on the Sidebar seam. Default and Wide
   keep the 14 : 11 shape of the Owner's reference as a minimum height. Each opening
   starts in Default.
5. **Footer.** Cancel at the start. At the end, Undo (one change back) and one
   split button listing Publish, Save and Discard. No Previous or Next
   (Owner-directed). The button names the next
   action: Publish when there is something to publish, otherwise Save. With
   nothing to publish or save it is a disabled Publish. Discard goes back to
   what was last saved, reverting the session.
6. **Sidebar.** It lives in the main area and shares the width with the Sidebar
   as the Drawer does: a pinned Sidebar narrows it, a hovered Sidebar lies over
   it, and the Sidebar's own controls do not close it. In the compact view the
   open Sidebar takes its place.
7. **Closing.** Cancel, Close, Escape, an outside click or choosing another page
   closes it. Changes are kept for the session and are not saved.
8. **Focus.** While open, the Admin Body behind it is inert.

## Not decided

A save or failure message, a status pill in the Header, and mode memory between
openings.

## Sections layout — 6 December 2026

A requester may ask for `layout: 'sections'`: the Modal then hosts the service
Drawer's Full frame (navigation, main content and connections shells) through
the Drawer's own layout rules, and its body takes a fragment of those shells.
First used by the template editor ([0043](0043-admin-templates-workspace.md)).

A requester may also choose the opening `mode` (Default when it does not exist
at that width); the template editor opens in Full.
A requester that only presents may leave the footer out (`footer: false`).

## Per-requester Header — 7 December 2026

Each requester sets its own modal's options; one requester's choice changes no
other modal and the defaults stay as above. A requester may leave Close out of
the Header (`dismiss: false`); Escape, an outside click and narrowing past the
narrowest mode then do not close it either, and only choosing another place in
the Sidebar does. Templates does (Owner-directed): it opens straight from the
main navigation, so closing would leave an empty page. The
service Drawer is locked and has no such option.
A requester may also add its own content to its options menu (`options`); Templates
adds Add New there.
A requester that takes a decision and saves nothing may bring its own footer buttons
(`choices`, ADR 0064); Cancel then reads Close. Connections does.
