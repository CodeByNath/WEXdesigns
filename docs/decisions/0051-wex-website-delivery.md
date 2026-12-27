# 0051: WEX Website Delivery

## Status

Accepted — 27 December 2026, by the Owner, with the three choices and five safeguards below. The WEX side is built; the host's side and
the proof on staging are still to come. It answers what [ADR 0048](0048-wex-website-css.md) left open: how a website gets the HTML and
CSS, and its fonts. The host's contract is [qsd-website-delivery.md](../integration/qsd-website-delivery.md).

## In short

When the Owner presses Publish, the Studio also makes the finished website version and sends it with the template. The website's
server keeps it, checks it and shows it to visitors. Visitors never run the Studio, and only what was published can be seen.

## Context

- `renderTemplate` and `renderBusinessFoundation` make a page part from a published record without a browser, but they are JavaScript.
  The host's website is PHP, and it cannot be assumed to run JavaScript on its server.
- The host stores each template and the Foundation profile twice, saved and published. It has nothing a visitor can be shown.
- A Studio release does not carry the website CSS. It does carry the fonts.

## Options

| | How | Verdict |
| --- | --- | --- |
| A | The Studio makes the part at Publish; the host checks, stores and writes it out | **Chosen** |
| B | The visitor's browser makes the page from the record | No: empty without JavaScript, late to appear, weak for search |
| C | The renderer written again in PHP | No: a second presentation engine that must be kept the same |
| D | A JavaScript service beside the website | No: a new server to run, secure and pay for |

## Decision

1. **Made at Publish.** WEX's existing renderer makes the part in the Studio, from the very record being published. Save makes none.
2. **Data, not HTML.** A part is `wex-website-part@1`: a tree of elements, each its tag, attributes and what is in it, and the
   element's own values by device. The host writes it out as HTML and escapes every text and attribute itself. It takes no HTML or CSS text from a browser.
3. **A closed list.** The host accepts only the tags, attributes and value shapes the contract names. No script, style attribute, event
   attribute, frame or form exists in it. Links and pictures follow the rules of [ADR 0047](0047-wex-template-configuration.md). One wrong
   thing refuses the whole Publish.
4. **The host decides nothing about looks.** It does not read a template's choices. WEX decides; the host writes down.
5. **One write.** `publish(template, { record, part })` and `publish(profile, { record, foundation })` store the record, as its exact JSON
   text, and its website version together, or neither.
   Saved and published stay as they are, and `remove` deletes the part too. The Foundation's version is `wex-website-foundation@1`: names and
   values by device, given once for the whole site.
6. **The host says it can.** An optional `website()` on each adapter gives the contract version of what is published: by template, or for the
   Foundation. Without it the Studio publishes as today. Where what is published has no version, or one of an older contract, Publish is available again.
7. **CSS and fonts come with the Studio release.** Each release also carries the website CSS, a small CSS for IBM Plex Sans using the font
   files already in it, and `website.json`, which names them and the contract versions. All are in the manifest's digests, whose shape does not change.
8. **The host serves its own copy** of those files, taken from the release it has selected and checked by digest, so that a visitor's page
   does not depend on GitHub Pages. An address has the release in it, so it may be cached for good.
9. **One stylesheet for every part.** Parts published at different times meet on one page, so within a contract version an attribute never
   changes its meaning or goes away; it may only be added to. What breaks that is a new version, and templates are published again.
10. **Only published is public.** The website reads the published part and nothing else. There is no public address for a record.
11. **Slots.** The website names a place and the template for it, at first one: `header`. Display conditions stay undecided
    ([ADR 0049](0049-wex-reusable-compositions.md)).
12. **When something is missing.** With no part, or one it cannot read, the website shows what it had in that place before. With no Foundation
    version it shows the WEX values. A visitor never sees an error or a draft.
13. **Fresh after Publish.** The host clears its page cache after each successful publish or remove: the pages with that part, or all for the Foundation.
    If clearing fails, Publish still counts and the host reports it in its own log.

## Safeguards

1. **Bound to its record.** A version names the SHA-256 of the exact record text it was made from, and a part its template too. The host
   refuses a pair that does not match, and a Publish without a version where one is stored. This proves that the version is whole, safe and
   sent for that record; it does not prove that it looks like it, which only WEX's own comparison of Editor and website does.
2. **The Foundation stays separate.** A part names the Foundation's CSS variables and holds none of its values. A changed Foundation reaches
   every part published before, and an element's own values still win.
3. **Versions.** Within a version things are only added. `website.json` says which versions a release draws. Anything else is a new version,
   and templates are published again. Going back turns the slot off and changes no record.
4. **Content that changes later.** Prices, availability or a signed-in name will be registered values that a part names by type; the host
   will find them, check who may see them and escape them, and WEX will still decide how they look. Only this boundary is decided; none is built.
5. **Tested against harm.** The test cases have parts to accept, with the exact HTML and CSS, and parts to refuse. The page needs no inline
   CSS: the host serves it as files of its own.
   A part has at most 64 levels, 10,000 nodes and 1 MiB; a template over that can be saved but not published.

## Who does what

| WEX | Host |
| --- | --- |
| Contracts, their schemas and the renderer | Sign-in, permission, storage and size limit, as for records |
| Website CSS, font CSS and `website.json` in each release | Its checked copy of those files |
| Test cases: parts to accept with the exact HTML and CSS expected, and parts to refuse | A small writer and checker that passes every one of them |
| The Studio's side of Publish | Slots, cache and what is shown when nothing is published |

## Tried first

A throwaway trial outside the repository, on 27 December 2026. A PHP writer and checker of under 30 lines wrote the test Header and 300
random templates from such data. All 301 came out the same, byte for byte, as WEX's own HTML and CSS, in 34 ms together on PHP 8.5. It refused
all 11 harmful cases tried, such as a script, a `javascript:` link and CSS hidden in a value.

The test Header's part is about 7 KB and the largest random one 32 KB. The website CSS is 131 KB, 8 KB compressed. The six IBM Plex Sans
files for Latin text are about 150 KB, and a browser loads only those a page uses.

Not tried: the host's own PHP version, its page cache, its security headers (the part's own CSS needs to be allowed), or anything on staging.

## Order

1. WEX: contracts, test cases, and the release files. Then the Studio's side of Publish. The Studio works with today's host throughout.
2. The host, once, from those contracts: storing, writing, files, cache and the `header` slot.
3. Proof on staging, by the completion gate: the Owner saves and publishes a real Header; a signed-out visitor sees it on Desktop, Tablet and
   Mobile; a draft stays unseen; a Foundation change reaches the page; going back works.

**Going back:** the host turns the slot off, and the website shows what it had before. Records are not touched.

## Decided by the Owner

1. The way of working above, option A.
2. The first Header appears on a separate staging test page. The staging site's present header stays until the Owner replaces it.
3. The first Header has what the Editor can build today: Div, Text, Image, Icon and links. These come afterwards, one by one, each with its
   own design from the Owner: the logo from the business account, a menu that opens on Mobile, a Header that stays at the top, heading
   levels for Text, and a spoken name for a linked Icon.

## Not decided

- Display conditions, page addresses, linked instances and style sets.
- Production. This covers staging only.
- How many retained releases GitHub Pages can hold; they are 739 MB of about 1 GB, and this adds about 0.15 MB to each.
