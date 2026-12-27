# 0050: WEX Foundation Settings Contract

## Status

Accepted — Owner-directed; Reviewer verdict 27 December 2026: Proceed with safeguards. It extends
[ADR 0040](0040-wex-foundation-profile-contract.md). A Studio that writes version 2 is released only
once QSD confirms it accepts it.

## Context

A business's Foundation profile holds colours only, and both WEX and its host refuse any other field. The Owner wants the type,
padding and gap defaults on the Foundation page to be the business's own, chosen from what the Element registration
([ADR 0046](0046-wex-element-registration.md)) already has, without a change in the host for every setting added later.

## Decision

1. **Targets are registered.** `foundation` in the registration lists what may have defaults of its own: the twelve types (Size,
   Weight, Style, Line height), `main-wrapper` and `div` (Padding) and `items` (Column gap, Row gap). Each names registered
   properties by id. A type is `fixed` to its own type, so its limits hold: only the weights it has.
2. **Version 2 adds `settings`.** `wex-foundation-profile@2` is version 1 and `settings`: target, then scope (`desktop`, `tablet`,
   `mobile`, or `all` for a property that cannot differ by device), then property, then the chosen code. No token, value or CSS.
3. **Only what changed.** What is back at the WEX value is left out, and no level is ever empty: `settings` itself is then absent.
   So nothing in it can come back from a host as an empty list.
4. **Bounds.** Keys are lowercase words joined by hyphens, begin with a letter and have up to 120 characters; a level has up to 64.
   Beginning with a letter keeps a host from reading an object as a list.
5. **Two checks.** The schema, and the host, check the shape. `unregisteredInFoundation` in WEX checks the choices. A setting that is
   not registered draws nothing and is kept: a newer Studio may have written it. So a new property or target needs no new
   version and no change in the host. An id is permanent: never renamed, never given to something else.
6. **Which version is written.** Version 1 while a record has no settings and was not read as version 2; otherwise version 2, also
   after every setting is reset. The saved and the published record each have their own version.
7. **No step back.** The host refuses version 1 where version 2 is stored, in the saved and the published slot alike. Otherwise a
   Studio page opened before would remove the settings with its next colour.

## Upgrade and rollback

| Order | Step | What may be stored after it |
| --- | --- | --- |
| 1 | A Studio release that reads version 2 and keeps its settings, but cannot change one | Version 1 only |
| 2 | The host accepts both versions, with decision 7 | Version 1 only |
| 3 | A Studio release whose Foundation page changes settings | Version 2 |

- Steps 1 and 2 may change places. Step 3 waits for both.
- After step 3 the Studio may go back to the release of step 1: colours still work and the settings are kept.
- Before that release (pointer 515 and earlier) a Studio cannot read version 2. It shows the WEX colours, saves nothing over the record
  and loses nothing. Going back that far needs an earlier version 1 record restored on purpose.
- The host may go back only while no version 2 record is stored, or if it still returns one as it is.

## How the settings are drawn and changed

- **One set of rules.** The WEX token, then this profile, then a style set (reserved), then the element's own choice. Each rule that
  gives a type, the default padding or the default gap names `--wex-admin-template-foundation-<target>-<property>` before its WEX token;
  the generated website CSS has the same rule with `--wex-business-foundation-*` ([ADR 0048](0048-wex-website-css.md)).
- **One reading.** `foundationValues` turns the settings into those names for one device, for the Editor and the website alike. The value
  is the registered choice's token. A smaller device follows the wider ones.
- A Size without a Line height has lines as high as its letters need, as a Text's own Size has.
- The Main wrapper's Padding is on every side; at the WEX value it stays 8 above and below and the page padding at the sides.
- **Editors** (Owner's choices, 27 December 2026). Each type's edit button, Paddings and Gaps open the Admin Modal Editor with the template
  Editor's section, rows, controls and devices. Only registered choices are offered; nothing is typed. Paddings has Main wrapper and Div.
- **Records.** Each target is one record of the profile, with its own undo steps. Save and Publish write all targets of the open editor in
  one write, and nothing else that is unsaved. Reset takes them back to the WEX values as one step.

## Not decided

- What Content Width and Border do. They are no targets. Break Points stay read only.
- Two people changing the same record at once: the last save still wins.
