# WEX Media Library — final corrective package

Status: BUILDER ACTION REQUIRED
Phase: Publication privacy and minimal kit media delivery
Actor: BUILDER
Candidate: `media-library` at `41bd3063e8a7873437e90302df2ba40b463c18d7`; main `fa87d3b40834c74d42bd99a1fd9d421c3a332856`.
QSD: ON HOLD. No merge, release or deployment until the next independent Reviewer cycle and explicit Owner approval.

**Reviewer verdict: Stop — architectural risk.** Owner approved both corrections in one package. Preserve the corrected draft/preview privacy, private storage and concurrency contract. [Second candidate and evidence](https://github.com/CodeByNath/WEXdesigns/blob/de70a968a83a7365aea7e49dc1695b1bb27a6f38/project-work/media-library.md); [previous assignment](https://github.com/CodeByNath/WEXdesigns/blob/3592ec92855a80b030e0c4d6cedfa43ba5d55bfa/project-work/media-library.md). Reviewer verified exact remote candidate, source and test assertions; no topic CI run; PHP unavailable to Reviewer.

## 1. Close publication privacy gap

`Library::store` (lines 183–215) calls `LocalFiles::publish` before the host transaction commits. `media-records.test.mjs` explicitly expects the public copy to exist after an interrupted, uncommitted publish until a library request repairs it. This violates private-until-successful-publication.

- Stage bytes privately; make public delivery conditional on durable successful publication or explicit Make public. An unauthenticated public request must never receive an uncommitted asset, even during a slow transaction or after process death, without requiring a later Studio request. No temporarily accessible static copy, guessed URL, cached response or cleanup-only substitute.
- Coordinate durable host commit, delivery, retry and recovery; avoid broken committed references and preserve other published uses. Fail closed where publication state is uncertain. Do not compromise stable IDs, authenticated previews, explicit public state, Bin semantics or post-revocation cache safety.
- Reuse the reference lock/contract; host retains record ownership, transactions, validation and lifecycle. WEX does not take over QSD persistence. Specify general adapter requirements, not QSD implementation.

## 2. Minimal authorised kit media delivery

`kit-files.mjs::asSent` currently removes managed Image content. Owner approved minimal transfer instead: a completed design must arrive with authorised media intact.

- Collect dependencies from the selected published kit, with explicit redistribution permission and manifest identities, type, size and digest. Transport by a private, integrity-verified deployment/import channel; never commit business files to Git or public Studio release artifacts. No draft/private/unlicensed or cross-business media leakage.
- Import through the receiving business's library; assign its own stable IDs and remap all supported media references, including links, before template storage. Preserve layout, alt text, identity, saved/published boundaries and existing external references. No silent stripping, placeholder URLs or source-business hotlinks.
- Make retries idempotent; validate all dependencies before committing the kit; handle missing, unauthorised, tampered and interrupted transfers without broken templates, partial public exposure or destructive rollback. Preserve existing business assets, Owner overrides and kit version/revision rules. Full general-purpose kit manager, cloud providers, optimisation and migration remain deferred.

## 3. Owner-approved master kit architecture — compatibility now, update UI later

WEX owns the versioned master kit library and authorised master media. Deployment installs an independent, business-owned clone of the selected default kit. Studio connects to WEX for available versions; business runtime and media remain functional offline from WEX. Upstream updates never automatically mutate installed copies; local edits never write upstream.

Preserve durable master kit/part/asset identities, immutable versions and digests, per-part installed baseline and source-to-local identity mapping (including media), without overwriting existing business IDs. The minimal transfer must retain sufficient provenance to compare installed baseline, current local customisation and new upstream version, including partial updates and dependency validation.

Future Studio update notification and three Owner-controlled choices: replace kit-owned designs, apply only upstream changes (three-way conflict detection), or selected template parts. All require preview/approval, conflict resolution, recoverable application and preservation of business data, credentials, connections, local assets and dynamic bindings. Even full replacement is limited to explicitly authorised kit-owned design. No automatic publish, destructive migration or implicit permission to replace local overrides.

Do not build the complete updater, UI or master-library service now. Reuse existing kit version authority (ADRs 0052/0054); record this decision and compatible contracts/metadata in the current topic. Add focused provenance, independent clone, local override and repeated-install tests. Continue the two existing corrections without restarting the package; if architecture conflicts with current implementation, identify the smallest compatible correction or stop for explicit Owner decision.

## Evidence and boundaries

Use existing isolated topic; never stash/reset or overwrite the Owner's design/Header checkout or absorb unrelated local commits. No QSD reads/writes, source migration, token/locked-file changes or release. Update ADR 0067, relevant kit/deployment authority, contracts, Code Maps and deferred QSD brief. Test concurrent unauthenticated reads before/during/after successful, failed and killed publications (including cache and recovery); authorised kit transfer to an independent business, remapping, retries, tampering, missing media, rollback and override preservation. Run full regression/type-check, Foundation audit, PHP 8.2 and real WordPress/browser tests; report limitations. Verify Header work unchanged, push corrected topic, refetch the latest coordination head (including this Owner decision), preserve concurrent work instructions, update this handover to AWAITING REVIEWER REVIEW and stop.
