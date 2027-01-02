# WEX Media Library — authorised closeout and release

Status: BUILDER ACTION REQUIRED
Phase: Accepted foundation — merge, release and delivery verification
Actor: BUILDER
Accepted candidate: `media-library` `9e439a433a8c2bb75a8132e2bd6f903c84e8e53a`; main `fa87d3b40834c74d42bd99a1fd9d421c3a332856` at review.
QSD: ON HOLD until WEX delivery independently verified and Owner separately authorises QSD work.

**Reviewer verdict: Proceed with safeguards.** Owner approved closeout, merge and WEX release. Publication privacy, private storage, reference protection, authorised kit delivery and version history accepted at this boundary. [Candidate, Builder checks and limitations](https://github.com/CodeByNath/WEXdesigns/blob/3cff2b349915b80d8a1badf4c4e0969309d17307/project-work/media-library.md); [approved master-kit architecture](https://github.com/CodeByNath/WEXdesigns/blob/c01b852d95e99bd34c248892ae06395157847282/project-work/media-library.md). Reviewer verified source, exact refs and test coverage; no topic CI; PHP tests reported by Builder, not independently rerun.

## Safeguards carried forward

- **Kit update gate:** receiving version history is not proof of the actual baseline of a customised local part. Remove the incorrect claim in ADR 0052 that using the first received version always protects more local work; unknown provenance must fail closed. Record actual applied per-part baseline/identity when the future updater is authorised, before any three-way update or automatic conflict resolution. Keep the updater/UI deferred. Explicit business approval, local data and overrides remain protected; no automatic publish.
- **Real hosting gate:** before QSD Media Library activation, independently prove canonical private storage and server aliases, correct missing-file routing and no cached negative responses, public asset cache invalidation/revocation and interrupted publication recovery on SiteGround. Preserve PHP 8.2, reference lock/committed-state contract, and existing production safeguards. No QSD work in this package.

## Authorised Builder closeout

1. Fetch latest coordination and exact remote refs; preserve unrelated work. Correct only the accepted baseline safeguard documentation and closeout metadata; if additional source changes or main divergence are needed, stop for review. Use isolated checkout; do not stash/reset/overwrite the Owner's Header/design checkout, absorb unrelated local commits, change kit designs or locked files/tokens.
2. Revalidate the release candidate: full tests/type-check, PHP 8.2 and relevant real WordPress/media and kit checks, release/package integrity; distinguish the existing Foundation audit failure and any new failures. Stop on new regressions. Record exact SHA, diff and evidence. Fast-forward merge accepted source plus authorised closeout documentation to WEX main only; no force-push.
3. Use existing immutable Studio release and deployment package tooling. Verify release source ancestry, manifest/digest, retained versions, authorised private kit files (never public Git/Pages), package compatibility and Pages CI/publication. No deployment to a business. Keep the QSD-consumed pointer unchanged until immutable WEX delivery is verified; inspect pointer/automatic-adoption boundary and prove any authorised WEX pointer advancement is backward-compatible with existing hosts and does not overwrite design or activate the new QSD adapters. If that cannot be established, stop and request Owner decision before advancing it. No new QSD release dependency or forced application of kit changes.
4. Update existing WEX handover and this work file with exact main/release/package/pointer SHA, CI and published artifact verification, remaining limitations, and evidence Owner design unchanged. Mark AWAITING REVIEWER REVIEW for final delivery verification. Retain topic until independently verified; only then retire completed topic under normal governance. Keep QSD on hold; no new work package or business activation.

