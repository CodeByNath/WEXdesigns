# Deployment

## Current operating status

- Last visited: 2027-01-03
- Last updated: 2027-01-03
- Verified against: `main` at `68e85499`. Accepted at `768af747`. Package 1.0.0 is made and checked, not published anywhere; no website has it.
- Scope: the theme that draws a website made in WEX, and the package and installer that put WEX on a website.

### Recent work (newest first)

- 2027-01-03: what a Studio release offers is proven from its script and from its commit; a host without services shows none (`src/studio-host-services.js`). Awaiting review.
- 2027-01-02: the kit is chosen for each package and never taken over from its Studio release; the tests have releases of their own. Awaiting review.
- 2027-01-02: the media library in the package, accepted at `9e439a43` ([map](media-library.md)). `MediaPlace` puts it there and back, and the files of a kit into it; `wex-deploy.php` gives it to the installer.

- 2027-01-01: accepted, on `main`; package 1.0.0 made from `68e85499` with the Studio release of `768af747`, and the shell 1.0.0 recorded.
- 2027-01-01: corrected after the second review: an error beside the theme, empty pages, how long one may stay unverified (`Window`), PHP 8.2.
- 2027-01-01: corrected after review: the package is checked from outside it, each action is allowed by itself, three outcomes, `confirm` and `recover`.
- 2027-01-01: first version (ADR 0066), with what a new website starts with (ADR 0065).

## Authority

- [ADR 0066](../decisions/0066-wex-shell-and-deployment.md), [0065](../decisions/0065-website-settings.md), [0051](../decisions/0051-wex-website-delivery.md),
  [0024](../decisions/0024-versioned-studio-release-delivery.md); order of work: [0052](../decisions/0052-wex-template-kits.md)
- [Contract and runbook](../integration/wex-deployment.md)

## Source

| Path | Has |
| --- | --- |
| `packages/deployment/shell/` | The theme. No look, business or setting of its own |
| `packages/deployment/host/` | `Host` the interface, `Package` its checked files, `WordPressSite` theme, signs of use, note and lock, `HomePage` what a visitor gets, `Window` who watches a live one and until when, `Deployment` the steps |
| `packages/deployment/host/MediaPlace.php`, `media/`, `loader/` | The [media library](media-library.md) |
| `packages/deployment/host/KitRecord.php` | Keeps every version of a kit's parts that came, in `wex_kits`. Only ever adds (ADR 0052) |
| `apps/web-runtime/studio-workspace/kit-release.mjs` | `kit.json` of a Studio release: made, and read back with every digest checked. Records: `packages/schemas/src/deployment/kit.schema.ts` |
| `apps/web-runtime/studio-workspace/kit-proof.mjs` | What the Studio of a release really offers, read from its script and compared with `kit.json`. `kitModule` in `kit-release.mjs` writes what it reads |
| `tooling/scripts/studio-release.mjs` | Releases; `proveStudioRelease` builds one again from its commit and compares every file |
| `packages/deployment/server/wex-deploy.php` | The command. Checks a package before any of it runs; never in a package |
| `packages/deployment/scripts/deployment-package.mjs` | Makes the package |
| `packages/deployment/scripts/kit-selection.mjs`, `kit-approvals.json` | Which kit, or none: what was said, what the Studio release really offers, and a person's word for it. `host/KitChoice.php` asks again on the website |
| `packages/deployment/test/releases.mjs` | Studio releases for the tests, always the same. No test reads the staging pointer |
| `packages/deployment/shell-versions.json` | Digest of each released shell: 1.0.0. Never shortened |
| `packages/schemas/src/deployment/deployment.schema.ts` | Package and order, and `WEX_NEW_WEBSITE_SETTINGS` |
| `packages/deployment/test/reference-host/` | A stand-in for WordPress and a host, for tests only |

## Checks

`pnpm --filter @weerax/deployment type-check` and `test` (needs `php`), and `@weerax/schemas` `test`.

## Safe changes

- A changed shell file gets a new version: in `style.css`, and in the mark in `index.php`. A test compares them.
- The order and the package are checked twice: in the schema, and in PHP on the website. Change both.
- A new place needs a later `wex-shell` contract, as hosts read `places`.
- No file in `host/` may load another: `wex-deploy.php` runs them all, from memory. Its own checks stay before the first of them.
- A new way to change the theme in use needs its own rule in `refuse()`; only the order that was done is a repeat.
- Only `whyNotWait()` lets one stay unverified, and only `settle()` with `confirm` ends that as done. A new kind of `unseen` goes through both.
- PHP 8.2 is the earliest: run the tests with it as well as with a current one.
- Nothing here may name a business; a test looks for it.
- What the Studio takes from a kit goes through `kitModule`, as one text. A second way in would not be proven.
- A kit comes only from `chosenKit()`. What cannot be established there is refused, never guessed.
- The installer writes only the theme folder, the theme in use, its own note, the kit that came, and the media library's code, empty storage and options. Everything else is asked of `Host`.
