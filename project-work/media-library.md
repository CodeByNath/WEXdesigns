# WEX Media Library — final corrective package

Status: AWAITING REVIEWER REVIEW
Phase: Publication privacy, kit media delivery, kit provenance
Actor: REVIEWER
Candidate: `media-library` at `9e439a433a8c2bb75a8132e2bd6f903c84e8e53a`, five commits on `41bd3063`; main `fa87d3b40834c74d42bd99a1fd9d421c3a332856`.
QSD: ON HOLD. Nothing read, changed or deployed there. No merge, release or deployment until accepted by the Reviewer and approved by the Owner.

[This assignment, with section 3](https://github.com/CodeByNath/WEXdesigns/blob/c01b852d95e99bd34c248892ae06395157847282/project-work/media-library.md); [previous candidate](https://github.com/CodeByNath/WEXdesigns/blob/de70a968a83a7365aea7e49dc1695b1bb27a6f38/project-work/media-library.md). Authority: ADR 0067, 0052 (The master and its copies), 0066; contracts `docs/integration/wex-media.md`, `wex-deployment.md`; QSD brief.

## 1. Publication privacy (`2c01c8af`)

- `store`: a copy is made ready in the private folder, the host's `$write` ends its transaction, only then the copy goes public. Before that the public folder has nothing (`media/Careful.php`).
- A server that stops leaves a note. The next request for that address, or for any page, ends it from what the host has stored; no Studio request. Not known: 404, `no-store`.
- For a minute after a stop that file cannot be binned, made private or deleted.

## 2. Kit media (`9bb88b65`)

- `asSent` is gone. A release names files at `https://media.wex.invalid/` and has none.
- The private package takes exactly those the kit needs. Each must be published in the WEX Studio, unchanged, and have a person's recorded permission for those contents; otherwise no package.
- The installer checks each and adds all or none to the business's library: private, own ids. The Studio exchanges image and link addresses before showing or storing. A template with a missing file is withheld and named on the Templates page.

## 3. Master kit compatibility (`1a3995b4`)

- Releases list their kit in `kit.json` (`wex-kit@1`): parts, digests, files needed, Foundation. The installer keeps every version that came in the option `wex_kits`, adding only. The library maps each WEX file to the local one.
- No updater, interface, template write or new host function.
- **For the Reviewer and Owner:** the installed copy is a kept record; templates still reach the host's storage only by Save or Publish (ADR 0052, rules 5 and 6). Which version a changed copy was saved from is not recorded, as that needs a place at the host: the first version that came is its base, which can only keep more of the business's work.

## Evidence

- On the candidate: 724 tests (web-runtime 502, deployment 110, schemas 42, wex 42, identity 14, adapters 8, ui 6); type-check 10/10. Deployment 110/110 also on PHP 8.2.37, before committing the same source. Foundation audit fails as on main: "Button radius token is missing".
- WordPress 7.2, MariaDB, PHP 8.5.8 and 8.2.37, before committing the same source: 102 checks. Visitors polled WordPress and a plain web server during slow, rolled back and killed publishes: never a file before its commit.
- Browser, before section 3: release, package, new business, Studio, Publish; the picture is 404 before, 200 after. Withheld notice at 1258 and 375.
- Found and corrected on the way: a picture silently lost on Save without https (now withheld, and refused on staging and live); package order not reproducible.

## Limits

- nginx, a real host, Safari, Firefox and WordPress 6.1 with the library not tried; no topic CI. The lock serves one server or a shared disk.
- After commit a file is 404 for milliseconds, or after a stop until the next request. A web server that does not pass missing files to WordPress needs a page view.
- The host must answer references only from what is stored for good.
- Kit files need an open library and https.

Owner's Header checkout: HEAD and uncommitted changes identical by checksum. No token, locked file or kit design changed.
