# WEX Media Library — released, awaiting delivery verification

Status: AWAITING REVIEWER REVIEW
Phase: Final delivery verification
Actor: REVIEWER
Main: `8772776b0118eb57e0c4364e56b699d6a9b67b56` (fast-forward from `fa87d3b40834c74d42bd99a1fd9d421c3a332856`); `media-library` is the same commit, kept until verified.
QSD: ON HOLD. Nothing of it was read or changed. Owner decision needed on the staging pointer, below.

[The authorisation this follows](https://github.com/CodeByNath/WEXdesigns/blob/adcde731db991fc7da19a75c9569db5613245b15/project-work/media-library.md); [candidate, earlier checks and limitations](https://github.com/CodeByNath/WEXdesigns/blob/3cff2b349915b80d8a1badf4c4e0969309d17307/project-work/media-library.md); [approved master-kit architecture](https://github.com/CodeByNath/WEXdesigns/blob/c01b852d95e99bd34c248892ae06395157847282/project-work/media-library.md).

## Delivered

| What | Exact |
| --- | --- |
| Accepted source | `9e439a433a8c2bb75a8132e2bd6f903c84e8e53a` |
| Closeout documents only (5 files, 8 lines added, 7 removed) | `f98d7a352349166872649d0a4677be3f55408fef` |
| Studio release commit, its 80 files only | `8772776b0118eb57e0c4364e56b699d6a9b67b56` |
| Release | `wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef` |
| Its manifest digest | `sha384-w0TolgvfFvx4iut8V/d5CuUumJBoXae2avLRQKlNiBqwQBeQtS5G0MZD8dH5B/Na` |
| Package 1.1.0, not a trial, in `packages/deployment/dist/` of the Builder's checkout, not in git, given to nobody | `sha384-h7Tim5ZttlMRTJhQ7iXKG7YF0rKoEp5tsN0n6fvTmUVvxwLwr2i+xnRNKbDcgOKU` |
| Staging pointer, **unchanged** | 540, `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490` |
| Pages run | [53272029076](https://github.com/CodeByNath/WEXdesigns/actions/runs/53272029076), success at `8772776b` (type-check, tests, releases, pointer, deploy). The run of `f98d7a35` was cancelled by it, as the workflow does |

ADR 0052 no longer says that the first received version protects local work: that a version came does not show that it was used, unknown stays unknown, such a part is not compared three ways or settled by itself, and the version a part was really taken from must be recorded before any updater.

## Evidence

- On `f98d7a35`: 724 tests pass (web-runtime 502, deployment 110, schemas 42, wex 42, identity 14, adapters 8, ui 6); deployment 110 of 110 on PHP 8.2.37 too; type-check 10 of 10. Real WordPress 7.2 with MariaDB on PHP 8.5.8 and 8.2.37: 102 checks. No new failure.
- Foundation audit FAILS as on main before: "Button radius token is missing".
- Every retained release and the pointer verify against the earlier main. No retained release changed.
- Live: all 79 files of the release fetched from Pages, each with its digest; the manifest is the same bytes; the live pointer is still 540 and its release is still there.
- The package, made twice from the release, is the same byte for byte. Put on throwaway hosts on both PHP versions: new, the same again, beside an existing theme, and back.
- The public kit has one part, the Header, and names no file. No private file is in git, the release or the package.
- Owner's checkout (`website-delivery`, `1ac3a669`): status and diff have the same digests as before the work. None of its commits are in main.

## Staging pointer: Owner decision needed

QSD's staging takes the release the pointer names by itself. Shown here:

- The website's CSS, fonts, script and `website.json` are the same bytes as in release 540. Of the 78 earlier files, 76 are the same; only the Studio's own JS and CSS differ.
- With no `mediaAdapter`, as now, both releases open with the same menu, no Media page and no error (checked in a browser with an empty host).

**Not shown:** whether QSD's reader accepts the one new file, `kit.json`. That is in QSD's code, which is not to be read now. So the pointer was not moved, as instructed. Until it moves, staging shows the Studio of 540.

## Not verified

nginx, SiteGround or any real host, Safari, Firefox, WordPress 6.1 with the library, a kit with files in a published release. The real hosting gate and the kit update gate of the authorisation stay open. No business has the package. The updater and its UI are not built.

## Next

1. REVIEWER: verify this delivery independently; then the topic branch may be retired.
2. OWNER: decide on the pointer. It needs someone allowed to check QSD's reader, or the Owner's word.
