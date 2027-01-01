# Contract for QSD: Connections in the Studio

Prepared 1 January 2027. Decision: [ADR 0064](../decisions/0064-studio-connections.md). Records: `packages/schemas/src/connections/studio-connections.schema.ts`.
Written against QSD's `docs/code-map/studio-connections.md` at `28e25aa`. It is in Studio 539, `wex-studio-v1-9da9e8bda716ec235f7903d3ddb34fc219dbca8c`, released 1 January 2027, and in every later one.

The Studio gets its own screen for approvals, in place of QSD's plain dialog. QSD keeps its rules, routes, storage, permission check and wording.

## 1. The adapter

A new, optional member of `globalThis.wexStudioHostOptions`, given before the Studio's script runs:

| `connectionAdapter` | Does |
| --- | --- |
| `load()` | `GET studio/connections`, resolves with the shape below |
| `decide(id, decision, offer)` | `PUT studio/connections/{id}` with `{ decision, offer }`, resolves with the same shape, read again |

```json
{
  "mayDecide": true,
  "connections": [{
    "id": "scroll", "name": "Moving Header and full screen menu",
    "about": {
      "provider": "…", "purpose": "…", "resources": "…", "runs": "…",
      "permissions": "…", "ifApproved": "…", "ifDeclined": "…"
    },
    "status": "active", "reason": null,
    "decision": { "is": "approved", "by": "A name", "at": "2026-12-31T00:00:00+00:00" },
    "offer": "…"
  }]
}
```

- Every field shown is there, and no other. This is QSD's answer of today with one change: `about` has fixed names in place of labels.

| QSD's label | Name |
| --- | --- |
| Provider | `provider` |
| What it is for | `purpose` |
| What it uses | `resources` |
| Where it runs | `runs` |
| Data and permissions | `permissions` |
| If you approve | `ifApproved` |
| If you do not | `ifDeclined`; it stands under "If you do not approve, or stop", so say also what stopping does |

- The words are shown as plain text, at most 2,000 characters each. One with a part missing, empty or too long makes the whole answer unreadable.
- A part of a release that QSD does not know: `id`, `about` and `offer` are `null` and `status` is `unavailable`. `about` is no longer `{}`.
- `id` is the name that `websiteDraws` has for it, so that a refused Publish can point to the approval.
- `at` is an ISO time with its zone. `by` is `null` for someone who is no longer there.
- **Reject with an `Error` whose message is QSD's own sentence**, as with the 409 "This was changed since you opened it…". The Studio shows it and calls `load()` again.

## 2. What stays with QSD

- `manage_options`, the forgery check and the `offer` are checked at each decision. `mayDecide` only says which buttons to show.
- **`websiteDraws` is still changed in place by QSD**, after `load()` and after `decide()`, before they resolve. WEX never changes it.
- Changing the names in `about` changes no terms. If QSD's offer is made from the words or the labels, keep it the same, so that nobody is asked again for nothing.

## 3. QSD's own dialog

Keep it for older releases, which know nothing of the adapter, and for going back to one. WEX sets `data-wex-studio-connections="ready"` on the mount
when it is mounted with a usable adapter. Once the Studio is mounted (`data-wex-studio-host="mounted"`):

- With `ready`: no dialog, no button of its own, and no opening by itself.
- Without it: as today.

`studio-connections.js` still applies the answer to `websiteDraws` in both.

## 4. To check on staging

1. An administrator with nothing decided: the Studio asks once when it opens. Close, reload: it asks again. Not now, reload: it does not.
2. Approve, then publish a moving Header without reloading. Stop using it, publish again: refused, with the way to Tools, Connections.
3. Two tabs: decide in one, then in the other: refused with QSD's sentence, and the new state is shown.
4. An editor who is no administrator: can read it, has no buttons, and is not asked.
5. Go back to the earlier release: QSD's own dialog is there again, and decisions are kept.
