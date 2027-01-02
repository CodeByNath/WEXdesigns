# Media library

## Current operating status

- Last visited / updated: 2027-01-02
- Verified against: branch `media-library`, from `main` at `fa87d3b4`. Accepted at `9e439a43`, 2 January 2027; merge and release approved by the Owner. In use at no business.
- Scope: the files of a business: the library on its website, Site → Media, and the picker of every image field.

### Recent work (newest first)

- 2027-01-02: accepted with safeguards. ADR 0052 no longer takes the first version that came for the base of a changed copy: unknown stays unknown.
- 2027-01-02: corrected after the second review: a file is public only after its record is stored, and a kit's files go along in the package, with the kit as it is for comparing later.
- 2027-01-02: corrected after the first review: choosing publishes nothing, private files are outside the website, records are stored under the library's lock.
- 2027-01-02: first version (ADR 0067).

## Authority

- [ADR 0067](../decisions/0067-media-library.md), [0066](../decisions/0066-wex-shell-and-deployment.md), [0052](../decisions/0052-wex-template-kits.md)
- [Contract](../integration/wex-media.md)

## Source

| Path | Has |
| --- | --- |
| `packages/deployment/media/` | The library: `Library` what can be done, `Careful` the lock, the note and what ends a cut-off change, `KitMedia` the files of a kit, `Sending` giving out a file, `Folders`, `Words`, `Records` what the host stores its records through, `Registry` the records and the lock, `Files` the storage interface and `LocalFiles` the first, `Types` what a file is, `Uploads`, `Access`, `Api` the requests, `Storage` its folders, `Website` WordPress |
| `packages/deployment/loader/wex-media.php` | What WordPress loads. The same for every version |
| `packages/deployment/host/MediaPlace.php` | Puts a version there, and back |
| `packages/deployment/scripts/kit-media.mjs` | Which files a release names, a person's word for each, and taking them into a package |
| `apps/web-runtime/src/admin-station-template-sent-media.js` | Exchanges the addresses of a template from WEX for the business's own, and back to compare |
| `packages/schemas/src/media/media.schema.ts` | Records, limits, the adapter, `wexMediaIn` |
| `apps/web-runtime/src/admin-station-media-client.js`, `-state.js` | The adapter over HTTP, and checking what any adapter says |
| `apps/web-runtime/src/admin-station-media-browser.js`, `-parts.js`, `-uploads.js`, `admin-station-media.css` | Folders, tools and cards: one for the page and the picker |
| `apps/web-runtime/src/admin-station-media.js` | The page and the Modal of one file |
| `apps/web-runtime/src/admin-station-media-shown.js` | Shows a stored address from the private file, in the shell, the locked fields and the page preview |
| `apps/web-runtime/src/admin-station-media-picker.js` | The picker, and the answer to `wex:admin-media-pick` |
| `apps/web-runtime/studio-workspace/media-server.mjs`, `media-router.php` | The same library on this computer; `kit-files.mjs` writes records with files through it |

## Checks

`media.test.mjs`, `media-records.test.mjs`, `media-kit.test.mjs` and `media-deployment.test.mjs` in `@weerax/deployment`; `admin-station-media.test.mjs` and `admin-station-template-kit.test.mjs` in `@weerax/web-runtime`. The PHP ones need `php`.

## Safe changes

- A changed file in `media/` needs a new `MEDIA_VERSION` in `deployment-package.mjs` once one is released: a folder that is there is never written over.
- The loader never changes. It is refused where other contents are in its place.
- No file in `media/` loads another. The installer runs `Storage.php` from memory.
- Anything that takes a file away or makes it public goes through `Careful`: the lock, the note, and `settle()`. The host is asked inside it, never before.
- Nothing is put in the public folder before the host's `$write` has returned. Not for a moment, not under another name.
- A new place in a template for a file's address holds the whole address and nothing else, or the kit's build stops.
- Read shared files as if another request just deleted them.
- `Storage::whyClosed()` remembers nothing and asks no server. Do not make it kinder.
- Nothing in the Studio publishes a file but Make public.
- A new type of file goes into `Types.php` and the schema, by its bytes. Never SVG or HTML.
- An id stays in the public address, or nothing can say where a file is used.
- The image fields are locked and need no change: the picker answers their event.
- The look has registered values only.
