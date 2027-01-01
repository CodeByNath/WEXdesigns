# Website construction

Status: ACCEPTED (website settings, WEX Shell, deployment foundation). Closed out on 1 January 2027; no package is open
QSD integration: ON HOLD — OWNER APPROVAL REQUIRED
Candidates: none. Studio 540 is released and live. Otherwise waiting for the Owner's Footer design
Phase: 2 — Footer, independent of QSD Header delivery
Actor: OWNER, for the decisions under "Accepted and released"; then BUILDER, once the Owner supplies/approves the Footer design
Builder: Owner-directed WEX Builder (composition/design only as approved; coder for assigned contract/release tasks)

Owner-approved direction and safeguards, 28 December 2026: [ADR 0052](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/decisions/0052-wex-template-kits.md) and [Studio operating model](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/foundation/studio-operating-model.md). Order is locked: Header, Footer, Sections, 404, Search/Archives, Single, managed Pages, scuba kit, second business/library. Individual templates before full kit. No QSD dependency or Service changes.

## Release 540, 1 January 2027

The Owner's word: "Move the pointer". `main` `6d26bb17` to `3776956f3e71529c39ceae6298404b0b4eb83bdd`, the pointer only; then `fa87d3b40834c74d42bd99a1fd9d421c3a332856`, documents only. Release `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490`, pointer 540 (previous 539, the fallback). [Deploy run 792](https://github.com/CodeByNath/WEXdesigns/actions/runs/53129509010); verify-live confirmed the live pointer and manifest.

- Checks: 668 tests and type-check, retention, pointer, Pages build.
- Scuba staging took it by itself: its signed-in Studio loaded this release, with no console error. Only looked at, on the first page; nothing saved. It gives no adapter for Connections or website settings yet, so neither works there.
- QSD's code, theme and settings are unchanged. **QSD integration stays ON HOLD — OWNER APPROVAL REQUIRED.** Where deployment packages are published is still open.
- This section holds where the next one says 539, or names the pointer as a decision to make.

## Accepted and released: website settings, the WEX Shell and deployment, 1 January 2027

Owner-approved package "WEX — Deployment Foundation Acceptance and Release"; Reviewer verdict: Proceed with safeguards. **ACCEPTED** at `768af7473d5c42bc0c5eaf82c39c0622afc1a490`, fast-forwarded into `main` with the same tree (`f8263e1d`). **QSD integration: ON HOLD — OWNER APPROVAL REQUIRED.**

| | |
| --- | --- |
| `main` | `545e97c6` to `768af747` (accepted), `68e85499d30904f1149b3635b40700dde40e8db9` (release), `6d26bb17c0aca82826850ff9256e0763a037f914` (documents only; final) |
| Studio release | `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490`, 78 files, manifest `sha384-4hCTcbh8fgdi+qVtQbyTBzXU1mc2f0RyPyZhfFuqmgh7L7V1eg/jz8rABwzap1Oq` |
| Staging pointer | **539, not moved**: `wex-studio-v1-9da9e8bda716ec235f7903d3ddb34fc219dbca8c`. It stays the fallback |
| Deployment package | 1.0.0, made from `68e85499`, `sha384-Fy9/JGtb/fuitG9HSDn2W7KIvCmsrlrn+L+Y4dSwVCVTy1E6BzbmtR3M6P0DaYax`, 11 files and the manifest. **Not published** |
| WEX Shell | 1.0.0, `sha384-cdmSzGeLWUAEbAD7REf4H+cV80qJmt4loSFmfUKE02hKjSFg1MdtTqJY0HYy0/K4`, recorded in `shell-versions.json` |
| Needs | PHP 8.2, WordPress 6.1 |
| Deploy runs | [790](https://github.com/CodeByNath/WEXdesigns/actions/runs/53128108674) (`768af747`) and [791](https://github.com/CodeByNath/WEXdesigns/actions/runs/53128622030) (`68e85499`), both passed |

- **Checks:** 668 tests and type-check, 24/24 tasks, on `768af747` and on `68e85499`; retention, digests and pointer against the earlier `main`; Pages build. The Studio release and the package were made a second time in a separate clone: the same bytes.
- **Live:** all 78 files of the new release and all 78 of 539 match their manifests on Pages. The new release was opened from Pages in Chromium with a stand-in host: it starts, and shows Settings.
- **The real package** on the stand-in host: `new`, `rollback`, a changed copy refused before any of it ran, and another theme not replaced. It was not run on a real WordPress again; the 180 checks there were of the same installer and shell, with other packages.
- **Safeguards, required for every live website,** are in [the runbook](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/wex-deployment.md). The installer does not check that the recovery timer exists or was tested.
- **Limits:** as in the next section. No recovery timer has been tested on a real server, as there is none yet. `audit:foundation` still fails with "Button radius token is missing".
- The topic branch `website-delivery` is removed, as `main` contains it.
- **Owner's decisions:** (1) moving the staging pointer to the new release, which QSD staging then takes by itself; (2) where packages are published; (3) QSD's integration.

## Final corrections for review: the WEX Shell and deployment, 1 January 2027

Owner-approved package "WEX — Final Deployment Foundation Corrections", on the Reviewer's remaining findings on `661bfc13`. `website-delivery`, SHA `768af7473d5c42bc0c5eaf82c39c0622afc1a490`, one commit. **Next: REVIEWER. Not released, not on `main`, pointer 539 unchanged, no package published; QSD not touched, on hold.** [ADR 0066](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/decisions/0066-wex-shell-and-deployment.md), [the runbook](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/wex-deployment.md) and the code map are changed with it. Where a section after this one differs, this one holds.

1. **Validation.** An error is a failure also beside the theme, and also when it was there before. Beside the theme a page that cannot be seen is unverified now, not successful. An update to an empty page is successful only where the page was seen to be empty before; where it could not be seen it is unverified, and where it was broken it is taken back.
2. **Unverified.** Stays in use only on `local`, `development` or `staging`, or on a live website with a `window` in the order (who watches, until when, two hours at most), and only where the website was not seen to be broken before. On a live website the command stays, and takes the deployment back when the time is over, when it is stopped or when its connection closes. Only `confirm` or `rollback` ends the wait, also when the page can be seen by then. `recover` is as it was.
3. **PHP 8.2** is the earliest version, in the manifest, the shell's header, the checks and the documents. WordPress 6.1 as before.

- **Tests:** 668 (490 runtime, 178 in other packages) and type-check, 24/24 tasks. The deployment suite, 61 tests, passes on PHP 8.2.0, 8.2.37 and 8.5.8; 21 are new, in `deployment-unverified.test.mjs`, by finding. `audit:foundation` still fails with "Button radius token is missing", as on `main`.
- **Real WordPress:** 30 checks on each of 6.1 and 7.2 with each of those three PHP versions, 180 of 180 passed on the final code (WP-CLI 3.0.1, MariaDB 11.8.9; thrown away since). List: section 7 of the runbook.
- **Found by it and corrected:** WordPress 6.1 puts hidden SVG filters on every page, so an empty page looked filled there; and where PHP prints its errors, a broken page answers 200.
- **Limits:** PHP 8.3 and 8.4, WordPress between 6.1 and 7.2, a real host, a real cache in front, MySQL, Safari and Firefox were not run. A window needs PHP's `pcntl`; without it the window is refused before a change.
- **To judge in particular:** if the server itself stops while a live deployment is unverified, the command cannot take it back. The next run after the time does; the runbook puts the same order on the server's own timer for that, and nothing enforces that step.
- The order has one more key, `window`, null for all but those. No order or package of this format was ever released, so it is still `wex-deployment-order@1`.

## Corrections for review: the WEX Shell and deployment, 1 January 2027

Owner-approved package "WEX — Deployment Foundation Review Corrections", on the Reviewer's three findings on `3c386699`. `website-delivery`, SHA `661bfc13775c2e3673b42c2d1c24dfc3e0263da1`, one commit, as the three share the installer's steps. **Next: REVIEWER. Not released, not on `main`; QSD not touched, on hold.** [ADR 0066](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/decisions/0066-wex-shell-and-deployment.md) and [the runbook](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/wex-deployment.md) are changed with it. Where the section after this one differs, this one holds.

1. **Existing websites.** The cause: a package that was there already skipped the rules of the action, so `new` with the same package put the shell in the place of a connected website's theme. Now only the very order that was done is a repeat. New means every sign says so (theme and its options, accounts, posts, comments, categories, plugins, tables, WordPress's own mark, the host); not known is existing. After an unfinished first try only what that try stored is no reason. Also found and corrected: `rollback` of a package beside the theme could change a theme chosen since.
2. **Three outcomes.** `successful`, `failed` (theme and Studio put back), `unverified` (in use, noted as waiting, never as done; exit 2). The shell writes a one-time code into the page, so a page from a cache is not taken for a new one. An existing business does not get an empty page. New orders: `confirm`, and `recover` on the server, which works with a broken or lost shell and without the host.
3. **Package integrity.** `packages/deployment/server/wex-deploy.php` is not in the package. It checks the approved digest, then every file, and runs only the bytes it checked, from memory. The package has no way in of its own.

