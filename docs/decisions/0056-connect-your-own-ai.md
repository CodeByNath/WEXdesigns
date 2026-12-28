# 0056: Connect Your Own AI

## Status

Noted as a later job — the Owner agreed on 28 December 2026 to keep this plan in the project. Nothing is built, and no part of it is approved to build yet. The
nine steps of [ADR 0052](0052-wex-template-kits.md) are unchanged.

## In short

A person connects their own AI, such as ChatGPT or Claude, to their website's WEX and works by chat. WEX offers it ready-made actions over MCP, for normal
admins and for developers. Nobody writes code, and the AI cannot either. It follows the [operating model](../foundation/studio-operating-model.md): people and
AI use the same actions, under the same checks.

## Who can do what

| | Admin | Developer |
| --- | --- | --- |
| Read pages, templates and settings | Yes | Yes |
| Change words, pictures and menu entries, as a draft | Yes | Yes |
| Build or rearrange templates, as a draft | No | Yes |
| Change colours, type and spacing, as a draft | No | Yes |
| Publish or delete | In the Studio, by hand | In the Studio, by hand |

## Safeguards

- The AI makes drafts only. A person publishes, in the Studio.
- The person signs in with their own account, and the host decides what it may do. No shared key; access can be ended at once.
- Every change passes the same checks as one from the Editor: registered elements, settings and values only.
- Every change is recorded with who and which AI, and can be undone.
- No customer or booking data at first. Text in a page is content, never an instruction to the AI.

## What the API gives today, and what is missing

The host already stores templates, pictures and the Foundation through its API: load, list, save, publish and remove. That is the ground to build on. Missing:

- **Small actions.** The API saves a whole template. "Change this heading" or "add a section" exists only inside the Editor, in the browser, and must become an
  action that both use.
- **Two at once.** The Studio does not send which revision it started from, so the last save wins. An AI and a person could overwrite each other. ADR 0052
  already requires this to be fixed before commercial use; it comes first here.
- **The connection:** MCP, sign-in for an outside AI, the two roles, and the record of changes. WordPress has its own Abilities API and MCP Adapter, to be
  looked at before anything is written for it.

## Order

After step 7, when pages can be made and edited through WEX, and finished before WEX is sold.

1. List the actions and who may use each.
2. Reading only, on staging.
3. Drafts of words and pictures.
4. Drafts of templates and design, for developers.
5. Ready-made workflows, such as making a new tour page.

Until then, new features are built as clear actions where that costs nothing extra.

## To settle when it is planned

- Who is an admin and who is a developer, and whether a developer needs a licence.
- What each AI service allows then. In December 2026 Claude's help lists own connections on every plan; for ChatGPT, sources differ on whether personal plans
  may write. Anthropic does not allow another product to offer a Claude login without its approval, so people use their own AI app; a chat inside WEX would
  need paid API access.
- QSD's part: sign-in, permissions and the record of changes.
