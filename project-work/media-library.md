# WEX Media Library — corrective package

Status: BUILDER ACTION REQUIRED
Phase: Media foundation — three Reviewer corrections
Actor: BUILDER
Candidate: `media-library` at `f07042727057d13cd08a6b40325ca6552d5463ae`; main `fa87d3b40834c74d42bd99a1fd9d421c3a332856`.
QSD: ON HOLD. No merge, release or deployment until independent review and explicit Owner approval.

**Reviewer verdict: Stop — architectural risk.** Owner approved all three corrections in one package, 2 January 2027. [Prior scope, candidate and Builder evidence](https://github.com/CodeByNath/WEXdesigns/blob/82db1d7cfd59efa847b88362435e045d64adc18c/project-work/media-library.md). Reviewer verified pushed refs/source/diff; no topic CI run; PHP unavailable to Reviewer, so Builder's 693 tests and PHP 8.2/8.5 runtime checks are reported, not independently rerun.

## Required corrections

1. **Draft privacy:** `admin-station-media-picker.js` calls `publish` before `choose` succeeds. Selection, preview, cancelled/failed edits and Save must not expose private files. Preserve stable references, use authenticated private previews and resolve public delivery only on successful explicit publication or separate deliberate Make public action. Coordinate publish failures, retries and concurrent uses; never unpublish media still used by another published record. Protect preview delivery against signed-out/unauthorised access and unsafe caching. Clearly distinguish Bin from Make private, including publicly reachable binned assets.

2. **Storage and reference safety:** `Storage::whyNotPrivate` accepts any probe response without the marker, follows redirects, disables TLS checks and caches success; it runs only at upload start. Require canonical, verified non-web-accessible storage or a positively established effective deny boundary; fail closed on uncertain paths, redirects/challenges/errors, unsafe configuration changes or unavailable verification. Protect registry, upload parts and existing private originals, not only new uploads. Do not weaken TLS or rely on a cached probe. In `Library::bin/delete/unpublish`, reference checks precede the registry lock and do not coordinate with host writes. Establish an enforceable host contract for reference creation and destructive changes (shared serialization, reservation or equivalent), fail closed when unavailable, preserve registry/files consistency across errors/interruption; a second unlocked check is insufficient. Prevent breaking saved/published references, including versions, and prove races and recovery.

3. **Template delivery:** `kit-plugin.mjs::kitTemplates` refuses any managed media reference; local Studio uses non-resolvable `media.wex.invalid` addresses. Deliver a minimal compatible path for ordinary website/template publishing with authorised assets, resolving stable references on the receiving business and preserving existing configurations. No private, unlicensed or customer media in Git/public artifacts. If a safe delivery path requires an expanded contract, stop for Owner decision; no bypass or silent broken images. Full portable kit export/import remains deferred.

## Boundaries and evidence

Use the existing topic only, isolated from Header work and later local website-delivery commits. Do not stash/reset/overwrite the Owner's checkout, change locked files/tokens, migrate existing records, or alter QSD. Update ADR 0067, media contract, Code Map, deferred QSD brief and handover; preserve existing installer integrity and rollback. Test draft/cancel/save/publish failures, unauthorised previews, unsafe storage responses/configurations, concurrent reference/delete/unpublish, registry/file failure recovery, existing templates and real media delivery, new/existing installation/update/rollback. Run full tests/type-check, Foundation audit (distinguish baseline), PHP 8.2, real WordPress and relevant browser checks; use a real video and representative nginx boundary test where feasible. Record exact evidence, limitations and Header-work preservation. Push only corrected topic and this handover; set AWAITING REVIEWER REVIEW. No new release or deployment.
