# 0054: A kit brings its colours

## Status

Owner-directed, 27 December 2026: brand colours are added beside the root colours, WEX builds the whole base, and the business carries on from there. Built in
the Studio; not released. It extends [ADR 0052](0052-wex-template-kits.md) and uses the profile of [ADR 0040](0040-wex-foundation-profile-contract.md) as it is.

## The two ways compared

| | Built in WEX and sent (chosen) | Set up in the business's Studio |
| --- | --- | --- |
| A sent template | Has its colours when it arrives | Refers to colours that are not there until someone adds them by hand |
| The next business | Starts from a copy of the kit | Starts again |
| Later changes | The business's own; WEX's newer ones only where it changed nothing | The business's own |

The second is not lost: it is what the business does after the kit has arrived.

## Decision

1. **The Foundation is the brand's layer** between the WEX root tokens and the templates. A template names a colour, not its value, so a change in the Foundation
   reaches every template that uses it. Neither the root tokens nor the Studio's own look change.
2. **Brand colours are added colours,** under Custom Base colours, each with an id that stays (`brand-navy`). The kit changes no root colour.
3. **A Studio release sends the added colours** that are published in the WEX Studio, each with every version WEX published. A build stops when a published template
   uses one that is not published, or when the kit's Foundation changes a root colour or has type or spacing settings: those would change the
   business's whole website, and are not sent yet.
4. **They arrive as drafts,** among the business's own colours. Nothing is written by looking.
5. **Stored when needed.** Saving a template first saves the sent colours it uses; publishing it first publishes them. If the host does not confirm that, the template is not
   written either. Only those colours are written: other unsaved or unpublished changes of the Foundation stay as they are.
6. **The business's own wins.** One it changed, even only its name, stays. One it has exactly as WEX sent it shows WEX's newer value as a draft. Deleted there, WEX's is back
   after a reload, as with templates.
7. **Nothing new from the host.** It uses the existing Foundation and template adapters.

## Not decided

- Sending changed base and system colours, and type and spacing settings.
- Fonts: WEX has IBM Plex Sans only. Another needs its file and a licence for the web.

## The scuba kit's colours

Navy `#03154b`, Pink `#ff2781`, Yellow `#ffc30f` and Teal `#038793`, read from the Owner's designs and confirmed by the Owner on 27 December 2026. They are
published in the WEX Studio, so the next Studio release sends them.
