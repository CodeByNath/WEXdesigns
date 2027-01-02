# The media library

Prepared 2 January 2027. Decision: [ADR 0067](../decisions/0067-media-library.md). Contract `wex-media@1`. Server: `packages/deployment/media`. Records: `packages/schemas/src/media/media.schema.ts`.
**Not reviewed or released.**

## 1. What the host does

Two WordPress filters. Without an answer both are a no.

```php
add_filter('wex_media_access', fn() => ['who' => 'user-12', 'may' => ['look', 'change', 'delete']]);
add_filter('wex_media_references', fn($none, array $ids) => ['md-…' => ['Header', 'Night dive'], 'md-…' => []], 10, 2);
```

| | |
| --- | --- |
| `wex_media_access` | Who is signed in, by an id that is not a name or address, and what they may do. `null` for someone signed out |
| `wex_media_references` | For **every** id asked, the places that use it, in words for people; an empty list for none. Search everything that is stored: saved and published templates, versions, services, settings. Every stored address has the id in it. Cannot be sure: `null` |

Then the Studio is told where the library is, in `globalThis.wexStudioHostOptions`, before its script runs:

```js
mediaAdapter: '/?wex-media='
```

It has to be on the website's own origin. Without it there is no Media page, and image fields work as before. An object with the functions of `WexMediaAdapter` can be given instead.

## 2. Where things are

| | |
| --- | --- |
| Code | `wp-content/mu-plugins/wex-media/wex-media-<version>/`, and the loader `wp-content/mu-plugins/wex-media.php` |
| Private files, registry, unfinished uploads | `wp-content/wex-media-private/<space>/`, or the folder in the constant `WEX_MEDIA_PRIVATE` |
| Public copies | `wp-content/uploads/wex-media/<space>/<id>.<ending>` |
| Which version, which space | The options `wex_media_code` and `wex_media_space` |

- **Set `WEX_MEDIA_PRIVATE` to a folder outside the public files** where the server does not read `.htaccess` (nginx). The library checks this over the web and stays closed for uploads until it is right; `describe` says so in `media.closed`.
- **PHP has to run as the website's own user**, also for WP-CLI, or the website cannot write in its folders.
- **Backup:** the private folder and the option `wex_media_space`. The public copies can be made again from them, but back up `uploads` as always.
- **Damaged registry:** the library closes and changes nothing. `registry.previous.json` is the one before the last change; someone with the server puts it in place.

## 3. The requests

`<address>` followed by a path. `GET` to look, `POST` with JSON for the rest, always with the header `X-WEX-Media: 1`. An error has a status and `{"error": "a sentence for people"}`.

| Path | |
| --- | --- |
| `` | Contract, what this person may do, limits, folders |
| `assets` | `folder`, `kind`, `words`, `sort` (`new`, `old`, `name`, `size`), `from`, `bin`. 60 at a time, with `total` |
| `assets/<id>` | One. `POST` with `revision` and any of `name`, `alt`, `note`, `folder` |
| `assets/<id>/bin`, `restore`, `publish`, `unpublish`, `delete` | `delete` only from the Bin |
| `folders`, `folders/<id>`, `folders/<id>/delete` | Only an empty folder is deleted |
| `uploads` | `name`, `size`, `folder`. Answers with an id and the size of a part |
| `uploads/<id>/part/<at>` | The bytes from there. 409 with `received` says where to go on |
| `uploads/<id>/finish`, `drop` | Checks the whole file and adds it; or forgets it |
| `file/<id>/<until>/<seal>` | A private file for someone who was given this address, for a short time |

409 means that something changed or is in use: ask again and show the sentence. An old `revision` is refused, so nobody writes over another's words.

## 4. Another place for the files

A class with the eight functions of `WEX\Media\Files`: `keep`, `has`, `read`, `remove`, `publish`, `unpublish`, `address`, `room`.

- Private is private: no address works without the library.
- `publish` and `unpublish` done twice are the same as once.
- The public address is `https://…/wex-media/<space>/<id>.<ending>` and stays the same for good.
- It knows ids only, never names or folders.

## 5. What a kit will need

Not built. The contract has it all:

1. Find them: `wexMediaIn(address)` on every address in a template gives `{ space, id }`.
2. Take them: only files that are public in the business the kit is made in, and that it is allowed to give away. Never its private ones.
3. Put them in: an ordinary upload into the other business's library, which checks it and gives it an id of its own.
4. Exchange each address in the template before it is stored there.

## 6. What was tried

- **Automatic:** `media.test.mjs` (types, limits, paths, rights, other businesses, uploads cut off, the Bin, in use), `media-deployment.test.mjs` (new, existing, update, rollback, failures at each step), `admin-station-media.test.mjs` (the Studio's side, over the real PHP).
- **On a throwaway WordPress 7.2,** PHP 8.5.8 and 8.2.37, MariaDB 11.8, 2 January 2027: a new website and one that exists; an administrator, a subscriber and someone signed out; upload, public, move, rename, in use, update, rollback. Every file the same before and after. Nothing in WordPress's own Media Library.
- **By hand,** in the WEX Studio in the built-in browser at 1280, 1024 and 375, light and dark: adding, folders, list, details, the Bin, choosing a picture in the Header's editor and saving it, on a copy of the kit.
- The automatic tests of the library and the deployment pass on PHP 8.5.8 and 8.2.37.
- **Not tried:** nginx, a real host, a real video, Safari, Firefox, WordPress 6.1 with the library.

## 7. The WEX Studio on this computer

`pnpm --filter @weerax/web-runtime studio` runs the same PHP library over `kits/<kit>/.media`, which is not in git. It needs PHP. Templates then have addresses at `https://media.wex.invalid/`, which is no website: the Studio shows them from the folder. A kit with one in it cannot be built yet.
