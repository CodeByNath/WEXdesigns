# 0049: WEX Reusable Compositions

## Status

Accepted — Owner-directed, 26 December 2026. The first step is built: independent copies as Components and Templates, and pages in the
Editor. Linked instances, Style Sets, Widgets and display conditions are not; each comes at the Owner's word.

## Context

The template Editor composes elements in the Main wrapper and in Divs, and a template is stored as one tree of them
([ADR 0047](0047-wex-template-configuration.md)). That composition can be used only where it was made.

## Decision

1. **One composition system.** What is built in the Editor can be saved and becomes a building block in the same Editor. There is
   no separate Component, Widget or Template builder.
2. **Kinds differ by what they do**, never by architecture:

   | Kind | Responsibility |
   | --- | --- |
   | Style Set | Reusable styling preferences |
   | Component | Reusable composition of elements |
   | Widget | Component with added behaviour or dynamic data |
   | Template | Reusable section or page composition |
   | Page | Actual website destination |

3. **One foundation.** All use the same Element registration ([ADR 0046](0046-wex-element-registration.md)), Foundation, Editor and
   website rendering ([ADR 0048](0048-wex-website-css.md)). A Widget may need a contract for its behaviour, never a visual system.
4. **Two ways to reuse.** A linked instance follows its original. An independent copy is a structure of its own.
5. **Identities are never shared.** Each element in a copy gets a new permanent identity. A linked instance has an identity of its
   own and names its original.
6. **Actions.** A layer's three dots hold Move, Swap, Rename, Duplicate and Delete, and for a Main wrapper or a Div also Save as Template, where
   its kind is chosen: Component, or a website part. Its pencil is Edit. The last Main wrapper cannot be moved, swapped or deleted.
7. **Where they are listed.** The Editor's tabs are Layers, Editor and Templates (replacing Global and the earlier idea of a tab after
   Advanced), and the website's pages are inside Editor, so a website is built from one place. The Templates modal lists each kind under its section, and Components.

## Built

- **Storage.** The record and host adapter of ADR 0047. A Component is a template of kind `component`, a page one of kind `page`. The
  host's `list` gives what is stored; without it only what is saved while the page is open is listed.
- **Copies.** Elements get new identities both when saved and when used. A saved Div is kept inside an empty Main wrapper; that wrapper is
  left out when it is used inside something. A Main wrapper with choices of its own, used inside something, becomes a Div with them, so
  without the page padding a Main wrapper has.
- **Sections.** A template has one Main wrapper or more, with no gap between them. The plus under the last one, outside them all, offers
  New section and From template.
- **Choosing a place.** Move, Swap and using a template are answered by a click, nothing is held down. The layers are held still, the rest is
  at 50% and what is pointed at is full with the blue outline, in Layers and on the page alike; a line of help says what to click. Move
  takes the place of what is clicked, which makes room, also when it is the very next one, or goes into an empty Div; Swap exchanges the two. Cancel or Escape leaves all as it was. Each is one
  step for Undo.
- **Names.** Layers show no numbers: several may be called Main wrapper. The user may rename any layer. That is a label only, stored as
  `label`; WEX tells layers apart by their permanent identity, which is never shown, and a website never gets the label. A copy keeps
  the name. An empty name brings back what the layer is called anyway (Owner-directed, 26 December 2026).
- **Several of a kind.** Add New takes a name, so there may be more than one Header.

- **Pages in Editor.** The Editor tab is where a layer is edited; its pencil and a click on an element open it too. At its top is a dropdown of every
  page and template, by section, with New page under Pages; the layer dropdown is under it. What is chosen opens in the same place, so the
  layer dropdown has its layers at once, and the user stays in Editor (Owner-directed, 26 December 2026, replacing the Pages tab). Every
  website part is listed. Unsaved changes in what was open are kept until the editor is left.
- **Cards.** A card's three dots hold Edit, Rename, Duplicate and Delete, in the menu a layer has. Its trash can and the menu's Delete open the
  one question on its own over the page, with Cancel (Owner-directed, 28 December 2026): there is no Undo. Deleting takes what was saved and what was published; copies already used elsewhere are their own and stay.
  Delete waits until the host can do it (Owner-directed, 26 December 2026).
- **Add New is apart from the templates.** The sections list the templates that were made or sent, and after them, for each kind
  that has none, its sketch, so what is missing is seen and started there (Owner-directed, 28 December 2026). Add New, a button in the Templates header in place of
  the three dots, shows every kind's sketch instead; a click on one opens a blank template of that kind at once, and it is named with Rename. The
  same button is then Back, which returns; it is neutral, and the sketches have no plus. With no template yet Templates opens on Add New, otherwise on the templates. This replaces each kind's first card being its sketch
  (Owner-directed, 28 December 2026).
- **The Templates tab.** It shows the one list the Templates modal has, under each kind's heading: the kind that is open first, then Components,
  then the rest in the modal's order. A kind with nothing saved is left out. Searching comes later (Owner-directed, 26 December 2026).
  Save keeps everything built in the open template, a heading included, in that template and makes no other one. So a website part's own
  template is not in this tab once saved; what Save as Template, Add New or Duplicate made is (Owner-directed, 27 December 2026).
- **Dragging a layer.** In Layers a row is dragged to its place, with the marks of the page: the thick line where it lands, the blue outline on
  the layer that takes it in, the rest at 50%. The upper and lower part of a row are beside it; the middle of a Div, and all of a Main wrapper,
  is inside it. On an open Div the lower part is the place before what it holds. A closed one opens when held over, and the list scrolls at
  its ends. The rules are those of the page: Main wrappers only among themselves. A press without a move is a click, Escape cancels, and it is one step for
  Undo. Not by touch, which scrolls the list; Move and Swap stay (Owner-directed, 26 December 2026).

## Not decided

- What may be changed on a linked instance, when a change to the original reaches a published page, and what happens to its
  instances when the original is deleted.
- How a composition is kept from holding itself.
- What a Style Set holds here, and how it differs from the Business Style Set that ADR 0048 leaves room for.
