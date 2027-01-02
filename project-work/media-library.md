# WEX Media Library — staging adoption and delivery verification

Status: BUILDER ACTION REQUIRED
Phase: Staging pointer advance and guarded delivery verification
Actor: BUILDER
Reviewer verdict: **Proceed with safeguards** — Owner approved 2 January 2027.
QSD: ON HOLD for all implementation/deployment work. Only verification of consuming staging runtime is authorised; no QSD source, branch, backend, adapter, storage or production changes.

## Baseline and evidence

- WEX `main` and `media-library` both verified at `8772776b0118eb57e0c4364e56b699d6a9b67b56`. Accepted implementation: `9e439a433a8c2bb75a8132e2bd6f903c84e8e53a`; closeout source: `f98d7a352349166872649d0a4677be3f55408fef`.
- Target immutable release: `wex-studio-v1-f98d7a352349166872649d0a4677be3f55408fef`; manifest digest `sha384-w0TolgvfFvx4iut8V/d5CuUumJBoXae2avLRQKlNiBqwQBeQtS5G0MZD8dH5B/Na`.
- Current pointer 540: `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490`. Reviewer checked actual QSD staging StudioManifestVerifier, StudioAssetPath, StudioAssetGateway, StudioStagingPointer and WebsiteRelease source: the additional `kit.json` entry meets the generic inventory checks; only selected Studio and website assets are consumed. No QSD correction required on this evidence. Old/new manifest inventories compared: 76 unchanged entries, replaced Studio JS/CSS, one new kit.json; website assets unchanged. Source compatibility, not live adoption proof.
- [Pages workflow 53272029076](https://github.com/CodeByNath/WEXdesigns/actions/runs/53272029076) independently confirmed successful. Builder's prior live digest checks, 724 tests, PHP 8.2/8.5 and 102 WordPress checks, package 1.1.0 and limitations are recorded in [delivery handover](https://github.com/CodeByNath/WEXdesigns/blob/7b4a4dc877187af9134c778fa8a49ea11be41339/project-work/media-library.md). Foundation radius-token failure pre-existing, not authorised for correction.

## Builder — one bounded package

1. Sync/verify remote heads, exact baseline, target manifest/digest and existing pointer producer/validation authority. Use separate clean worktree from verified main, retaining existing topic branch; never touch, stash, reset, merge, publish or use the Owner's ongoing Header/design checkout (`website-delivery`). Preserve all uncommitted changes and record preservation evidence.
2. Use existing WEX pointer tooling to advance 540 to 541 targeting the exact immutable release above. Preserve previous-release chain and retained files. Verify pointer and release validation, exact diff (pointer only), required checks, remote ancestry and successful Pages deployment. Owner authorises this bounded WEX-only fast-forward promotion; do not rebuild/release unrelated design or change any implementation.
3. Verify live Pages pointer, manifest and asset digests; separately check QSD staging actually adopts 541, Studio opens without errors, existing Header/layout and scroll/display behaviour remain intact, Settings/Connections and existing template save/publish compatibility remain intact, no unexpected Media UI without the new adapter. Use non-mutating checks and isolated test records/stand-in host for writes; never publish or overwrite Owner design or real records. If authenticated staging checks require Owner action, record precisely what is unverified and ask; do not claim runtime acceptance.
4. If pointer delivery or runtime regresses, use existing monotonic rollback tooling to select the known-good release 540 targeted (higher sequence, not decrement); verify rollback and stop. No bypass, force push, QSD deployment, or production changes.

## Gates and handover

Media backend integration, private hosting/storage gate, kit updater/provenance, real-host acceptance and identity architecture remain outside scope. No package installation on any business. Return exact pushed SHA, pointer JSON, CI/live evidence and any limitations to REVIEWER; update this same work file to AWAITING REVIEWER REVIEW. Retain topic branch until independent final verification; do not start another package.
