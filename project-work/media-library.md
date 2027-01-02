# WEX Media Library

Status: BUILDER ACTION REQUIRED (push the candidate, and run PHP 8.2; both wait for the Owner's word, see "Open")
Actor: OWNER, then BUILDER, then REVIEWER
Candidate: branch `media-library`, `993f1ead2e9ea917eba3880e0843ae5424214793`, from `main` `fa87d3b4`. **Local only, not pushed**
QSD integration: ON HOLD — OWNER APPROVAL REQUIRED. Nothing was changed there

## Scope

Owner-approved work package "WEX Media Library", 2 January 2027. One bounded package: a library for a business's own files, put there by the deployment package; Site → Media; one picker for the image fields that exist.
Deferred by the Owner: video conversion, image optimisation, cloud storage, statistics, kit media export and import, QSD and moving existing media.

Decision: ADR 0067 (`docs/decisions/0067-media-library.md`). Contract: `docs/integration/wex-media.md`. QSD brief, not to be started: `docs/integration/qsd-media-library-brief.md`. Map: `docs/code-map/media-library.md`.

## Commits

1. `a12c53a4` the library, its records and the deployment
2. `993f1ead` the Studio's page and picker

## Evidence

- Tests: 693 pass, 0 fail (web-runtime 498, deployment 83, schemas 42, wex 42, identity 14, adapters 8, ui 6); type-check 10/10. `audit:foundation` fails with "Button radius token is missing", as on `main`.
- Throwaway WordPress 7.2, PHP 8.5.8, MariaDB 11.8: new and existing website, rights, upload, public and private, move, rename, in use, update, rollback. Files the same before and after.
- Browser: the WEX Studio on a copy of the kit, at 1280, 1024 and 375, light and dark.
- The Owner's uncommitted Header work in the main checkout: checksums the same before and after.

## For the Reviewer

- The server's `wex-deploy.php` changes by one argument, so its copy must be exchanged with package 1.1.0.
- No Background, Gallery or Video element exists, so none is connected.
- A public file in the Bin keeps its address until it is made private or deleted.
- A kit that shows a file of the library is refused by the build until kits can take files along.
- `website-delivery` has four later local commits that are not in this candidate.

## Open

- **PHP 8.2 was not run.** It is not on the Builder's computer. A search found nothing later than 8.2 in the code; that is no proof.
- Not tried: nginx, a real host, a real video, Safari, Firefox, WordPress 6.1 with the library.
- Pushing the branch for review: the Owner keeps all work local until the QSD builder is done.
