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
- **List every place the website has** (Owner-directed), in this order, each only if the website has it. Several groups may have `title: null`.
- These codes mean the same everywhere, as WEX may send them, and are listed ready in `apps/web-runtime/studio-host/website-places.js`:

| Where | Heading | Codes |
| --- | --- | --- |
| archive | none | `all`, `author` *, `date`, `search` |
| archive | Posts archive | `post` (the list of posts), `category` *, `category-child` *, `category-any-child` *, `tag` * |
| singular | none | `all`, `front-page` |
| singular | Post | `post` *, `post-in-category` *, `post-in-category-child` *, `post-in-tag` *, `post-by-author` * |
| singular | Page | `page` *, `page-by-author` * |
| singular | Media | `media` *, `media-by-author` * |
| singular | none | `child` *, `any-child` *, `by-author` *, `not-found` |

- `*` is `items: true`. `search` then finds what the name says: posts or pages, but **categories** for the category codes, tags for the tag ones, authors for the
  author ones and parent pages for `child` and `any-child`.
- `-child` fits what is directly under the chosen one, `-any-child` at any depth; `post-in-category` fits posts in that very category, and
  `post-in-category-child` those in any category under it. Without an `item` each fits all of its sort: any category, any child.
- **QSD's own content**, such as its services, is one group each, in both lists where it has archives, with the same set: itself, in each of its categories, in
  child categories, by author. Its codes are QSD's own, such as `service` and `service-in-category`. A code never changes its meaning.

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
3. Of the rest, take each one's most exact `include` that fits. From the most exact:
   1. one page or post (`item`), `front-page`, `not-found`, `search`
   2. one category, tag, author or parent (`item`); a direct one before `-child` and `-any-child`, which are alike
   3. the same without an `item`, and `date`: all alike, direct or child
   4. a whole type: `page`, `post`, `media`
   5. `all`
   6. `site`
4. The most exact wins. Of two alike, the one whose conditions were saved last.
5. None: what that place shows today.

| Conditions | Page 42 | Another page | Search |
| --- | --- | --- | --- |
| A: include `site` | A | A | A |
| A: include `site`; B: include `page` | B | B | A |
| A: include `site`; B: include `page` 42 | B | A | A |
| A: include `site`, exclude `page` 42 | today's | A | A |
| A: include `page`; B: include `child` of 7, the parent of 42 | B | A | today's |
| A: include `site`, exclude `page`; B: include `page` 42 | B | today's | A |
| A and B: include `site`, B saved last | B | B | B |

Direct and child conditions (clarified 28 December 2026). Category 8 is directly under category 5, and category 9 under 8:

| Conditions | Archive of category 8 | Archive of category 9 |
| --- | --- | --- |
| A: include `category`; B: include `category-child`, both without an `item` | saved last | saved last |
| A: include `category-child` of 5; B: include `category-any-child` of 5 | saved last | B |
| A: include `category` 8; B: include `category-child` of 5, saved last | A | today's |

A page that was deleted fits nothing. A visitor never sees an error or a draft.

**Page cache:** clear every page after `conditions.save`, a Publish or a removal of a Header or Footer, once the transaction has ended.

## 4. What stays as it is

- **The website's present header and footer stay on every page** until the Owner says otherwise. Until then apply section 3 on the test page only: give it a setting
  for which page it stands for, so that each row of the table can be tried.
- A template with no record is shown nowhere, except on the test page, which shows `header` as now while that has none.

## 5. Report back

The staging commit; each row of the table as tried; a refused record of each sort in section 2; that a signed-out visitor gets nothing from the
new addresses; and what `places()` returns.
