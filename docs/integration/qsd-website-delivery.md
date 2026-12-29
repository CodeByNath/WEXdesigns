# Contract for QSD: showing a published template on the website

Prepared 27 December 2026. Decision: [ADR 0051](../decisions/0051-wex-website-delivery.md) (accepted 27 December 2026). It adds to the
template and profile storage of [ADR 0047](../decisions/0047-wex-template-configuration.md), the [storage brief](qsd-studio-storage-brief.md)
and the [version 2 profile](qsd-foundation-profile-v2.md), whose rules all still hold.

## The job

1. Take a **website version** with each published record, check it, and store the two together.
2. Write it out as HTML and CSS on **one separate staging test page**. The staging site's present header is not touched.
3. Serve the website's CSS and fonts from QSD's own checked copy of a Studio release.

**Menus** ([ADR 0055](../decisions/0055-menus.md)): once section 2's four menu rows are checked and written, add `websiteDraws: ['menus']` to `templateAdapter`. Without it the
Studio saves a template that has a menu but does not publish it. Nothing else changes, and the contract stays `wex-website-part@1`.

**A Header that stays on screen** ([ADR 0057](../decisions/0057-header-on-scroll.md)): once section 6 works, add `'scroll'` to `websiteDraws`, so `['menus', 'scroll']`. Without it the
Studio saves such a Header but does not publish it. The part's shape does not change.

**A full screen menu and a split button** ([ADR 0058](../decisions/0058-full-screen-menu-and-split-button.md)): nothing more to build. The same script does the menu, and `'scroll'` stands for it too. Both use only what
section 2 already allows. A split button needs only `'menus'`.

**Pictures behind the menu button** ([ADR 0059](../decisions/0059-picture-menu.md)): nothing more to write out. Scuba's four pictures are SVG files at WEX's address. Before that Header is published QSD keeps its own
copies: take the four files into its storage, checked, and choose them in the Header's Images. WordPress refuses SVG uploads by default; allow no others for this.

**The business's logo** ([ADR 0060](../decisions/0060-business-logo.md)): nothing to build. The Studio puts the `profile.logo` address it is given into the part when a template is published.

QSD does not read a template's choices to decide a look, and takes no HTML or CSS text from a browser.

## 1. The adapters

Both functions below are new and optional. Add `website()` only once the rest of this section works: from then on the Studio sends versions.

| Adapter | `website()` returns | `publish` is called as |
| --- | --- | --- |
| `templateAdapter` | `[{ "id": "header", "contract": "wex-website-part@1" }]`, one for each published template that has a version | `publish(template, { record, part })` |
| `foundationProfileAdapter` | `{ "contract": "wex-website-foundation@1" }`, or `null` | `publish(profile, { record, foundation })` |

- `record` is a text: the exact JSON of what is published. **Store that text byte for byte** as the published record. Do not encode it again.
- Send `part` or `foundation` as `JSON.stringify` gives it, and store that text too. Receipts, `load`, `list` and `save` do not change.
- Nothing returned by `website()` may have more fields than shown.

**The server's Publish**, in one database transaction with the slot's row locked:

1. Sign-in, permission, forgery protection and byte limits as now; `record` keeps the record's own limit, a version has 1,048,576 bytes.
2. Check `record` with the validator records have now.
3. Check the version (section 2). `version.record` must equal `sha256-` and the lower-case SHA-256 of the `record` bytes, and a part's
   `template` must equal the record's `id`. This is what refuses a stale, swapped or partial pair.
4. Store both, or neither. Of two at once the last whole pair stays; never one's record with the other's version.
5. **A Publish without a version** comes from an older Studio. Refuse it with status 409 where the slot has a version; accept it where it has none.
6. `remove` deletes the saved record, the published record and the version together.
7. Recovery of an earlier published record brings back its version with it, or leaves the slot with none.

What this proves: the version is whole, safe, in this contract, and was sent for exactly this record. It does not prove that it looks like
the record; a signed-in editor's browser made it. Nothing harmful can be in it either way.

## 2. Checking a version

In PHP decode with objects as objects (`json_decode($text, false, 300)`), so `{}` and `[]` stay apart, and end every pattern with `\z`, not `$`.
Every field shown is required, and any other is refused. Lengths of text are in UTF-16 units, as JavaScript counts them.

