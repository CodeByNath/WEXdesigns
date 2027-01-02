# WEX Media Library — final isolation corrections

Status: AWAITING REVIEWER REVIEW
Phase: Studio host service fallback and exact offered-kit verification
Actor: REVIEWER (independent verification)
QSD: ON HOLD. Staging remains 541; nothing of QSD was read, written or deployed.

## Evidence and authority

- Candidate: `media-library` at [`636aa90e762e607e659e7e2b34c5c5c0b7c973fa`](https://github.com/CodeByNath/WEXdesigns/commit/636aa90e762e607e659e7e2b34c5c5c0b7c973fa), four commits ahead of `main` `59bb59b8d436cf432da10f208d070ab914f549c8`. New in this cycle: `9f7ef216` (services) and `636aa90e` (kit proof).
- [Authorisation for this cycle](https://github.com/CodeByNath/WEXdesigns/blob/47c00f488be852ba7788d3e0b817f2a469a705c4/project-work/media-library.md), Owner-approved 3 January 2027; [the candidate before it](https://github.com/CodeByNath/WEXdesigns/blob/348e14911197899aa60fbac46c4fb7a8d966b9fc/project-work/media-library.md).
- ADR 0052 "Chosen for each business", `docs/integration/wex-deployment.md`, Code Map `deployment.md`.

## What was corrected

1. **No sample services in a deployed Studio.** `src/studio-host-services.js`, called in `studio-host.js`: missing, unavailable or malformed input is an empty list, with the reason in the console. A whole snapshot is passed on as the same object. Found on the way: a `product` that leaves out a section would have shown that section's sample, so it is completed with empty sections. Only `fixture.html` and the WEX Studio's own page give the samples, explicitly. No locked Service file changed (lock test passes).
2. **Exact kit proof,** in place of the element and digest search:
   - *From the script.* A build gives the Studio its kit as one text: templates, Foundation, conditions, versions, and the id and version of `kit.json`. The Studio reads its kit from it. `kit-proof.mjs` parses the script, takes out that one text, makes every digest again from the contents and compares the whole with `kit.json`.
   - *From the commit.* `proveStudioRelease` builds the release again from its own commit with that kit and compares every file. The package command always does both; only tests can pass another way in.
   - Package is 1.3.0. `kit.json`, kit versions, schemas, PHP host and installer are unchanged: no new public contract. Permission, target checks and rollback are as before.

## Verification

- 747 tests pass: web-runtime 509, deployment 125, schemas 43, wex 42, identity 14, adapters 8, ui 6. Type-check passes in all. Deployment also 125/125 on PHP 8.2.37.
- On really built Studios, with their digests made right again, 20 changed variants are refused: kit listed as none and the reverse, same elements and digests with other words, templates more or less, changed or unlisted colours, wrong id or version, wrong versions or conditions, templates outside the kit or in another script, two kits, no proof, proof in a remark, no list. Four more that only the rebuild finds (encoded text, a stray script, changed conditions, an added version), and a swapped kit.
- Release 541 rebuilt from its commit is the same byte for byte.
- Real command in a throwaway clone: a kitless release gives the same package twice; 541 refused; scuba refused with `--no-kit` and unapproved; one byte more, with right digests, refused by file name.
- Real WordPress 7.2 with PHP 8.5.8 and 8.2.37: 120 checks pass, with selection, refusal before any write, no kit, update, rollback, media and existing data.
- Browser, built Studios with no kit and with scuba as an unrelated kit: missing, empty, malformed and unavailable services show 0 and no QSDC course; valid and partial ones show only the host's own, in the Drawer too. Both design pages still show the samples.
- Releases and staging pointer verify. Foundation audit fails as before on `main`: Button radius token.
- Owner's `website-delivery` checkout: same HEAD `1ac3a669`, status and diff digests as before. Nothing under `kits/` or in the releases changed.

## Limits

- **541 and every earlier release are now refused for any package:** they have no such text. A package needs a new Studio release, which needs the Owner's word. Until then a deployed 541 still shows samples when its host gives none.
- The sample words are still in the Studio's script, in locked files, but nothing shows them.
- One malformed service empties the whole list. A host must give `value` as a number and a known `status`; check this for QSD's feed before it takes a later release.
- Conditions are bound to the release by the rebuild. They are not in the kit's version, so an approval does not name them.
- The rebuild takes about a minute and needs the commit, and the network if `pnpm` has not stored the packages. Rebuilt on macOS only.
- Not tried: real hosting, Safari, Firefox.

## Gates

**No merge, release, pointer move, package distribution or change to an immutable release until independent review and Owner approval.** All previous packages, 1.2.0 included, remain blocked. Kitless release, scuba placeholders, master library and update controls, real-host acceptance and QSD media remain separate.

Next: REVIEWER verifies `636aa90e762e607e659e7e2b34c5c5c0b7c973fa`.
