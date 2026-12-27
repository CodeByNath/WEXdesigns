# Brief for QSD: Display Conditions, then menus

Prepared 27 December 2026. This is the work order; the two contracts have the exact rules, and win wherever this is shorter.

| Read | For |
| --- | --- |
| [qsd-display-conditions.md](qsd-display-conditions.md) | Part 1, all of it |
| [qsd-website-delivery.md](qsd-website-delivery.md), sections 1 and 2 | Part 2: the paragraph and the table rows marked "menus" |
| [website-version-fixtures.json](website-version-fixtures.json) | Part 2's test cases |

Pin all three at WEX `main` `2c34f75a65bcffcd5b268443a19bb5bc16b638ed` (Studio pointer 525). It replaces the earlier pin.

## Why now

WEX has sent the new scuba Header. It is in the staging Studio as a draft, to be shown on the entire site, and it has a menu. QSD's Studio offers no Display Conditions yet,
and it saves this Header but refuses to publish it: "This website cannot show menus yet." Both parts end that. Neither needs a new Studio release.

## What must not change

- **The website's present header and footer stay on every page.** Everything here shows on the staging test page only, until the Owner says otherwise.
- Staging only. Nothing on the live site.
- No template, condition or colour of the Owner's is edited, published or deleted for a test. Use records of your own and remove them after.
- No script, short code or PHP goes into a part.

## Part 1: Display Conditions

Build in this order, and add each member to `templateAdapter` only when all of it works. The Studio starts using a member as soon as it is there.

1. **Storage:** the conditions record beside its template, with the time it was saved. Deleting the template deletes it in the same transaction.
2. **`overview()`:** whether each template is published, when it was changed and by whom.
3. **`conditions`:** `list`, `save`, `places` and `search`, added together. `places` lists every place the website has, QSD's own content included.
4. **Which template a page shows** (section 3 there), for `header` and `footer`, tried on the test page with a setting for the page it stands for.
5. **Page cache:** cleared after conditions are saved, not only after a Publish.

A place fits what its list says: `all` in the archive list fits every archive in that list, `search` too, and `all` in the singular list everything in that one, `not-found` too.

**What the Studio refuses.** It checks each answer as a whole, so one wrong value loses the entire answer, without a message that names it:

| In | Wrong | Right |
| --- | --- | --- |
| `updated` | `2026-12-27 10:00:00` | `2026-12-27T10:00:00+10:00` |
| `author` not known | `null` or an empty text | Leave the field out |
| `id` of a page | `42` | `"42"` |
| A page with no title | An empty `name` | A name to know it by, such as `(no title) 42`; at most 300 long |
| Names from WordPress | `Dive &#8211; Trips` | `Dive – Trips`, as plain text |
| A group with nothing in it | `"types": []` | Leave the group out |
| No archives at all | `archive` left out | `"archive": []` |
| Any field not in the contract | `"count": 3` | Leave it out |

## Part 2: menus

1. **Checking a version:** add the tags `button`, `details` and `summary`, and the panel's `popover` and `id`, with the exact shapes in the table. The last row is a check over the whole part:
   each panel has exactly one button, and each button its panel. The contract stays `wex-website-part@1`.
2. **Writing it out:** nothing new. `popover` is written as a name alone, as every attribute with the value `true`.
3. **The website's CSS and fonts:** from the release of pointer 524 or later. `website.json` does not tell a release with menus from one without, so go by the pointer's sequence.
4. **Then add** `websiteDraws: ['menus']` to `templateAdapter`. From then on the Studio publishes menus.

**What can break them on a WordPress page:**

- **A filter on the HTML.** `wp_kses`, `the_content`, `wpautop`, or a plugin that minifies HTML, can take out `popover` or `popovertarget`. The menu then never opens. The written HTML goes into the page as it is;
  its safety comes from the check before it.
- **A plugin that removes unused CSS.** The rules for an open menu are not in use when the page loads. Leave WEX's CSS out of it.
- **The theme's CSS for `button`, `details` and `summary`.** WEX's own reset for them gives way to any theme rule, so a theme's button colour, border or padding would show in the menu.
  Say in the report which theme or plugin CSS is on the test page. If a rule reaches the menu, report it; do not write CSS over WEX's.
- **The same template twice on one page.** A panel's `id` would be there twice. Show each once.

No script is needed, and no change to the security headers.

## Tests

**Part 1:** each row of the table in section 3 of its contract; each sort of wrong record in its section 2, refused with nothing changed; two saves at once; a deleted page; a signed-out visitor
gets nothing from the new addresses.

**Part 2:** the whole test file, not only the new cases. It now has 8 accepted parts and 84 refused versions; one accepted and 13 refused are about menus. Then, with a menu of your own on the test page:

| Where | What must happen |
| --- | --- |
| Desktop | An entry opens on pointing and on a click; opening another closes the first; Escape and a click outside close it |
| Tablet and phone | The menu button opens the menu under the bar, over the page, at full width; an entry in it opens in its place and moves those below it down; the bar stays |
| Keyboard | Tab reaches each entry and the menu button; Enter and Space open; Escape closes |

**WEX has not tried these, so they are QSD's to prove:** Firefox, a real iPhone, a real Android phone, and opening by pointing in Safari.
In a browser too old to place a panel at its entry, a menu closes only by what opened it. That is known and accepted.

## Then the Owner

1. Publishes the new Header in the staging Studio. The first Publish asks where it is shown and starts with Include, Entire site.
2. Sees it on the test page, signed out, on Desktop, Tablet and phone.
3. Decides when it takes the place of the website's present header. That is not part of this brief.

**Known, not faults:** the logo is a placeholder and does not show on the website, the dropdowns hold Page 1 to 3, and nothing has a link yet.

## Going back

- **Menus:** take `websiteDraws` away. A menu already published stays on the test page; remove that template, or turn the slot off, to take it down.
- **Display Conditions:** take `conditions` away. The records stay stored, and the test page goes back to showing `header`.

## Report back

For each part on its own, so that Part 1 need not wait for Part 2:

1. The staging commit, and the pointer the website's CSS is from.
2. Each test and its result, with the browser and device. Say plainly what was not run.
3. What `places()` and `overview()` return, as they are.
4. Theme or plugin CSS and HTML filters found on the test page.
5. Anything in a contract that is unclear or does not fit WordPress, before building around it.
