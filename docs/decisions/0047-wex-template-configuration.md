# 0047: WEX Template Configuration

## Status

Accepted — Owner-approved, 26 December 2026, as the template structure of
[ADR 0046](0046-wex-element-registration.md). The CSS that draws it on a website is
[ADR 0048](0048-wex-website-css.md).

## Context

A template lived only on the open page and was lost on a refresh. Its elements had a running number that began again on
every page. The Owner decided that WEX edits and the other system stores and publishes.

## Decision

1. **One record.** `wex-template-configuration@2` in `@weerax/schemas` holds a template's `id`, its `kind`, a `name` where the user gave
   one, and its `roots`, the Main wrappers in order ([ADR 0049](0049-wex-reusable-compositions.md)). The first version had one, as `root`; it is still
   read, never written. Each element has its identity, type, own content, the `label` the user
   gave it, if any, chosen settings and children in order.
   A Div, a Text, an Image and an Icon may have a `link` (ADR 0046).
   A Text's words are `{ kind: 'static', text }`, so words from a connected system can be another kind later. It holds registered choices by
   code for `desktop`, `tablet`, `mobile` or `all`; an absent one inherits. A colour the business added is
   `added-` and its id, and a size the user typed is `320px` or `50pct` (ADR 0046). No token value, token name or CSS.
2. **Permanent identity.** An element gets `el-` and 16 random characters when it is made (80 bits), and keeps it when it is
   moved, saved, opened again, or put back by Undo. Its place and its label are never its identity. It is local to
   the template, not a platform allocation ([ADR 0013](0013-wex-ui-platform-identity.md)). A kind's own template has the kind
   as its id; one made with Add New gets an id of its own.
3. **One state.** The canvas stays the one state that Layers, the Editor and the body shell work on. `readTemplate` and
   `applyTemplate` are the only paths between it and the record.
4. **Host adapter.** `templateAdapter` in the Studio host options: `load(id)` → `{ template, published }`, and
   `save(template)` and `publish(template)` → `{ persisted: true, revision }`, already scoped by the host to one business. The
   saved template opens, or else the published one. `list()`, which a host may leave out, gives every stored template as last saved.
   `remove(id)`, which a host may leave out too, deletes the saved and the published one and gives a receipt.
5. **Save and Publish.** Publish saves first. Each is offered only when it has something to write, and is done only with a
   valid receipt: then `wex:admin-template-save` or `wex:admin-template-publish` carries the template and the receipt. A failure
   keeps every change and step and sends `wex:admin-template-persist-failed`.
6. **Never written over.** A stored template that cannot be read, has what is not registered, or arrives after a change was
   made here is not shown, and nothing is saved over it.
7. **Undo and Discard.** Undo goes back one step, also past a save. Discard goes back to what was last saved.

## Not decided

- What the user sees when a save fails or a template cannot be read; today nothing on screen says so.
- Rollback, working with others at once, and content for Icon.