- **Tests:** 646 (490 runtime, 156 in other packages, 40 of them for deployment, 25 new in `deployment-safety.test.mjs`, by finding) and type-check, 24/24 tasks. `audit:foundation` still fails with "Button radius token is missing", as on `main`.
- **Real WordPress:** 19 checks each on 7.2 and on 6.1, all passed (WP-CLI 3.0.1, PHP 8.5.8, MariaDB 11.8; thrown away since): install, connect, update, rollback, repeated, failed, killed and two at once; a business's database compared row by row; empty, wrong, closed and unreachable pages; recovery; a changed package. List: section 7 of the runbook. It found that WordPress "6.1" was refused as earlier than 6.1.0: corrected.
- **Supported versions narrowed:** WordPress 6.1 and PHP 8.5 or later. PHP 8.0 to 8.4 were not run and are refused. QSD's own tests run on PHP 8.2; what its server has is not known here. This has to be settled before its migration.
- **Limits:** WordPress between 6.1 and 7.2, a real host, a real cache in front, MySQL, Safari and Firefox were not run. A WordPress installed in another language is never taken for new. One step back.
- **To judge in particular:** an unverified website stays in use until someone looks, as one behind a sign-in could never get WEX otherwise; the checked code is run with `eval`, so that no file is read twice.
- `Host::whyNotNew()` has a parameter now, and a host names its own tables with the filter `wex_deployment_host_tables`. No host has this contract yet; the Studio's adapters are unchanged.

## Candidate for review: the WEX Shell and deployment, 1 January 2027

Owner-approved package "WEX — Reusable Website Shell and Deployment Foundation". `website-delivery`, SHA `3c386699e9e76babef1608f8d291aa5f9a550612`, four commits on the website settings candidate `6322b239`, which can be judged by itself. **Not released, not on `main`; QSD read only, nothing installed anywhere.**

- `8e546e47`: [ADR 0066](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/decisions/0066-wex-shell-and-deployment.md), [the contract and runbook](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/wex-deployment.md) (new website, update, rollback, migration, what QSD will need), the schemas, and ADR 0065 reconciled: a new website starts with bar off, title off, exit link on; one that exists keeps what it has.
- `aa40fa83`: `packages/deployment`: the theme, the package builder, the installer in PHP, and its tests. `1ceeed64`, `3c386699`: what was found afterwards.
- Evidence: 622 tests (490 runtime, 132 in other packages, 16 of them new for deployment) and type-check, 24/24 tasks. The tests run the installer and serve the shell over HTTP with PHP 8.5 and a stand-in for WordPress.
- **Tried on a throwaway WordPress 7.2** (WP-CLI 3.0.1, MariaDB 11.8), on the Owner's word: all four actions, two at once, a killed process, failures, a broken page, files that may not change, every kind of page signed in and out, Chromium at 1280, 768 and 375. It found that every new website was refused, as WordPress's own theme is now `ipsum`, and two messages with wrong advice: corrected. What was tried is section 7 of the contract.
- Not run: a real host such as QSD, a server on the web with a cache, MySQL, earlier WordPress or PHP, Safari, Firefox.
- The first real package needs a Studio release with the website settings; on 539 the builder refuses all but a trial.
- The white 8px edge reported earlier is only in the stand-in: WordPress 7.2's own styles remove it. WEX's website CSS does not, noted in ADR 0066.
- To judge in particular: refusals before any change; what is put back after a failure or a cut-off run; that `connect` and `update` write no Foundation or setting; that it stays within step 9 of ADR 0052 (no generic storage plugin).

## Candidate for review: website settings, 1 January 2027

Owner-approved package "WEX Studio — Website Settings and Host Adapter Contract". Remote branch `website-delivery`, SHA `6322b23994e84925d1d83551657243d05169196b`, two commits on `main` `545e97c6`. **Not released, not on `main`; QSD not touched.**

- `cbff48b2`: [ADR 0065](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/decisions/0065-website-settings.md), the schema, and [the brief for QSD](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/qsd-website-settings.md): adapter, supported settings, ownership, defaults, refusals and test cases.
- `6322b239`: Account, Settings, Website over the host's optional `websiteSettingsAdapter`. Connections (released in 539) now holds the host's answer through the same `admin-station-host-state.js`; its behaviour and tests are unchanged.
- Evidence: 603 tests (490 runtime, 113 other packages) and type-check. Seen in Chromium with a stand-in host: all three switches, slow saving, refused, out of date and lost answers, settings not available, a non-administrator, no adapter, keyboard focus, light, dark, desktop and phone size.
- To look at it: the Vite server, `studio-host/fixture.html?settings=ready` (also `reader`, `partly`, `changed`, `refuse`, `ignore`, `later`, `fail`, `off`).
- Not run: a real host, Safari, Firefox, a real phone. `audit:foundation` fails with "Button radius token is missing", as on `main`.
- To judge in particular: nothing stored answers what the website does today, so "Off" is the Owner's own choice in the Studio; each switch saves at once; "Exit to WordPress" and its `/wp-admin/` address were in `admin-station-profile.js` before and are still written there.
- The merged remote branch `foundation-settings` (`7cad8bf4`, in `main`) was deleted on the Owner's word, for the limit of three remote branches.
- The release, and QSD's work after it, need the Owner's word.

## Release 539, 1 January 2027

The Owner's word: "Release it". `main` `cd127ef0` to `545e97c6`, source `9da9e8bda716ec235f7903d3ddb34fc219dbca8c`, release `wex-studio-v1-9da9e8bda716ec235f7903d3ddb34fc219dbca8c`, pointer 539 (previous 538). [Deploy run 789](https://github.com/CodeByNath/WEXdesigns/actions/runs/53009291318); verify-live confirmed the live pointer and manifest.

