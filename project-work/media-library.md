# WEX Media Library — final isolation corrections

Status: BUILDER ACTION REQUIRED
Phase: Studio host service fallback and exact offered-kit verification
Actor: BUILDER:CODER
Reviewer verdict: **Stop — architectural risk** for candidate below; Owner approved both bounded corrections, 3 January 2027.
QSD: ON HOLD. Staging remains 541; no QSD reads, writes, adapter work or deployment.

## Evidence and authority

- Verified `main` at `59bb59b8d436cf432da10f208d070ab914f549c8`; existing `media-library` candidate `e45b7fd0f91436c7a95540a5ec77ec4a40572286` (two commits ahead). No merge or release.
- [Previous authorisation](https://github.com/CodeByNath/WEXdesigns/blob/c969b38c1497206c37741cb31c1fff52e94321ae/project-work/media-library.md); [Builder candidate and reported 737 tests / 116 WordPress checks](https://github.com/CodeByNath/WEXdesigns/blob/348e14911197899aa60fbac46c4fb7a8d966b9fc/project-work/media-library.md). Reviewer independently inspected source/ancestry, not reran tests.
- Explicit kit selection, approval for exact version/site, deterministic fixtures and pre-change installer refusal are retained. Follow ADR 0052, ADR 0067, existing deployment/Studio contracts, relevant Code Maps, root AGENTS and Service layout lock.

## One correction package

1. **No business sample fallback in deployed Studio.** `apps/web-runtime/src/studio-host.js` currently passes optional `servicesSnapshot` through unchanged, allowing missing host data to show QSDC sample courses, codes/prices. At the existing host boundary, normalise missing/unavailable/malformed input to a valid empty snapshot or safe existing unavailable state, never samples. Preserve correctly supplied business snapshots and authorised local design preview fixtures. Do not edit any locked Service file or change Service UI/layout, business IDs, forms or API. Add tests for absent, empty, invalid, unavailable and valid snapshots, plus deployed-host browser proof showing no QSDC sample services when no kit or an unrelated kit is selected. No QSD adapter changes.

2. **Exact offered-kit proof.** `packages/deployment/scripts/kit-selection.mjs` `offeredIn` compares element-ID sets and searches script text for digest strings. This does not bind the actual offered content or Foundation to the approved kit. Replace the heuristic with a deterministic, verifiable producer/consumer proof binding the actual offered template records, Foundation and relevant kit-bearing runtime inputs (including conditions/version metadata where applicable) to the declared immutable release and selected kit/version. Use existing kit and digest authority; avoid parallel identity/version systems. The package verifier must reject a listed no-kit with embedded kit content, hidden/mismatched records, same element IDs with changed content and retained digest strings, altered or unlisted Foundation, incompatible/missing proof, or incorrect release/selection. No proof based only on text presence or self-reported digest. Maintain exact media permission and target checks, fail closed before new/connect/update changes, preserve recovery/rollback and all previously accepted compatibility safeguards. If fulfilling this needs a new public contract or locked files, stop for Owner/Reviewer decision before widening scope. Prove using actual built variants and negative fixtures, not synthetic happy paths alone.

## Verification and handover

Reuse `media-library` in an isolated clean worktree. Never switch, stash, reset, merge or publish Owner's `website-delivery` checkout; preserve exact Header, branding, master kit files/versions, local changes and tracked/untracked status/diff evidence. No new branch beyond capacity.

Run full suite, type-check, PHP 8.2 deployment and real throwaway WordPress regression (selection, refuse-before-write, no-kit, update/rollback, media and existing data). Preserve prior deterministic tests and isolation assertions; record pre-existing Foundation radius-token audit. Document any limits. Push candidate only, exact SHA and evidence here; status AWAITING REVIEWER REVIEW; stop.

**Do not merge, release, advance pointer, distribute any package or change immutable releases until next independent review and Owner approval.** All previous packages remain blocked. No-kit release, reusable scuba placeholders, master library/update controls, real-host acceptance and QSD media integration remain separate gated work. Do not edit design to pass tests.
