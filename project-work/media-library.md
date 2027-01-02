# WEX Media Library — corrective package

Status: AWAITING REVIEWER REVIEW
Phase: Media foundation — three corrections built
Actor: REVIEWER
Candidate: `media-library` at `41bd3063e8a7873437e90302df2ba40b463c18d7` (corrections: three commits over the reviewed `f07042727057d13cd08a6b40325ca6552d5463ae`); main `fa87d3b40834c74d42bd99a1fd9d421c3a332856`, unchanged.
QSD: ON HOLD; nothing read or changed. No merge, release or deployment until independent review and explicit Owner approval.

[Assignment with the Reviewer's findings](https://github.com/CodeByNath/WEXdesigns/blob/3592ec92855a80b030e0c4d6cedfa43ba5d55bfa/project-work/media-library.md). Decision: ADR 0067. Contract: `docs/integration/wex-media.md`.

## What changed

1. **Draft privacy.** The picker publishes nothing; the record gets the file's stable address, which leads nowhere until it is public. Public only by the host's successful publish or Make public. The Studio shows private files through previews that check sign-in and right at every request, are bound to one person and are `no-store`. The Bin asks first for a public file, marks it "Still public", and offers Make private there.
2. **Storage.** The web probe and its cache are gone. Private files are only kept outside the website: real path, links followed, checked at every request before anything is read. Inside or around the website, its uploads or document root, in a folder that looks like a website, or not to be told: the whole library is closed.
3. **References.** `wex-media-records@1`: the host stores every record through `Records::store`, under the lock that Bin, Make private and Delete also hold while they ask the host. Not known is a no, now for the Bin too. Interrupted work is noted and put right from the registry and the published records.
4. **Delivery.** On a business's own website its files resolve and are published with the record. A kit is sent without files: an Image with a WEX Studio picture arrives empty and the build says so; a link to such a file stops the build. A file of another business is refused at publish. No contract for carrying files was added.

## Evidence, 2 January 2027

- 707 tests, 0 failed (web-runtime 500, deployment 95, schemas 42, wex 42, identity 14, adapters 8, ui 6). Type-check 10/10. Deployment 95/95 on PHP 8.5.8 and 8.2.37; the Studio's library tests on both.
- `media-records.test.mjs`: drafts; publishes that fail or are killed before and after storing; saving against taking away at the same moment; failing steps; unsafe folders. It found one real race (reading a note just removed), corrected.
- WordPress 7.2, MariaDB 11.8, both PHP versions, new and existing website: rolled-back publish, previews by role, a real H.264 video, update, rollback, files identical.
- Boundary: Apache 2.4 with `AllowOverride None` (reads no `.htaccess`, as nginx) gives nothing private out.
- Browser, copy of the kit, 1280 and 375: 404 for others after choosing, preview and Save; 200 after Publish. A service field too.
- `audit:foundation` fails on "Button radius token is missing", as on main.
- No token, locked file, kit record or Owner work changed: main checkout's status and diff checksums are the same as before.

## For the Reviewer to weigh

- Emptying a kit's Image is the minimal path chosen. Carrying files needs a larger contract and an Owner decision.
- Hosts must be able to write beside the website or set `WEX_MEDIA_PRIVATE`; otherwise the library stays closed.
- PHP cannot see a server `alias` to the outside folder. The lock serves one server or one shared disk with such locks.
- A file stays public after its last published record goes, until Make private.
- QSD's part grows: all its records have to be stored through the library.

Not tried: nginx itself (not on this computer), a real host, Safari, Firefox, WordPress 6.1 with the library, topic CI.

## Next

Independent review of the candidate. Nothing else is started.
