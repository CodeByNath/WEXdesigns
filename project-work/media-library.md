# WEX Media Library — installation kit isolation correction

Status: AWAITING REVIEWER REVIEW
Phase: Correct deployment kit selection/isolation and deterministic tests
Actor: REVIEWER
QSD: ON HOLD. Staging stays at 541. Nothing of QSD read, written or deployed.

## Candidate

`media-library` at `e45b7fd0f91436c7a95540a5ec77ec4a40572286`, two commits on `main` `59bb59b8d436cf432da10f208d070ab914f549c8` (fast-forward, no force). Not merged, released or deployed. [Compare](https://github.com/CodeByNath/WEXdesigns/compare/59bb59b8d436cf432da10f208d070ab914f549c8...e45b7fd0f91436c7a95540a5ec77ec4a40572286).

## What was wrong

- The package took over whatever kit its Studio release had, with QSDC's name and Header.
- Leaving it out of the package is not enough: **every Studio release has the kit built in and offers it.** Also 540 and earlier, which do not list it, so package 1.0.0 is affected too. Neither went to a business.

## What it does now (ADR 0052, "Chosen for each business")

1. `--kit <id>@<version>` or `--no-kit`; no default. `scripts/kit-selection.mjs`
2. The Studio release must offer exactly that. Its `kit.json` is compared with its script, both ways. Unlisted, hidden, other, older, or colours only: refused.
3. A kit needs a person's word in `kit-approvals.json`, per version, for one website or for every business. **The list is empty**: no kit can go to anyone.
4. The package says the choice (`selection`, an optional field of `wex-deployment@1`). `host/KitChoice.php` compares it, and the website, before any change. Rollback and recover are never refused for it. `wex-deploy.php`, `Host` and the order are unchanged.
5. A Studio without a kit: `WEX_STUDIO_KIT=none`, released with `--kit none`. Default as before: scuba.
6. Version 1.2.0. 1.1.0 stays blocked.

Files: `packages/deployment`, `packages/schemas` (deployment, kit), `vite.studio-host.config.ts`, `studio-release.mjs`, tests, four documents. Nothing in `kits/`, the Studio's source, releases or the pointer.

## The two tests

Both use fixed releases (`test/releases.mjs`); no deployment test reads the pointer. The check for business words in a package stays word for word, and `kit-selection.test.mjs` adds ten tests.

## Evidence

| | |
| --- | --- |
| Tests | 737 pass: web-runtime 504, deployment 120, schemas 43, wex 42, identity 14, adapters 8, ui 6. Type-check all |
| PHP 8.2.37 | Deployment 120 of 120 |
| Real WordPress 7.2, PHP 8.5.8 and 8.2.37 | 116 checks: the 102 from before, and 14 new: kit for another website refused with the database the same, none, own kit, rollback with the business's page kept |
| Two unrelated businesses | Each package, website and Studio has only its own words and colours; same bytes twice |
| Refused | Nothing said, wrong kit or version, no approval, other website, seven changed manifests with an approved digest, changed bytes |
| Real 541 and 540 | 541 refused without a kit and without approval; 540 refused |
| Whole way, throwaway copy, not pushed | No-kit Studio released, packaged twice with the same bytes, installed, connected, rolled back, both PHP versions |
| Studio on a stand-in host | Without a kit: WEX colours and empty sketches, nothing of QSDC's kit. Default build: the scuba Header, as before |
| Releases, pointer | Verified. Foundation audit fails as before (Button radius token) |

Owner's checkout before and after: `1ac3a669`, same status and diff digests (`3056e6e9`, `608cd112`).

## Open

1. **Sample services, not fixed.** The Studio shows six QSDC courses with codes and prices where a host gives no `servicesSnapshot`; with an empty one it shows none. They are in the locked Service files. The runbook now requires the host to give it; the installer does not check that. Owner: is that enough, or replace the samples?
2. No release without a kit exists, so no package can be made for a business yet. It needs the release approval.
3. Scuba kit for another dive business: needs placeholders, Owner's design.
4. An approval is a reviewed line in git; that a kit for "every business" is neutral is a person's word, not checked by machine.
5. A host that changes its Studio release by itself could bring in another kit. Runbook: keep to the package's.

Not tried: real hosting, Safari, Firefox, MySQL.

Next: REVIEWER. Topic branch kept. Package distribution stays blocked.
