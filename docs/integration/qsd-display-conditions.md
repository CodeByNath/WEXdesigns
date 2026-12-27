# Contract for QSD: where a Header and a Footer are shown

Prepared 27 December 2026. Decision: [ADR 0053](../decisions/0053-display-conditions.md). It adds to
[showing a published template on the website](qsd-website-delivery.md), whose rules all still hold. Records:
`packages/schemas/src/composition/template-conditions.schema.ts`.

## 1. The adapter

Two new, optional members of `templateAdapter`. Add each only once all of it works; without them the Studio stays as it is.

| Member | Returns |
| --- | --- |
| `overview()` | `[{ "id", "published", "updated", "author" }]`, one for each stored template. `updated` is an ISO time with its zone; it and `author` may be left out |
| `conditions.list()` | Every stored record |
| `conditions.save(record)` | `{ "persisted": true, "revision": 1 }`, only once stored; otherwise it rejects |
| `conditions.places()` | The places of the website, below |
| `conditions.search(type, words)` | At most 20 `{ "id": "42", "name": "Dive sites" }` of that type with those words in the name. `id` is a text |

```json
{
  "schema": "wex-template-conditions@1", "template": "header",
  "conditions": [
    { "use": "include", "where": "site" },
    { "use": "exclude", "where": "singular", "type": "page", "item": { "id": "42", "name": "Dive sites" } },
    { "use": "exclude", "where": "archive", "type": "search" }
  ]
}
```

```json
{
  "archive": [{ "title": null, "types": [{ "code": "all", "name": "All archives", "items": false }] }],
  "singular": [
    { "title": null, "types": [{ "code": "all", "name": "All singular", "items": false }, { "code": "front-page", "name": "Front page", "items": false }] },
    { "title": "Page", "types": [{ "code": "page", "name": "Pages", "items": true }] }
  ]
}
```

- `title` is the heading a group stands under. `items: true` offers the search for one of them.
- These codes mean the same everywhere, as WEX may send them: archive `all`, `search`; singular `all`, `front-page`, `page`, `not-found`. Any other code is
  QSD's own, such as its services. A code never changes its meaning.

## 2. The server

1. Sign-in, permission, forgery protection and byte limits as for templates. `search` needs the same permission: it can name pages that are not public.
2. Check the record: exactly the fields shown, at most 50 conditions, `type` as `^[a-z0-9]+(?:[-_][a-z0-9]+)*\z` and at most 120 long, `item.id` 1 to 120 and
   `item.name` 1 to 300 long, no place twice (`where`, `type` and `item.id` make the place). Refuse a template that is not stored, or is no Header or Footer.
3. Store it with the time it was saved. `conditions` may be empty: shown nowhere.
4. `remove` of a template deletes its conditions too, in the same transaction.
5. `item.name` is only for the Studio. Never write it into a page.

## 3. Which one a page shows

For the slot `header`, and in the same way for `footer`:

1. Take the templates of that kind that are **published**, have a website version and have conditions.
2. Leave out each with an `exclude` that fits the page.
3. Of the rest, take each one's most exact `include` that fits. One page beats a type, a type beats `all`, and `all` beats `site`. `front-page`, `search` and
   `not-found` are types.
4. The most exact wins. Of two alike, the one whose conditions were saved last.
5. None: what that place shows today.

| Conditions | Page 42 | Another page | Search |
| --- | --- | --- | --- |
| A: include `site` | A | A | A |
| A: include `site`; B: include `page` | B | B | A |
| A: include `site`; B: include `page` 42 | B | A | A |
| A: include `site`, exclude `page` 42 | today's | A | A |
| A: include `site`, exclude `page`; B: include `page` 42 | B | today's | A |
| A and B: include `site`, B saved last | B | B | B |

A page that was deleted fits nothing. A visitor never sees an error or a draft.

**Page cache:** clear every page after `conditions.save`, a Publish or a removal of a Header or Footer, once the transaction has ended.

## 4. What stays as it is

- **The website's present header and footer stay on every page** until the Owner says otherwise. Until then apply section 3 on the test page only: give it a setting
  for which page it stands for, so that each row of the table can be tried.
- A template with no record is shown nowhere, except on the test page, which shows `header` as now while that has none.

## 5. Report back

The staging commit; each row of the table as tried; a refused record of each sort in section 2; that a signed-out visitor gets nothing from the
new addresses; and what `places()` returns.