### `wex-website-part@1`

```json
{
  "schema": "wex-website-part@1", "template": "header", "record": "sha256-…",
  "root": { "tag": "div", "attributes": { "data-wex-part": true }, "children": ["a text, or more elements"] },
  "values": [{ "device": "desktop", "element": "el-logoaaaaaaaaaaaa", "set": { "--wex-template-width": "50%" } }]
}
```

| What | Rule |
| --- | --- |
| Size | At most 10,000 nodes (tags and texts, `root` too) and 64 levels (`root` is 1, a text counts) |
| `root` | An element, not a text |
| Text | 1 to 5000 long |
| Element | `tag`, `attributes` (an object), `children` (a list) |
| Tags | `div header footer main article section aside nav a span h1 h2 h3 h4 h5 h6 p`, `button details summary`, `img`, `svg`; inside `svg` only `path circle rect` |
| Marks | On every tag but `svg` and its shapes, at least one. Name `^data-wex-[a-z][a-z0-9-]*$`; value `true`, or `^[a-z0-9][a-z0-9-]*$`; each up to 120 |
| `a` | `href`, required, by the template record's link rule. `aria-label`, optional, 1 to 500 long |
| `div` as a panel (menus) | `popover`, value `true`, and `id`, `^wex-el-[a-z2-7]{16}$`. Both or neither; on no other tag |
| `button` (menus) | `type`, always `button`, and `popovertarget`, shaped as a panel's `id`; both required. `aria-label` as on `a`. No other |
| `details`, `summary` (menus) | Marks only; `summary` may have `aria-label` as on `a`. `open` is not accepted |
| Panels in `root` (menus) | No `id` twice, and each `id` is the `popovertarget` of exactly one `button`, with none left over |
| `img` | `src`, required, by the record's picture rule (`https` only). `alt`, required, 0 to 500 long. No children |
| `svg` and shapes | At least one of `viewBox fill stroke stroke-width stroke-linecap stroke-linejoin fill-rule clip-rule aria-hidden focusable d cx cy r x y width height rx ry`, and no other; value `^[A-Za-z0-9 .,-]+$`, up to 8000. Shapes have no children |
| `values` | `device` is `desktop`, `tablet` or `mobile`; `element` is `^el-[a-z2-7]{16}$` and is some element's `data-wex-id` in `root` |
| `set` | At least one. Name `^--wex-template-[a-z][a-z-]*$`, up to 120. Value `^([1-9][0-9]{0,3}(px\|%\|deg)\|var\(--wex-business-added-[a-z0-9-]+\))$`, up to 200 |

The headings, `p` and `aria-label` are not made yet; accept them now, so that QSD need not change when they are.

### `wex-website-foundation@1`

| What | Rule |
| --- | --- |
| Fields | `schema`, `record`, `values`, `inks` |
| `values` | A list of `{ device, set }`; `device` is `all`, `desktop`, `tablet` or `mobile`, each at most once |
| `set` | At least one. Name `^--wex-business-(colour\|added\|foundation)-[a-z0-9-]+$`. Value `^(#[0-9a-f]{6}\|0px\|normal\|var\(--wex-[a-z][a-z0-9-]*\))$`. Each up to 200 |
| `inks` | A list, at most 1000, of `{ background, ink }`; `background` is `^[a-z0-9][a-z0-9-]*$`, up to 120; `ink` is `black` or `white` |

**Check the shape, not the names.** Do not list the marks or value names WEX has today; it adds more within a version.

## 3. Writing it out

[write-website.js](../../apps/web-runtime/src/website/write-website.js) is the whole reference, about 50 lines. The result has to be the same byte for byte.

- **HTML:** `<tag`, then each attribute in its order as ` name="value"`, or ` name` for `true`, then `>`, the children and `</tag>`. `img` ends
  after `>`. In texts and values `&` `<` `>` `"` become `&#38;` `&#60;` `&#62;` `&#34;`, and nothing else changes.
- **CSS:** by device, in the order desktop, tablet, mobile, in that device's media query. Queries are in `website.json`.
- Check a stored version again before writing it, or write it once at Publish and keep the result with its version.

