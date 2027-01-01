# Contract for QSD: website settings in the Studio

Prepared 1 January 2027. Decision: [ADR 0065](../decisions/0065-website-settings.md). Records: `packages/schemas/src/settings/website-settings.schema.ts`.
Written against QSD at `28e25aa`. It is in `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490`, published 1 January 2027. **On hold:** do not start without the Owner's word.
It is Studio 540 on staging since the same day; without the adapter nothing of it works there. It takes the place of any request to hide the bar or remove the
title outright: both follow these settings.

## 1. The adapter

A new, optional member of `globalThis.wexStudioHostOptions`, given before the Studio's script runs. Add it only once all of it works.

| `websiteSettingsAdapter` | Does |
| --- | --- |
| `load()` | Resolves with the shape below. Anyone who may open the Studio can read it. Reading stores nothing |
| `save(id, value, revision)` | Stores one setting, and resolves with the same shape, read again, once it is stored |

```json
{
  "platform": "WordPress", "mayChange": true, "revision": "7",
  "settings": [
    { "id": "admin-bar", "value": true, "reason": null },
    { "id": "page-title", "value": true, "reason": null },
    { "id": "exit-link", "value": true, "reason": null }
  ]
}
```

- Every field shown is there, and no other. `value` is `true` for on and `false` for off, and always **what is stored and in effect**.
- A setting QSD cannot do: `"value": null` with a `reason` for people, or leave it out. Never answer a value that does nothing.
- `mayChange` only says whether the Studio offers the switches. `revision` is a text that changes with each change, whoever made it.
- Ids: small letters, digits and single hyphens. An id WEX does not know is allowed and not shown.

**`save` checks, on the server, in this order**: signed in; may change them (`manage_options`); the forgery check; a known `id`; `value` is a boolean; `revision` is the one stored now. Then it stores.

| Refused because | Status | The sentence |
| --- | --- | --- |
| Not an administrator | 403 | Only an administrator of this website can change this. |
| No such setting, or no boolean | 400 | This website has no such setting. |
| An older `revision` | 409 | The settings were changed since you opened them. Look at them again. |
| It could not be stored | 500 | The website could not store this. |

Reject with an `Error` whose message is that sentence. The Studio shows it, and calls `load()` again.

## 2. What each does at QSD

**Nothing stored yet**: answer, and do, what the website does today: all three `true`. QSD exists, so the values a new website starts with ([ADR 0066](../decisions/0066-wex-shell-and-deployment.md)) are not for it. Installing or updating QSD stores nothing. The Owner then switches the bar and the title off in the Studio.

- **`admin-bar` off**: `show_admin_bar` is `false` on every public request, for everyone, at the latest priority, so that neither a person's profile nor a plugin turns it on again. No CSS to hide it.
  `/wp-admin/` keeps its own bar; `/studio/` and `/station/` have none, as now. With no bar, `WebsiteSite::belowTheToolbar()` adds nothing and there is no space left at the top.
- **`page-title` off**: `wp-content/themes/qsd-shell/index.php` leaves out its `<h1>` with the site's name, **only on a page where the published WEX Header is shown**. With the slot off, or nothing
  published, the title is printed as today. `<title>`, `wp_head`, metadata, `noindex`, and headings in any content stay as they are. Another theme: answer `null` with a reason.
- **`exit-link`**: only stored. The Studio takes the link away. It changes no permission, sign-in or route: `/wp-admin/` stays open to administrators, for the day the Studio does not load.

If what is stored cannot be read while a page is made: do as with nothing stored, and log it. Clear the site's cache after a change of `page-title`; signed-out pages never have the bar.

## 3. With Connections

They are apart: `connectionAdapter` ([its contract](qsd-studio-connections.md)) is for what an administrator **approves** a Studio release to do, this is for what the website **shows**. Neither needs the other, and
either may come first. No setting here asks for an approval, and none is a connection. For the time both QSD's own dialog and the Studio's screen exist, section 3 of that contract says which one shows, so nobody
is asked twice.

## 4. To check

Automatic, at QSD:

1. Nothing stored: `load` answers three times `true`, and the database is unchanged by it.
2. Each setting saved and read again; `revision` differs after each; the other two are as they were.
3. An editor and someone signed out cannot save, also by calling the route directly. A missing or wrong forgery check is refused.
4. An unknown id, `"false"` as text, `0`, and `null` are refused and store nothing. An older `revision` gives 409 and stores nothing.
5. Bar off: none for an administrator whose profile asks for one, on the home page, a page, a post, search and 404. `/wp-admin/` has it.
6. Title off: no `<h1>` of the theme where the Header is shown; there where the slot is off. `<title>` and robots the same in both.
7. What is stored is broken: pages are as with nothing stored, without an error on them.

On staging, in the Studio:

1. An administrator opens Account, Settings: three switches as the website is. Nothing has changed by opening it.
2. Bar off: gone on the next page, no space above the Header, and the Header still moves as before. Title off: gone, signed in and signed out.
3. Exit to WordPress off: gone from the account menu; `/wp-admin/` still opens. On: it is back.
4. Two windows: change one thing in each. The second is refused with QSD's sentence and shows the first's change.
5. Someone who may open the Studio but is no administrator: Settings cannot be opened, and the account menu follows `exit-link`.
6. Save and publish a template, save Foundation and Display Conditions: as before.
7. Go back to the earlier Studio release: it has no Settings, and what was stored stays in effect.

## 5. Another website

The same two functions, with its own platform's name and its own answers, are all a website needs. WEX changes nothing for it.
