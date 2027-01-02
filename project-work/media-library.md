# WEX Media Library — staging delivered, awaiting final verification

Status: AWAITING REVIEWER REVIEW
Phase: Final delivery verification
Actor: REVIEWER
Main: `59bb59b8d436cf432da10f208d070ab914f549c8`, a fast-forward from `8772776b0118eb57e0c4364e56b699d6a9b67b56` that changes `staging-pointer.json` only. Topic `media-library` is kept at `8772776b`.
QSD: ON HOLD. No source read or changed, nothing installed, saved or published there.

[The authorisation this follows](https://github.com/CodeByNath/WEXdesigns/blob/8ad3536faf12b43eff92660455cfbfddd3789c26/project-work/media-library.md); [release, package and earlier evidence](https://github.com/CodeByNath/WEXdesigns/blob/7b4a4dc877187af9134c778fa8a49ea11be41339/project-work/media-library.md).

## Pointer

```json
{ "schema": "wex-studio-staging-pointer@1", "contract": "wex-studio-host@1", "change": "advance", "sequence": 541,
  "releaseId": "wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef",
  "manifestPath": "wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef/manifest.json",
  "manifestDigest": "sha384-w0TolgvfFvx4iut8V/d5CuUumJBoXae2avLRQKlNiBqwQBeQtS5G0MZD8dH5B/Na",
  "previous": { "sequence": 540, "releaseId": "wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490",
    "manifestDigest": "sha384-4hCTcbh8fgdi+qVtQbyTBzXU1mc2f0RyPyZhfFuqmgh7L7V1eg/jz8rABwzap1Oq" } }
```

Made and checked with the existing tools; all retained releases verify. [Pages run 53279930133](https://github.com/CodeByNath/WEXdesigns/actions/runs/53279930133): success. Live: pointer and manifest are the same bytes, 79 of 79 files match their digests, release 540 is still there. No rollback was needed.

## QSD staging, before (540) and after (541)

In the built-in browser, in the Owner's existing session, reads only (every recorded request a GET).

| Checked | Result |
| --- | --- |
| Studio | Runs 541, opens, no error; same menu; **no Media page** |
| Dashboard, Foundation, Templates, Pages, Services, Keywords, Connections | Same amount of text as before. Templates has 19 more elements: the hidden, empty notes this release adds |
| Header in the editor | Opens as before, Publish off as nothing differs; closed without saving |
| Stored templates, Foundation, overview | Same digests |
| Settings | Same values, revision 9 |
| Connections | "Moving Header and full screen menu" still active, same approval and offer |
| Website | Home page is the same HTML but for the release id. Its CSS, fonts CSS and script, served by QSD, are the release's bytes |
| Header on scroll, 1440 and 375 | Same at every stop, in flow, at the bottom and back at the top. One stop differed by 2px while still moving; it settles |

**Save and Publish** were tried on a stand-in host with throwaway records, not at QSD: a Header published by 540 opens in 541 as unchanged, a change saves as a draft only, Publish then updates the record and the website version, and 540 opens what 541 stored.

## For the Reviewer: two deployment tests now fail on main

On the pointer commit web-runtime is 502 of 502 and its type-check passes; `@weerax/deployment` is **108 of 110** (110 of 110 at 540). Pages CI does not run that package. Both tests take the release that the pointer names and expect it to have no kit:

1. `media-kit.test.mjs:84` expects a package without a kit. The test's own assumption.
2. `deployment.test.mjs:26` expects nothing of a business in a package. **This is real:** the scuba kit's Header has QSDC's own name and words, so `kit/parts/header.json` of package 1.1.0 would take them to another business. It was so in the package reported before; the tests then used release 540 and did not show it. The same Header has been in every Studio release's public script before.

Neither reaches staging, and no business has a package. Not corrected, as no implementation change was authorised. Suggested: placeholders for the business's name in the master kit (an Owner design decision), and a fixed release in both tests. Until then, give package 1.1.0 to nobody.

## Not verified

Saving, publishing, changing Settings or deciding Connections at QSD itself: not tried, as they would write. The signed-in person there may not change Settings or decide Connections. Safari, Firefox, real-host media storage. The Foundation audit still fails as before ("Button radius token is missing").

Owner's checkout (`website-delivery`, `1ac3a669`): status and diff have the same digests as before.

## Next

REVIEWER: verify, then say what happens with the two tests. The topic branch may be retired after that.