**CSS goes out as files, not inline.** Serve a part's CSS and the Foundation's CSS as same-origin stylesheets, `Content-Type: text/css;
charset=utf-8` and `X-Content-Type-Options: nosniff`, at addresses that have the digest of the CSS in them, so that a new version is a new
address. The page then needs only `style-src 'self'`, `font-src 'self'` and `img-src` for the pictures' `https` hosts. No `unsafe-inline`.

## 4. Files of a Studio release

A release now also has `website.json`, the website CSS and a CSS for IBM Plex Sans with its font files. All are in `manifest.json`'s digests.
The manifest's shape does not change, and the Studio does not load them.

```json
{
  "contract": "wex-website@1",
  "parts": ["wex-website-part@1"], "foundations": ["wex-website-foundation@1"],
  "styles": ["assets/wex-website-fonts-….css", "assets/wex-website-….css"],
  "scripts": ["assets/wex-website-scroll-….js"],
  "devices": { "desktop": "(width > 1024px)", "tablet": "(767px < width <= 1024px)", "mobile": "(width <= 767px)" }
}
```

- `scripts` is there from the first release with ADR 0057, and in none before. **Before QSD takes that release**, check that its reader of `website.json` accepts a file with
  this field and one without it. If it refuses fields it does not know, change that first: the release would otherwise not load.
- **Check first** that QSD's release loader accepts a release with more files than the Studio's own, and one without `website.json` (all before this).
- Copy `styles` and the font files they name to QSD, check each against its digest, and serve them from QSD with the release in the
  address: `font/woff2` and `font/woff` for fonts, and a long, immutable cache time. If a digest is wrong, keep the copy in use.
- Never load these from GitHub Pages in a visitor's page.
- The website may stay on an older release than the Studio. Use a release for the website only when its `parts` and `foundations` name every
  version stored. Within a version anything is only ever added, so a newer release draws every older part; an older release may lack rules
  for what a newer Studio published. So move the website's copy to a release no older than the Studio's before the Studio uses it.

## 5. The page

In this order in the head: the release's `styles`, the Foundation's CSS if there is one, then each part's CSS. The part's HTML goes in the slot.

- One slot: `header`, showing template `header`, on the test page. Which page has which slot is QSD's own setting, off by default.
- Read only published versions. Give records, saved or published, no public address.
- No part, a version not in the release's lists, or a failed check: show what that place had before, and log it. No Foundation version: leave
  its CSS out; the WEX values show. A visitor never sees an error or a draft.
- Never turn a record back to an older version to make it show.

**Page cache:** after each successful publish or remove clear the test page; after a Foundation publish, every page with a slot. Clear after the
transaction has ended. If clearing fails, the Publish still counts: log it, with the page and the reason, and try again later.

**Not now:** content that changes by visitor or date, such as prices, availability or a signed-in name. When it comes, a part will name a
registered value by type, and QSD will find it, check who may see it and escape it. WEX will still decide how it looks. Do not build for it,
and do not put short codes or PHP into parts.

## 6. Test cases

[website-version-fixtures.json](website-version-fixtures.json). WEX's tests run the same file, and it is made by WEX's own code.

- `parts`, `foundations`: accepted, and written as exactly `html` and `css`.
- `refused`: each is refused with its `record`, and nothing stored changes.
- `limits`: how to make the largest part accepted, and one over it.
- `writes`: what a Publish gives, by what is stored.
- `record`: a text and its digest.

WEX ran them through a throwaway PHP 8.5 writer and checker: all gave the stated result, and the page showed under the security headers above.
That is a trial, not proof for QSD's server.

## Order

1. QSD builds sections 1 to 5 on staging from this contract and reports. The Studio in use today keeps working, as it sends no version.
2. The Owner releases the Studio that sends versions, and QSD moves its website copy to that release.
3. QSD adds `website()`. Templates and a Foundation published before then can be published again as they are.

**Going back:** turn the slot off, and the page shows what it had. Records and versions stay. To stop versions, take `website()` away and turn the
slot off; a slot that has a version then refuses Publish until `website()` is back or QSD deletes the versions on purpose.

## Done when