- `64f403a1`: the contract for Studio connections and their approval, and [the brief for QSD](https://github.com/CodeByNath/WEXdesigns/blob/main/docs/integration/qsd-studio-connections.md) (ADR 0064).
- `9da9e8bd`: Tools, Connections and its approval Modal, over the host's optional `connectionAdapter`. **Without that adapter nothing of it shows**, so Scuba keeps QSD's own dialog until QSD does its part.
- Checks: 593 tests (482 runtime, 111 other packages), type-check, release retention and digests, pointer and Pages build. Seen in Chromium with a stand-in host, light and dark, desktop and phone size. Not run: a real host, Safari, Firefox, a real phone.
- `audit:foundation` fails with "Button radius token is missing", the same on 538.
- Next for Connections, each on the Owner's word: QSD's adapter from the brief, in a session of its own, then the staging check in section 4 of the brief. No QSD change was made.

## Release 538, 31 December 2026

The Owner's word: "release the work and update the handover". `main` `3fff96d9` to `cd127ef0`, source `62e07246bf1d86955628d49dbff9adae13aed096`, release `wex-studio-v1-62e07246bf1d86955628d49dbff9adae13aed096`, pointer 538 (previous 537). [Deploy run 788](https://github.com/CodeByNath/WEXdesigns/actions/runs/52946399411); verify-live confirmed the live pointer and manifest.

- `62e07246`: a group opened in the full screen menu comes into sight, by its heading on every device and by its tab on Desktop (ADR 0058). Wholly in sight, it stays; cut off below, its last item comes to the bottom; cut off above, its heading comes under the tabs; too high for the screen, its first content begins 40% down, unless it is higher already. Tabs on Tablet and Mobile are as before.
- Only the website's script changed. The kit's Header and its version history are unchanged. Websites need the script of this release for it.
- Checks: 584 tests (475 runtime, 109 other packages), type-check, release retention and digests, pointer and Pages build. Seen in Chromium in the local Studio's Preview at all three device sizes. Not run: Safari, Firefox, a real phone.
- Scuba's Studio was not opened: the staging site asked for a robot check. QSD adoption of 538 and the public website are unverified. No QSD change.
- Next is still the Footer, waiting for the Owner's design.

## Previous direct Owner request, 31 December 2026 (release 537)

Publish the latest saved Header, release Studio, verify in Scuba, update handover and these instructions. WEX source `7f86632fb32be366dbe2b5959215344f4a5194c5`; release/publication main `3fff96d948f012b3bd79e0731055b6bde87cd5d0`; pointer 537 (previous 536), release `wex-studio-v1-7f86632fb32be366dbe2b5959215344f4a5194c5`.

- The published kit Header equals the saved Header; its digest is appended to `kits/scuba/versions/header.json`. The existing kit publisher performed the write after the local Studio Publish click failed to persist. No UI workaround was built. The rejected plus / Book Now wiring remains reverted.
- All workspace type-checks and 583 tests passed (474 runtime, 109 other packages). Runtime tests also passed after the kit publication. Release digests/retention, pointer ancestry and Pages build passed. Retained releases about 784 MiB; built Pages about 822 MiB.
- [Deploy run 787](https://github.com/CodeByNath/WEXdesigns/actions/runs/52913231057) succeeded; independent verify-live confirmed pointer 537 and its manifest. WEX publication is complete. Runtime adoption is the separate pending check below.
- Signed-in Scuba verification completed: `/studio/` loads the JS and CSS of `wex-studio-v1-7f86632fb32be366dbe2b5959215344f4a5194c5`. The delivered Header is in Preview with its four Desktop entries, full-screen groups, Diving and Snorkelling tab/heading, Mobile preset layout and eight PADI drawings. Escape and group tabs worked; browser error log was empty. No Save, Publish or Delete was pressed in Scuba; no business template was overwritten. The public website remains on its previously published Header; public cutover is a separate Owner action. No QSD source change or deployment was made.
- Booking / WEX Plugins discussion is reference-only: the Owner has a flow plan and explicitly said not to build yet. No booking implementation, plugin manager, new backend or change to the accepted delivery sequence is authorised by this closeout.

## Release 534, 29 December 2026

The Owner's word: "Publish and release". `main` `83192ccf` to `b39e2881`, release `wex-studio-v1-ea3ab01a26c68f184ca52daa317f307cae8395f1`, pointer 534 (previous 533). [Deploy run 784](https://github.com/CodeByNath/WEXdesigns/actions/runs/52495127543); verify-live confirmed the live pointer and manifest.

- `ea3ab01a`: scuba's refined Header is published in the kit with the WEX Studio's own Publish, same content as the saved one, its version added to `versions/header.json`. The release sends it to QSD as a draft. It names the business logo and holds no address for it.
- Before it is published at QSD: QSD's own copies of the four SVG pictures chosen in the Header's Images, and the website's copy moved to release 533 or later for the full screen menu fix. Links of the four and of Book Now are still empty.
- Checks as for 533, all passed. Not opened in the staging Studio (signed out here); QSD adoption and the public website unverified.

## Release 533, 29 December 2026

The Owner's word: "Release now". `main` `5012e816` to `83192ccf`, release `wex-studio-v1-7bc95dfb1c3d8e8308bdc20998eef5e3e738710c`, pointer 533 (previous 532). [Deploy run 783](https://github.com/CodeByNath/WEXdesigns/actions/runs/52494195253); verify-live confirmed the live pointer and manifest.

- `63752212`: the full screen menu stays open when its plus was hovered, not clicked (ADR 0057). Leaving the small panel closed both. Websites need the script of this release for it.
- `d60a820a`: an Image's Source can be Business logo, the picture the host gives as `profile.logo` (ADR 0060). QSD changes nothing for it. The address is written at Publish, so a later logo needs the Header changed and published again.
- `7bc95dfb`: scuba's saved Header uses it. `header.published.json` is unchanged, so this Header is still a WEX draft and is not sent.
- Checks: runtime 450/450, other packages 96/96, type-check, release and pointer checks. Seen in Chromium in the local Studio with a real mouse. Not run: Safari, Firefox, the staging Studio (signed out here). QSD adoption unverified.
- Owner's direction for later, not started: WEX's logo in the Studio's corner, the business's in its profile, and an account page for logo and business details used on the website.

## Release 532, 29 December 2026

Owner-authorised Studio release and handover update. Published WEX main `5012e816b046dd6eb40680f0654dd1bcdad5ffa3`, source `e24f033ff4e828b3eb829fdc50d3841526d0615c`, release `wex-studio-v1-e24f033ff4e828b3eb829fdc50d3841526d0615c`, pointer 532 (previous 531).

- Source refinements: Round element radius; Div Side padding; Book Now Round with 12px top/bottom and 16px sides; Header Padding 12px and shrunk sides still 24px; shrunk Plus mouse-hover opening; expanded two-line hamburger/X; labels Introductory Scuba, Snorkelling, Certified Dives, PADI Courses.
- Owner narrowed the expanded Header request to icon replacement for now. The earlier tablet/desktop four-entry row and direct-More opener remain unimplemented; no menu destination/layout change was made.
- Type-check and full suite passed: 445 runtime tests, 109 other package tests. Retained releases/digests, source ancestry, pointer rules and Pages build passed. [Deploy run 782](https://github.com/CodeByNath/WEXdesigns/actions/runs/52456587214) succeeded, including live verification; independent verify-live confirmed pointer and manifest. Retained releases about 771 MiB; built Pages tree about 809 MiB.
- Delivery boundary: `header.published.json` and kit version history are unchanged. Refined composition stays in `header.saved.json`; Studio mechanics/script are released, but this saved Header was not published into the kit or QSD. QSD repository untouched; adoption of 532 and public appearance unverified. Previous browser evidence covers mobile/tablet/desktop padding, expanded closed/open icons, shrunk Plus hover, keyboard and click. Safari, Firefox and real touch not run.
- Next phase remains Footer, waiting for the Owner's design. No new work or release is authorised by this record.

## Pictures behind the plus: built 28 December 2026, not released

ADR 0059, approved drawing ("Build it ... no release"). Local `website-delivery` only, on top of `404689a3`; not on `main`.

- `e811f43e`, `820b11b6`, `88d214e2`: Book Now and the shrunk bar are Large (12); Book Now is one button.
- `0bd82e40`: Menu, Full screen, **Behind button**: List or Pictures. Each entry's Image over its words, four side by side on every device, one link each, More under them. Needs the full screen menu.
- `d54e5d40`: four animated SVG files drawn by WEX (`apps/web-runtime/public/kits/scuba/pictures`), in scuba's saved Header; published one unchanged. `da59e57e`: Preview in the local Studio shows them.
- Checks: web-runtime 436/436, schemas and wex 76/76, type-check, website CSS check, local Studio build. Earlier website fixtures unchanged, one added. Seen in Chromium at 1440, 768 and 375, at the top and scrolled. Not run: Safari, Firefox, a real phone.
- Owner's refinement, `63709c4d`, `7e07c281`: no navy panel; each name and More is a navy pill (tiles of one height on Mobile); the drawings show on a light page. The full screen menu stays navy. web-runtime 437/437, type-check, CSS check, Studio build; seen at 1440, 768 and 375.
- `ff83f591`, Owner: the shrunk bar is Round (the oval) again; Book Now stays Large. Seen in the local Studio's Preview on all three devices.
- `16388064`, Owner chose option C: More is a small round arrow at the end of the row, no word, level with the pictures. Phone gaps are 8px so four and the arrow fit at 375 and 360. Tests 437/437 and 76/76, type-check, Studio build. Not run: Safari, Firefox, a real phone.
- `5b2a373a`, `41203b0e`, Owner's idea: pointing at a picture or its pill sends a water bubble out of the pill, which swells glossy over the picture and bursts. New Menu setting Picture hover, None or Bubble; scuba has Bubble. No bubble on touch or with less motion. Tests 438/438 and 76/76, type-check, Studio build; seen in Chromium. Not run: Safari, Firefox, a real phone.
- **Before that Header is published:** the pictures' address answers only after a release has them, and QSD keeps its own copies (WordPress refuses SVG by default). Links of the four are still empty.

## Scuba's Header and colours published on staging, 28 December 2026

The Owner's word: "Yes, please. Go ahead and publish it." Done in the staging Studio (527); every save and publish answered 200. No repository change.

- **Published:** Navy, Pink, Yellow and Teal, then the Header of release 525 (Logo, Menu, Book Now), replacing "Test 1". Publish accepted the menus.
- **Seen on `/website-test/` in Chromium:** navy bar and pink Book Now at 1440, 768 and 375; the drop-down opens at 1440, the phone menu at 375; no sideways scroll, no console errors. Signed out (plain request) the new Header is served and "Test 1" is gone.
- **Logo place is empty:** no picture is chosen, and the placeholder is not drawn on the website.
- **Home, the post, search and 404** still have no Header slot. Display Conditions stay Include, Entire site.
- Not run: Safari, Firefox, a real phone.

## Release 531, 29 December 2026

The Owner's word: "Release now". `main` `bbeb6e90` to `51b0e26a`, release `wex-studio-v1-c377c10c1f074ad147c81251926b4b62ee60b6cb`, pointer 531: the bubble over a picture stays and pops on a click. Deploy run 781 succeeded, verify-live passed. Tests 438/438 and 76/76, type-check, release and pointer checks. Not opened in the staging Studio. Nothing is built and unreleased: `main` has all of it.

## Release 530, 29 December 2026

The Owner's word: "Release now". `main` `ab0ec69c` to `bbeb6e90`, release `wex-studio-v1-9f845d79bc35c728cd6017f14a35c631d0ae9f8f`, pointer 530: the pills under the pictures are as wide as the widest. Deploy run 780 succeeded, verify-live passed. Tests 438/438 and 76/76, type-check, release and pointer checks. Not opened in the staging Studio.

**After it, released as 531:** `c11e4481`, `c377c10c` (in Preview `:hover` is false to a script, so it follows the pointer itself), Owner: "let the burst happen when clicks". The bubble rises, stays while pointed at, and pops on a click; another rises after the pointer has left. The website's script marks the click, so QSD needs the script of that release for the pop. A link does not wait for it. Tests 438/438 and 76/76; watched frame by frame in Chromium at 1280. Not run: Safari, Firefox, a click on a real link.

## Release 529, 29 December 2026

The Owner's word: "Release now". `main` `81b931c7` to `ab0ec69c`, release `wex-studio-v1-dbaf8dd5afb5840050ba260c2c73c87b27502740`, pointer 529: the outward pop and Side padding for a shrunk Header. Deploy run 779 succeeded, verify-live passed. Tests 438/438 and 76/76, type-check, release and pointer checks.

Opened in the staging Studio the same day, looking only: it loads the 529 files, the editor opens, and Side padding is there, hidden while Shrink is off. The Header there is still the older one with the full menu row and Stay on screen off, so the shrunk bar, the artwork menu and the pop were not seen there.

**After it, released as 530:** `9f845d79`, Owner: the pills are neither fit content nor full width; all are as wide as the widest, on every size, up to the picture's column. Each pill holds the words of all, unseen (`data-wex-card-rooms`); the website format is unchanged. Tests 438/438 and 76/76; seen at 1280 and 700, and measured at 768, 375 and 360.

## Release 528, 29 December 2026

The Owner's word: "Release now". `main` `404689a3` to `81b931c7`, release `wex-studio-v1-41203b0ece49d7bc1cf4e0cd89f737944f09633d`, pointer 528: the oval shrunk bar, Book Now as one button, pictures behind the plus, More as an arrow and the bubble. Deploy run 778 succeeded, verify-live passed, scuba's four SVG files answer 200. Tests 438/438 and 76/76, type-check, release and pointer checks. Not opened in the staging Studio.

**After it, released as 529:** `50826ff6`, the bubble bursts like water (Owner: "This little water splash maybe"); then `87ca737f`, the splash is an outward pop instead: drops fly out past the circle and are gone (Owner). Tests 438/438 and 76/76. Seen in the local Studio.

**Also released as 529:** `431ac0b2`, `dbaf8dd5`, Owner: the shrunk bar has 24px left and right, top and bottom stay 16. New Header setting Side padding, under When shrunk, by device. Tests 438/438 and 76/76; seen at 1280, 768 and 375.

## Release 527 and the display test on staging, 28 December 2026

The Owner's word: "Release now". `main` `2100b585` to `404689a3`, release `wex-studio-v1-31dc8c1c1510db889d1c1e112bf87ad18a82536b`, pointer 527. Ten commits, the last two new: `53592839` full-screen menu in the
plus menu's colours, `31dc8c1c` with a mouse one group is lit and the others are at 40%. web-runtime 432/432, schemas and wex 76/76, type-check, release and pointer checks, Deploy run 777 passed, live pointer and manifest verified.

- **Staging takes 527.** Its Studio loads it without errors and `website` names it, so a `website.json` with `scripts` is accepted.
- **Display Conditions work there.** At the Owner's request the Header is stored as Include, Entire site.
- **Seen on the website:** only `/website-test/` has a Header slot. It shows the published "Test 1". Home, the post, search and 404 have no slot, so nothing shows there. That is QSD's own setting.
- **The scuba Header there is a draft from WEX (the one of 525)**, and no Foundation is saved or published there, so its Navy and Pink are not on the website either. Not published then; published later the same day, above.
- **The Header with scroll, More and split Book Now is not sent.** It is saved in the WEX kit, not published. Publish on staging would refuse it until QSD loads the script and adds `'scroll'` to `websiteDraws`.

## Header on scroll: built 28 December 2026, released with pointer 527

ADR 0057, approved drawing. Local `website-delivery` only: `81ac4ff7` (ADR 0056, connect-your-own-AI note), `6a485f93` (source, tests, ADR, QSD contract section 6), `4f68f02b` (scuba kit's saved Header; published one unchanged). Not on `main`.

- Built: On scroll and When shrunk on a Header's Main wrapper; Menu shown as Both, plus icon, place of each entry; one script file in the Studio release; Preview as a scrolling page.
- Checks: web-runtime 421/421, schemas and wex 76/76, type-check, website CSS check. Earlier website fixtures unchanged, one added. Seen in Chromium at 1440, 1024 and 375. Not run: Safari, Firefox, a real phone.
- Before QSD takes the release: its `website.json` reader must accept the new `scripts` field. Until QSD loads the script and says `'scroll'` in `websiteDraws`, such a Header is saved but not published there.

## Full screen menu and split Book Now: built 28 December 2026, released with pointer 527

ADR 0058, approved drawing; it replaces scuba's table in ADR 0057. Local `website-delivery` only, on top of the three above: `73a5fbc0` (source, tests, ADR, QSD contract section 6), `6c52ee67` (scuba kit's saved Header; published one unchanged). Not on `main`.

- Built: Menu, Full screen (on/off, highlight) and the place Only in More; Dropdown in a Div, with Opens by Arrow only and a link. Scuba: plus, logo and Book Now on every device once scrolled.
- Checks: web-runtime 428/428, schemas and wex 76/76, type-check, website CSS check, local Studio build. Earlier website fixtures unchanged, one added. Seen in Chromium at 1440, 1300, 1024 and 375. Not run: Safari, Firefox, a real phone.
- `a00e128c`, Owner's refinement: the whole Header scrolls away with the page and the bar then slides in over 0.9 seconds; it no longer shrinks in sight. ADR 0057 and the QSD test table updated. web-runtime 429/429, schemas and wex 76/76, type-check, CSS check, Studio build; seen in Chromium at 1300, 1024 and 375.
- `ef5580bb` (setting When shrunk, Show) and `154192e1` (scuba's saved Header): logo is an Image placeholder with QSDC and the company name as Text; once scrolled only the Image. Name hidden on Mobile, no room. The Image is for the business's present round logo. web-runtime 430/430, schemas and wex 76/76, other checks as above.
- QSD: nothing beyond the scroll package; the same script and `'scroll'` cover it. All links in Book Now are empty until the pages exist.

## Immediate package

1. Owner supplies Footer design. Build it using existing registered WEX elements, tokens and Foundation, with placeholders and stable identity; save/publish the master in the WEX workspace when Owner authorises. Prove responsive preview and website artifact, draft delivery and no overwrite of business-owned copies. Do not wait for QSD conditions/menu work.
2. Full Foundation sending is released with pointer 526 (below). The kit's Foundation still has only the four added brand colours, so nothing new reaches a business yet.
3. During steps 2–4, prepare the typed field/collection contract with QSD for step 5; do not implement data features prematurely. Follow ADR 0052 safeguards, including revision-aware writes before selling and no published rendering regressions.
4. QSD's separate active package is Display Conditions then menus on staging only; do not change QSD from WEX. Actual Header/Footer cutover requires separate approval.

Keep current locked Service files and root tokens untouched. No invented visual values, schema or host API changes without accepted authority, production, new kit/library implementation, or release permission inferred. Verify branch capacity; existing merged topic housekeeping only when authorised. Report exact source SHA, tests, responsive evidence, exclusions and limits once per bounded package.

## Historical evidence (retained below; earlier next-action instructions superseded)

## Audit: what exists

| Handover phase | Exists in WEX | Missing |
| --- | --- | --- |
| 1 Styling registration, CSS kits | One registration and shared controls for Div, Text, Image, Icon (ADR 0046). Website CSS generated from the editor's own rules, with a stale check (ADR 0048). Foundation colours, changed and added, reach the Editor and website CSS (ADR 0040). | Foundation does not read the registration: its Typography, Navigations and Layout edit buttons open nothing, and the profile stores colours only. |
| 2 Business style library | Nothing. ADR 0048 leaves room for it. | Record, storage, controls, updating of consumers. ADR 0049 leaves Style Set undefined. |
| 3 Reusable compositions | One model; independent copies as Component, Template or page, with new identities (ADR 0049). | Linked instances, Widgets, a separate Section kind. |
| 4 Public rendering, Header | `renderTemplate` and `renderBusinessColours`; a local proof page compared with the Editor. | Any delivery to a website: no Studio release carries the renderer or CSS. |
| 5 Pages | Page templates can be made and stored. | Follows 4. |

Header gaps, confirmed in source: content is `static` only, so no account-bound logo; no menu that opens and closes on Mobile;
website CSS has no focus rule, no hover except on Icon, and no sticky position. Also open in ADR 0048: heading tags, a name
for a linked Icon, font delivery.

Checks on the base: web-runtime 349/349, schemas 30/30, wex 42/42, type-check and website CSS check pass.

## Package (verdict: Proceed with safeguards)

**Outcome:** a business changes its type and layout defaults on the Foundation page with the Editor's own controls; the Editor
and the website CSS both follow; Reset returns the WEX value.

1. Registration: Foundation rows name existing properties by id. No second list and no new values. The 12 type rows use Size,
   Weight, Style and Line height, within each type's registered limits.
2. Profile: store the chosen codes per row and device, only where changed. Existing `@1` records stay readable.
3. Foundation page: connect the existing edit buttons to the existing Admin Modal Editor, with Undo, Discard, Reset, Save and Publish.
4. CSS kit: Foundation choices become `--wex-business-*` values that the shared rules use before the WEX token, as colours do now.
   The Editor's body shell reads the same values. Regenerate; never hand-write website CSS.
5. Cascade test: WEX token, then Foundation, then (reserved, not built) style set, then the element's own choice.
6. Proof: the test Header, compared between Editor Preview and `website.html` on Desktop, Tablet and Mobile, with and without a profile.
7. ADRs 0040, 0042, 0046 and 0048, Code Maps, tests, then a Studio release when the Owner says so.

**Excluded:** style sets, linked instances, new elements, public delivery, QSD, production, the locked service Drawer, root token
files, and Break Points (they are media queries in the generated file, so they stay read only).

## Owner decisions, 27 December 2026

1. **Values:** choose from WEX's registered values only; nothing is typed freely.
2. **Layout rows:** Paddings are the defaults of the Main wrapper and Div; Gaps the default between elements. Content Width and
   Border stay unconnected until the Owner says what they do.
3. **Look:** the colour editor's Modal, with the Editor's setting rows.

## Reviewer verdict and Owner direction, 27 December 2026

Recorded from the Chat Handover (Current direction): **Proceed with safeguards** on this package at `0785734`. QSD's validator accepts only
`wex-foundation-profile@1` with `schema`, `colours` and optional `custom`, so WEX first defines a versioned contract and QSD
adapts to it. Order: 1A contract; QSD follow-up; 1B editors and CSS kit; delivery ADR; Header staging proof. Ordinary UI work
needs no Builder/Reviewer round-trips. The handover's completion gate holds.

## Phase 1A: ACCEPTED, merged to `main` at `efed38b233b921d55fe2aa3bdbc3a316678b282e`

Reviewer verdict given by the Owner, 27 December 2026: Proceed with safeguards; ADR 0050 accepted; Phase 1B continues without another
routine review; release only when QSD confirms compatibility. The topic branch is deleted.

- `docs/decisions/0050-wex-foundation-settings-contract.md` (Accepted): shape, bounds, versions, upgrade and rollback.
- Schema for both versions; 15 targets in the one registration, naming existing properties; no new token, value or CSS.
- The Studio's store writes back the settings it read, so a colour saved by it never deletes them. Nothing writes version 2 yet.
- For QSD: `docs/integration/qsd-foundation-profile-v2.md` and `foundation-profile-fixtures.json` (run by the WEX tests too).
- Checks: 45/45 tasks; schemas 33, wex 42, web-runtime 352 tests; website CSS unchanged. In the browser, a version 2 record kept its
  settings when a colour was saved. `pnpm check` itself stops at the known Button radius audit, as on `main`.
- No screen changed. No Studio release, no pointer change, QSD not opened.

## Stop gates

A missing token or value; a profile QSD would refuse; an Editor and website difference; any change to a locked file.

## After this package

- Delivery contract (ADR first): how a website receives HTML, CSS and fonts. The renderer is JavaScript, so the host cannot be assumed to run it.
- Header gaps above, then the real Header on a staging page.
- Style sets, then linked instances. Each needs its own storage contract; neither may be assumed to be stored by QSD today.
- Retained Studio releases are 734 MB of about 1 GB on GitHub Pages; a retention decision is needed before many more releases.

## Phase 1B: built, on `foundation-settings` at `7cad8bf417e082cb06279ecb2a3e24ccc46decdc`

- Store: a target's settings are one record; the targets of an open editor are written in one write (`78629235`).
- Shared rows, sections and Break Points in modules of their own (`24b17715`).
- One reading of the settings for the Editor and the website CSS (`65facf7d`).
- The twelve sizes, Paddings and Gaps open their settings in the Modal Editor (`7cad8bf4`).
- Checks: web-runtime 360/360, types, website CSS current, 45 of 45 check tasks. In the fixture: Save, Publish, Reset, Undo, reload;
  Editor Preview and website page the same for the test Header and 4 random templates on 3 devices, with and without a profile.
- Not proven: anything on QSD staging. Content Width, Border and the typeface stay unconnected.

## QSD confirmed, 27 December 2026

Recorded from the Chat Handover; WEX did not open QSD. QSD accepts versions 1 and 2 on staging at `66a7fb01d1ba5da8b569e1bafb4786555f4537ca`;
saved and published profiles were both empty. No live write was tested. QSD must not go back below that commit once version 2 is stored.

Checked again by the Builder on 27 December 2026:
- `main` `68032936`: 45 of 45 check tasks, web-runtime 352/352. `foundation-settings` `7cad8bf4`: web-runtime 360/360, types pass; it fast-forwards `main`.
- `pnpm audit:foundation` still fails, as before. Live pointer 515 verified. Retained releases 734 MB of about 1 GB.
- No locked service file and no root token file changed since pointer 515.

## Reader release: live, 27 December 2026

Owner said Release now for pointer 516 only. Source `68032936cade81e41219c0b2b37bffdb9c024836`, publish and `main`
`55bdcb433ac3d199d3a9d8e179067748bc480581`. web-runtime 352/352, types, release and pointer checks pass; verify-live passed for the
pointer and manifest. QSD adoption verified: the signed-in Studio on staging runs release
`68032936` (read from its page on 27 December 2026). This release is the fallback for Phase 1B.

## Phase 1B: released as pointer 517, 27 December 2026

- Source `5ea3e7a2a6b9cc0322befc3afc75e7cd2ff8e63b` (merges `foundation-settings` `7cad8bf4`, with the layer names fix `2088196b`); publish and `main`
  `19d512e23b5f4e6c2d6c0cfe77037bc3039607f2`. Fallback: pointer 516.
- 45 of 45 check tasks, web-runtime 360/360, types, release and pointer checks; website CSS current. The Button radius audit still fails, as before.
- Fixture: Editor Preview and website page the same for the test Header and 4 templates on 3 devices, with and without a profile. Save, Publish, Undo,
  Discard, Reset and reload are right; saved and published stay apart; colours and unknown settings are kept.
- Live pointer and manifest verified. The signed-in QSD staging Studio runs the release and opens the Paddings settings. Nothing was saved there.
- Not proven: a real setting or template saved and published in QSD; it waits for the Owner's first real use.
- Remote branch `foundation-settings` is merged and still there. Retained releases 739 MB of about 1 GB.

## Phase 2: website delivery, proposed 27 December 2026

- `docs/decisions/0051-wex-website-delivery.md` (Proposed), local commit `36e7457c` on `website-delivery`. Not pushed: `origin` has its three
  branches, one of them the merged `foundation-settings`.
- Proposal: the Studio makes the website version at Publish, as data; the host checks it against a closed list, stores it with the record and
  writes it out as HTML. No renderer in PHP, no JavaScript service, no draft in public.
- Trial outside the repository: a small PHP writer gave the same bytes as WEX for the test Header and 300 random templates; 11 of 11 harmful
  cases refused. Not tried on QSD.
- Nothing built. No QSD work assigned.

## Earlier next-action record (superseded by above assignment)

Owner-directed order, 28 December 2026 (ADR 0052, "Order"; WEX commit `4c6abe20`, local only): Header, Footer, sections, 404, search and archives, single page
template, WordPress pages, the scuba kit, then a second kit. Separate templates are sent first; the whole kit is put together last.

OWNER: the Footer's design, and "Release now" for the Foundation sending when wanted.
BUILDER, after that: the Footer in the WEX Studio with placeholders. Agree the data fields contract with QSD while steps 2 to 4 are made.
QSD: Display Conditions, then menus.

## Phase 2: ADR 0051 accepted by the Owner, WEX side built, 27 December 2026

The Owner approved all three choices with five safeguards (Chat Handover). Candidate `a95bad394ea45fd39295036996e662721f711784`, three commits after the ADR's own, **local
only**: `origin` already has three branches, so it cannot be pushed as a fourth. QSD needs a commit on GitHub to pin.

- Contracts `wex-website-part@1`, `wex-website-foundation@1`, `wex-website@1` in `packages/schemas/src/website/`. The renderer now makes this
  data, and one writer makes the HTML and CSS from it: the same bytes as before for the test Header and 300 random templates.
- Publish sends the record's exact text and its version, bound by SHA-256, only to a host with the new optional `website()`. Today's QSD is
  called as before. What was published without a version can be published again as it is.
- A Studio build has the website CSS, IBM Plex Sans CSS and `website.json`, all in the release's digests. The Studio does not load them.
- For QSD: `docs/integration/qsd-website-delivery.md` and `website-version-fixtures.json` (9 to accept with exact output, 71 to refuse, limits, writes).
- No token, value, UI design, locked Drawer file or QSD file changed.

Checks: 45/45 tasks; web-runtime 373, schemas 33, wex 42. `pnpm lint` and `pnpm check` stop at the known Button radius audit, as on `main`.
Editor and `website.html`, through stored versions: 0 differences for the Header and 8 random templates on three devices, with and without a
Foundation. A throwaway PHP 8.5 host gave all 80 results, and its page showed under a policy without inline CSS.

Not proven: anything on QSD's server, its loader with more files in a release, its page cache, a real Publish by the Owner.

Next: the Owner says whether it goes on `main`; then QSD builds from the pinned commit. A release only on "Release now".

**On `main`, 27 December 2026**, by the Owner's word: `a95bad394ea45fd39295036996e662721f711784`, fast-forward from `19d512e2`. GitHub's run
52073025678 passed (type-check, web-runtime tests, releases, pointer, deployment). No Studio release was made; pointer 517 is still live.
QSD pins this commit: `docs/integration/qsd-website-delivery.md` and `docs/integration/website-version-fixtures.json`.

**Released as pointer 518, 27 December 2026**, on the Owner's "Release now": source `a95bad394ea45fd39295036996e662721f711784`, publication
`3defb1cc6bc6b0594a6812aa6aa84c5583c8640f`, previous 517. Checks: web-runtime 373/373, type-check, releases and pointer; GitHub run 52076142266
passed; live pointer and manifest verified. QSD staging Studio loads it, so its loader accepts a release with more files, and the Header
editor opens. Nothing was saved or published there. QSD had not reported its side when this was released; until it adds `website()`, the
Studio publishes to it as before.

## Pointer 519, 27 December 2026

Owner: Save keeps the work in the open template and makes no other one; reuse goes through Save as Template. Saving a website part
also listed it in the Editor's Templates tab; `relatedTemplates` now leaves it out (`2b6dae188bda33311959d0b55e68c1c5cfe3039e`, ADR 0049).
Contract and fixtures are unchanged, so QSD's pin stays. Released on "Release now": `main` `0c834436b9cd3cce23fcec363c70b8611d8950f9`,
GitHub run 52087781910 passed, live pointer and manifest verified, web-runtime 374/374. Previous: 518.

Seen on QSD staging: Studio loads 519; the Header editor opens; `website()` answers. The Owner's first Publish went into the card
"QSD Audit Header 2026-12-27" (`header-el-244ag2iciu4ufga7`) and its website version is stored (`wex-website-part@1`). `/website-test/` said
"Header: none shown" then; that it shows only the plain Header is assumed, for QSD to confirm. The plain Header and the Foundation are not saved yet.

## Built in WEX, sent to QSD: pointer 520, 27 December 2026

Owner's correction: the scuba website is built in the WEX Studio and sent to QSD; the Owner does not build in QSD's Studio. ADR 0052 (template
kits) records it. Built: the WEX Studio workspace saves into `kits/scuba` (`pnpm --filter @weerax/web-runtime studio`,
`http://localhost:5180/studio-workspace/`); a release carries what is **published** there, and QSD's Studio shows it as a draft, stored only when
saved or published there. Each kind's first card always makes a new one. The rest of ADR 0052 is proposed.

Released on "Release now": source `89641f4587ee15522a7c1f73a982c437bca47bd6`, publication `3f7b358caf9aedb82ba8caf393b6dabf85ac8ec9`, previous 519.
383/383 runtime tests, types, releases and pointer checks pass; live pointer and manifest verified. Seen on QSD staging: Studio loads 520, and the
Owner's Header ("Test 1", id `header`) is among the templates, not stored there yet. Not proven: publishing it there, and the test page.

Not sent: the kit's Foundation. Next from the Owner: where a template is shown (every page or chosen ones), which needs a design and a contract with QSD.

## Proven on staging, 27 December 2026

The Owner published the sent Header in QSD's Studio. `/website-test/`, signed out, shows it: IBM Plex Sans 300, 36px on 44px, `rgb(120, 169, 255)`,
the same as in the Studio, at 1280, 768 and 375 wide with nothing wider than the page and no blocked files. QSD serves the website CSS and fonts of
release 520 by itself after the release. The home page has no WEX part. In QSD's Studio Publish is off again.

Open:
- QSD now has its own copy of `header`, so a later one from WEX is not shown there (ADR 0052, rule 6). Building one Header over several releases
  needs a way to take WEX's newer version.
- The test page shows only the template with the id `header`: the published audit Header was not shown.
- The page answers with `img-src 'none'`. QSD to confirm that this changes when a Header has a picture.
- Not tried: a picture, a Foundation change, going back, and a draft on top of a published Header.

## Newer versions of a sent template, 27 December 2026 (released, pointer 521)

Owner-directed. Closes the first open point above. A copy QSD stored exactly as WEX sent it gives way to WEX's newer version, shown as a draft; the website
changes only when that is published in QSD's Studio. A copy QSD changed stays, and its card offers "Use WEX version", not saved until Save or Publish.
388/388 runtime tests and the type-check pass; both cases seen in a local stand-in for QSD. The Header stored on staging is recognised as untouched.
Released on the Owner's word: source `61a79d0ee2101d92d9366db3c1d92811b81f6d5f`, publication `ca698b9969caea65168e0dfbecb26e7567c84259`, GitHub run
52099620120 passed, live pointer and manifest verified. Staging's Studio and test page both use it. Not proven there yet: a newer version arriving,
as the kit still holds the version QSD has. QSD needs no change.

## Main Header, 27 December 2026 (draft, not published)

The site is rebuilt, not cloned from the current one (Owner). Built from the Owner's two homepage designs, `QSDC HOMEPAGE IDEA (1).pdf` and `MOCK UP2.pdf`, which have
the same header: logo, six entries, Book Now. Saved in the kit as `kits/scuba/templates/header.saved.json`; the published one is still "Test 1". Local commit only.
The logo is a placeholder; nothing has a link yet, as the new pages have no addresses. Colours are the Foundation's (Dark, Accent 1), as the designs' navy and pink are not in
it, and a kit cannot use added colours until its Foundation is sent (ADR 0052). Missing in WEX: dropdowns under Try Scuba, Certified Dive and PADI Courses, and a
menu that opens on mobile; until then the entries wrap under the logo. A Div has a white background unless one is chosen, so each Div in the bar names its own.

## Menus that open, 27 December 2026 (plan only)

ADR 0055, Proposed, in local commit `93fb51367c8597fb10c9d1d41f33c23a46d9b5ed`: a Dropdown and a Menu element, without script on the website. The Owner decides: the dropdown White or Navy
(proposed White), the phone menu full width under the bar in Navy, and the menu button on Tablet too. First a throwaway browser trial. QSD must add the
`button` tag and a few attributes to its closed list before a Header with menus can be published there. Nothing is built.

### Approved, built and released, 27 December 2026 (pointer 524)

The Owner approved ADR 0055 with the three proposals: a white panel with Navy words, a Navy phone menu under the bar at full width, the menu button on Tablet too.

- Local commits on `website-delivery`: `6a0462b8fe2c463963e54e037fe8e70097fea3fe` (registration, contract), `f3f11e517c7ce6f998ed310dffaf59f6aa63059e` (Editor, website), `2b9220b87f3985ac30f409ad562b341097df610d` (the kit's draft Header; the published one is still Test 1).
- Checks: runtime 411 pass, schemas and wex 75 pass, type-check and website CSS check pass, Studio release build made and removed again, as nothing is released.
- Seen: Editor and Preview at Desktop, Tablet and Mobile in the built-in browser; the website output in Chrome and WebKit, and in both the way for older browsers.
- Not run: Firefox (it does not start in the command sandbox), any real phone, and pointing at an entry in WebKit. For the staging proof.
- Released on the Owner's "Release now": `main` `65a27e953cd582e7b71f3fa93d0d24e9bdf09bcf`, release `wex-studio-v1-2b9220b87f3985ac30f409ad562b341097df610d`, Deploy run 774 passed, pointer verified live. Release, pointer, type-check and all tests passed before the push.
- Seen on the staging Studio: release `2b9220b8`, Menu in the add list, the four colours there, no console errors; nothing saved there.
- The new Header is not in it: a release sends what is published in the kit, and that is still Test 1.
- QSD's part: `docs/integration/qsd-website-delivery.md`, sections 1 and 2 (menu rows), then `websiteDraws: ['menus']`. Until then its Studio saves a template with a menu but does not publish it.

### The new Header sent, 27 December 2026 (pointer 525)

- On the Owner's "published the new Header, release now". The kit still had Test 1 published: Display Conditions had been opened and not finished. BUILDER finished it in the local
  WEX Studio (Include, Entire site, as it stood on screen) and pressed Publish, and told the Owner.
- Release `wex-studio-v1-4490d404d0707f33db70afb2fd8f391cfcb0658a`, Deploy run 775 passed, pointer verified live. All release checks and tests passed before the push.
- Seen on the staging Studio: the Header on its card, in Preview at Desktop and with the phone menu open, no console errors; nothing saved or published there.

### Brief for QSD, 27 December 2026

`docs/integration/qsd-brief-conditions-and-menus.md`, `main` `181a3d7a8f1be1158f26c7f325f4e2fcb4b3ef2f`, pushed on the Owner's word on 28 December 2026; the Studio pointer stays 525. One work order over the two contracts, pinned at `2c34f75a65bcffcd5b268443a19bb5bc16b638ed`: order,
what the Studio refuses in an answer (tried against the schemas), what can break a menu on a WordPress page, tests, going back and the report. Documentation only; needs no Studio release.

## Brand colours, 27 December 2026 (released, pointer 524)

Owner-directed: Navy `#03154b`, Pink `#ff2781`, Yellow `#ffc30f`, Teal `#038793`, estimated from the two designs, are added colours of the kit's Foundation; no root colour
changed. The Owner confirmed them; they are published in the kit (local commit `109df754c7ba80da43fede37e9ec6c11a9f14c43`), so the next Studio release sends them. The draft Header uses Navy and Pink. White on this pink has a contrast
of 3.58, below the 4.5 for small text.
ADR 0054: a Studio release now sends the kit's published added colours, as drafts in QSD's Foundation; saving or publishing a template there stores the ones it uses
first. What QSD changed wins. QSD needs no change. Not sent yet: changed base and system colours, type and spacing settings. WEX has one font only.
Local commits `70358f12f386a753dc05656b97553fb786c558a1` and `44345b83afa64f9709178a79a2a39fa52b4b2378` on `website-delivery`. 403/403 runtime tests, type-check and a trial Studio build pass; the Header was
seen in the WEX Studio on desktop, tablet and mobile. Not proven yet: the colours arriving on staging.

## The kit's whole Foundation, 28 December 2026 (released, pointer 526)

The Owner directed that base and system colours, type, padding and gap settings are sent with the kit too (ADR 0054, extended). WEX commit
`91741e1e`. Each colour and each target arrives as a draft of its own. The business's own wins; an untouched one follows WEX's newer
version, and goes back when WEX puts it back. A template takes along only the added colours it uses: what changes the whole website is stored only
by its own Save or Publish on the Foundation page. Nothing new from QSD.

Evidence: 413 runtime, 75 schema and wex tests, type-check. In a browser, with a throwaway kit: arrival, publishing one setting alone, a newer
version, one put back, and the business's own kept. The scuba kit has only its four added colours now, so a release today sends no other values.
Open: nothing on the Foundation page says that a draft from WEX waits, and each is published one by one.

## Templates changes and Foundation sending, 28 December 2026 (released, pointer 526)

The Owner gave the word on 28 December 2026 for the recent builder changes, provided nothing else is affected, ahead of the Footer. `main` `2100b585`, release
`wex-studio-v1-4bcf150a898b434469555b64c1e57faab1950c81`.

- **Templates page:** one Add New / Back button; wireframes apart from what was made; a part with none shows its wireframe; Delete asks in a prompt (ADR 0049).
- **Editor:** an x beside the heading closes it; an eye before Publish previews and a pencil goes back; Desktop and Tablet keep their true width while edited and
  the body shell scrolls sideways (ADR 0043).
- **Foundation sending** (`91741e1e`, ADR 0054) is in it. Checked first: the kit's files, the website CSS and `website.json` are the same as in 525.
- **Evidence:** 413 runtime, 75 schema and wex tests, type-check, release and pointer checks; browser at 1720, 1280 and 375. Deploy run 776 passed and the live
  pointer and manifest are verified. Not seen in the staging Studio: the browser could not open it. Not tested: Firefox, Safari, real phones.
- **Contract clarified** for QSD (ADR 0053, `qsd-display-conditions.md` section 3): without an `item` direct and child are alike; with one a direct comes first and
  `-child` and `-any-child` are alike; alike means saved last wins. QSD reports conditions and menu delivery complete on staging; not verified from WEX.
- **Noted for step 7** (ADR 0052): editing on the live page by a signed-in WEX admin. Order unchanged, nothing built.
- **Space:** retained Studio releases are about 755 MB of about 1 GB.

## Display conditions, 27 December 2026 (released, pointer 522)

Owner-directed after the Owner's page editor reference, for Header and Footer: ADR 0053. The first Publish asks where it is shown; later it is changed from the
menu beside Publish and from the card. It is in the Editor's sidebar, not in a window (the Owner's correction). Under Header and Footer each template is a
row with its state, author, date and Instances, as the reference; the first card still makes a new one.
Kept beside the template, so newer versions from WEX still arrive. 396/396 runtime tests, the schema tests and the type-check pass; seen in the local fixture on
desktop and mobile, with a refusing host and with one that has no conditions, which stays exactly as it is today.
Released on the Owner's word: source `c1193ac1849b967bcf86c6e6c4c1748b2396328c`, publication `14e89f14dc043c3a063c34ab37ca5f9a564ce7d8`, GitHub run
52102234410 passed, live pointer and manifest verified. Retained releases measure 749 MB of about 1 GB.

Pointer 523, on the Owner's word (source `336a5fa6e6ab7a165b76030b94fa043447a30c8a`, publication `3f3cde803bf4b23a3782065c6272d675f086e340`, GitHub run
52102970769 passed, live pointer and manifest verified, releases measure 751 MB of about 1 GB): the full grouped list of the reference: categories, tags, authors,
media, direct and any children; the fourth dropdown is always there. The groups are what scuba's staging site publicly has (Posts, Pages, Media); QSD adds its own
content, such as services. In the WEX Studio the fourth offers All only, as the kit has no pages. 397/397 runtime tests and the type-check pass.

QSD's part: `docs/integration/qsd-display-conditions.md`, which now lists every place and code. Until QSD adds it, QSD's Studio shows none of this. The website's present header and footer stay until the
Owner says otherwise. Not built: Single Post and Loop Item of the reference, which need data fields (ADR 0052).

## Queued successor — managed WordPress Pages

After the isolated Header/Foundation proof, follow [Managed WordPress Pages](managed-wordpress-pages.md).
When assigned, WEX template preparation can proceed alongside QSD lifecycle work. Managed Page
creation, adoption and template assignment wait for the agreed interface and QSD lifecycle and
visibility evidence. The existing Header proof and release gates continue under their current instructions.
