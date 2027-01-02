# WEX Media Library — installation kit isolation correction

Status: BUILDER ACTION REQUIRED
Phase: Correct deployment kit selection/isolation and deterministic tests
Actor: BUILDER:CODER
Reviewer verdict: **Proceed with safeguards**; Owner approved this correction package, 2 January 2027.
QSD: ON HOLD. Staging stays at 541. No QSD reads, writes, adapter work, deployment or runtime changes.

## Baseline and authority

- Verified WEX main `59bb59b8d436cf432da10f208d070ab914f549c8`; existing topic `media-library` at `8772776b0118eb57e0c4364e56b699d6a9b67b56` is its ancestor. The intervening commit changes only staging-pointer.json. Pages run [53279930133](https://github.com/CodeByNath/WEXdesigns/actions/runs/53279930133) succeeded.
- [Staging delivery and open test evidence](https://github.com/CodeByNath/WEXdesigns/blob/1895ce172110a878344b2838f86b9dd72de00d4c/project-work/media-library.md). Builder reported unchanged Header, data, Settings and Connections on staging; Reviewer verified Git/pointer/workflow, not live interactions independently.
- ADR 0052 (master kit, explicit selection, draft copies, provenance, no business overwrite), ADR 0067 (private media and licensed kit delivery), existing deployment contract and relevant Code Maps on main govern. Read them before implementing. No new commercial identity, licensing, kit updater or speculative platform contract.
- Actual source: `packages/deployment/scripts/deployment-package.mjs` automatically takes the release's embedded kit via `kitIn`; `packages/deployment/test/packages.mjs` takes mutable staging pointer. `media-kit.test.mjs:84` assumes no kit; `deployment.test.mjs:26` expects no business data. The immutable 541 kit contains static QSDC/QUEENSLAND SCUBA DIVE COMPANY branding. Do not erase it from the Owner's design to make a test pass.

## Builder — one bounded package

1. Verify remote heads and reuse `media-library`, fast-forward to current main without force-push, in an isolated clean worktree. Never switch, stash, reset, copy, merge or publish the Owner's in-progress Header/design checkout (`website-delivery`, last reported `1ac3a669`). Preserve its tracked/untracked changes, master kit content, template/element IDs and version history. Record before/after evidence.
2. Separate business installation kit selection from the shared Studio release. Require an explicit approved kit identity/version or explicit no-kit choice; do not silently inherit the pointer's kit. Reject missing, unauthorised, mismatched or unavailable selection, including incompatible Studio builds; cover both package construction and installation/runtime handoff as necessary. Do not deliver a different business's kit or its content, media, Foundation or bindings. Inspect the Studio's embedded/default kit path as well as package files: omitting kit/parts alone is insufficient if the Studio still offers the unrelated kit. Fail closed if isolation cannot be established; do not invent a new contract or alter branding without Owner approval. Preserve existing selected-kit digest, licence, private-media, draft/publication, identity and rollback safeguards.
3. Make deployment tests deterministic using fixed no-kit and explicit-kit release fixtures, independent of the mutable staging pointer. Retain substantive isolation checks; do not merely remove assertions or blacklist industry words. Prove two unrelated business selections, no-kit, missing/mismatched selection and tampered package refusal, no cross-business content in delivered or offered kit, repeatability, existing customer data preservation and rollback. Test actual package builder and installer on PHP 8.2, and exercise Studio default/offer behaviour on stand-in host. Run complete repository tests/type-check and release validation. Report known Foundation radius-token audit separately; no unrelated fixes.
4. Push correction candidate only, report exact branch/SHA, changed files, test counts, evidence and limitations in this same work file; set AWAITING REVIEWER REVIEW and stop.

## Hard gates

No merge to main, release, pointer movement, deployment, published kit change or business package distribution until independent review and subsequent Owner approval. Package 1.1.0 remains blocked. No edits to immutable releases or Owner design. QSD media adapter, actual hosting/storage acceptance, kit marketplace/update UI/provenance and platform identity implementation remain on hold/outside scope. Retain topic branch until final reviewed closeout.