1. Every test case gives the stated result on QSD's own PHP version, and records come back byte for byte.
2. A wrong digest, another template's part, and a missing version over a stored one are refused, and record and version are both unchanged.
3. A failure halfway through a write leaves the earlier pair. Two Publishes at once leave one whole pair.
4. The Owner saves a real Header: the test page does not change. The Owner publishes it: a signed-out visitor sees it on Desktop, Tablet and Mobile.
5. The Owner publishes a Foundation change: the Header on the page changes, and its stored part does not.
6. Fonts and CSS come from QSD, and the browser reports nothing blocked by the security headers.
7. After Publish a signed-out visitor sees the new page without anyone clearing a cache. A failed clearing is in the log.
8. Turning the slot off brings back what was there. Removing the template does too.
9. Signed-out users and other businesses can still neither publish nor read a record.
10. The site's present header and every other page are as they were.

Report back the staging commit, the PHP and WordPress versions, the page cache in use, the security headers sent, the release the website
uses, and each result. Leave no test records behind.

## 6. A Header that stays on screen

WEX does all of it: the settings, the look, and the one script. QSD serves that script and says where its footer is.

1. **Serve the script** in `website.json`'s `scripts` as the CSS is served: from QSD's own checked copy of the same release as the `styles`, at an address with the
   release in it, `Content-Type: text/javascript; charset=utf-8`, `nosniff`, a long immutable cache time. Never from GitHub Pages, never inline.
2. **Load it** on each page that shows a part, with `<script src="…" defer></script>`, once. The page needs `script-src 'self'` and nothing more. Keep it out of any
   plugin that joins, rewrites or delays scripts. It has no settings, sends nothing, stores nothing and reads only `data-wex-…` marks.
3. **Mark the footer.** Put `data-wex-website-footer` on the element around the site's footer. Without it the last `<footer>` of the page is used, which may be a comment's.
4. **Leave the Header free.** No element around the slot may have `transform`, `filter`, `perspective`, `contain` or `overflow` other than `visible`: a bar fixed in it would not follow the window.
5. **A bar of the site's own at the top**, such as WordPress's admin bar for a signed-in user: set `--wex-website-top` on `:root` to its height, in `px`, and only while it is there
   and stays on screen. The Header keeps under it.
6. The states `data-wex-fixed`, `-small`, `-bottom` and `-away`, and the element `data-wex-scroll-space`, are the script's. Do not write, save or style them. If the script does not load, the Header stands still at
   the top of the page and its menus still open.

A Menu of such a Header, or one shown as Both, is in the part twice: a row, and a panel with its button. Both have every entry. The CSS shows of each what the device needs, and hides the rest from screen
readers and the keyboard. The second copy has identities of its own, so section 2's rules on `id` hold as they are.

**Test:** the last two cases in `parts` of [website-version-fixtures.json](website-version-fixtures.json), byte for byte. Then on staging, on a page longer than two windows, on Desktop, Tablet and Mobile:

| Do | See |
| --- | --- |
| Open the page | The whole Header, in its place |
| Scroll a little | The whole Header goes away with the page, unchanged. Then a bar comes in slowly from the top, with the plus, the logo, the entries set to be in the row, and Book Now. The page does not jump |
| Scroll on, about 440 pixels | It leaves at the top and comes in at the bottom. The plus opens upwards |
| Scroll back, to about 360 | It is at the top again. Further up the bar leaves, and the whole Header comes in with the page |
| Scroll until the footer is in view | It goes to the top, and is hidden once the footer reaches it. Scrolling up brings it back |
| Ask the device for less motion | The same places, with no movement between them |
| Turn JavaScript off | The whole Header, standing still; menus open. There is no More, and every entry is in the plus list |
| Press the plus, then More (the round arrow, when the plus opens pictures) | Every page on the whole screen, with tabs and a cross. The page behind does not scroll |
| Press the last tab, on Tablet and Mobile | Its group goes to the top and opens, and the others fold |
| Press a heading | It opens or folds where it is |
| Scroll in it | Tabs and cross stay, and the highlighted tab is the group being read |
| Press the cross, or Escape | It closes, and the page is where it was |
| Press the arrow of Book Now | Its list. The rest of the button is a link, once it has one |
