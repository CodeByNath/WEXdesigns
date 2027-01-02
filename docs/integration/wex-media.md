# The media library

Prepared 2 January 2027. Decision: [ADR 0067](../decisions/0067-media-library.md). Contract `wex-media@1`. Server: `packages/deployment/media`. Records: `packages/schemas/src/media/media.schema.ts`.
**Not accepted or released.**

## 1. What the host does

Three things. Without them the library is there, and nothing of it can be used.

```php
add_filter('wex_media_access', fn() => ['who' => 'user-12', 'may' => ['look', 'change', 'delete']]);

add_filter('wex_media_references', fn($none, array $ids) => [
    'contract' => 'wex-media-records@1',
    'uses' => ['md-…' => [['place' => 'Header', 'published' => true], ['place' => 'Night dive, draft', 'published' => false]], 'md-…' => []],
], 10, 2);

// Every save, publish and return to an earlier version, of every record that can have a picture:
$media = apply_filters('wex_media', null);
$media->store([$record, $part], $isPublish, function () use (…) { /* begin, write, commit */ });
```

| | |
| --- | --- |
| `wex_media_access` | Who is signed in, by an id that is not a name or address, and what they may do. `null` for someone signed out. Also asked for every picture that is previewed |
| `wex_media_references` | For **every** id asked, the places that use it, in words for people, each with whether visitors see it; an empty list for none. Read it from the database, past any cache. Search everything: saved and published records, **every version that can be brought back**, services, settings. Every stored address has the id in it. Cannot be sure: `null` |
| `contract` in it | The host's word that it stores **all** its records through `store`. Say it only when that is true: until then the Studio lets nobody choose a file |

**`store($texts, $isPublic, $write)`**, in this order:

1. Give it all that is stored, as text. Texts without a file of the library go straight to `$write`, whatever state the library is in.
2. It takes the library's lock and waits 20 seconds at most. Each file has to be there, not in the Bin, and for a publish of this business. Otherwise it throws `WEX\Media\Refused` with a `status` and a sentence for the person, and `$write` was not called.
3. For a publish it makes the files public. Then it calls `$write`, which has **ended its own transaction when it returns**, or throws and has stored nothing.
4. `$write` threw: what was private is private again, unless a published record has it, and the error goes on to the host. Trying again is the same as the first time.

- Start no transaction before `store`, and call nothing of the library in `$write`: that would wait for itself and is refused.
- `apply_filters('wex_media', null)` is `null` without a library. Then refuse a record that has `/wex-media/ms-` in it.
- Deleting a record needs no `store`. Its files stay as they are.

Then the Studio is told where the library is, in `globalThis.wexStudioHostOptions`, before its script runs:

```js
mediaAdapter: '/?wex-media='
```

It has to be on the website's own origin. Without it there is no Media page, and image fields work as before. An object with the functions of `WexMediaAdapter` can be given instead.

## 2. Where things are

| | |
| --- | --- |
| Code | `wp-content/mu-plugins/wex-media/wex-media-<version>/`, and the loader `wp-content/mu-plugins/wex-media.php` |
| Private files, registry, unfinished uploads | `<beside the website's folder>/wex-media-private/<space>/`, or `<space>/` in the folder of the constant `WEX_MEDIA_PRIVATE` |
| Public copies | `wp-content/uploads/wex-media/<space>/<id>.<ending>` |
| Which version, which space, and that it was begun | The options `wex_media_code`, `wex_media_space` and `wex_media_made` |

- **The private folder is never in what the website gives out.** Each request looks at where it really is; in the website, around it, in another website, through a link, not writable or not to be told: the library is closed, to look at too. `media.closed` of `describe` and every answer (503) say why. Nothing else of the
  website or of an installation is stopped by it.
- **Set `WEX_MEDIA_PRIVATE`** in `wp-config.php` where the folder above the website is public too or cannot be written to: a whole path, without `..`, to a folder no website gives out. Make sure yourself that no `alias` or `root` of the web server leads there.
- **To move it,** move the whole folder first and then change the constant. A library that is not where it was is closed and never begun again.
- **PHP has to run as the website's own user**, also for WP-CLI, or the website cannot write in its folders.
- **Backup:** the private folder and the options `wex_media_space` and `wex_media_made`. The public copies can be made again from them, but back up `uploads` as always.
- **Damaged registry:** the library closes and changes nothing. `registry.previous.json` is the one before the last change; someone with the server puts it in place.

## 3. The requests

`<address>` followed by a path. `GET` to look, `POST` with JSON for the rest, always with the header `X-WEX-Media: 1`. An error has a status and `{"error": "a sentence for people"}`.

| Path | |
| --- | --- |
| `` | Contract, what this person may do, whether records can have files (`stores`), limits, folders |
| `assets` | `folder`, `kind`, `words`, `sort` (`new`, `old`, `name`, `size`), `from`, `bin`. 60 at a time, with `total` |
| `assets/<id>` | One. `POST` with `revision` and any of `name`, `alt`, `note`, `folder` |
| `assets/<id>/bin`, `restore`, `publish`, `unpublish`, `delete` | `publish` is Make public, a person's own decision. `bin` leaves a public one public; `unpublish` also works in the Bin. `delete` only from the Bin. `bin`, `unpublish` and `delete` only when nothing uses it, and that is known |
| `folders`, `folders/<id>`, `folders/<id>/delete` | Only an empty folder is deleted |
| `uploads` | `name`, `size`, `folder`. Answers with an id and the size of a part |
| `uploads/<id>/part/<at>` | The bytes from there. 409 with `received` says where to go on |
| `uploads/<id>/finish`, `drop` | Checks the whole file and adds it; or forgets it |
| `file/<id>/<until>/<seal>` | A private file, for the person who was given this address, signed in and still allowed to look, for a short time. `no-store`; not from another website's page |

Each asset has `reference`, the address to store, which leads nowhere until it is public; `address`, the same one while it is public; and `preview`, never to be stored.

409 means that something changed or is in use: ask again and show the sentence. An old `revision` is refused, so nobody writes over another's words.

## 4. Another place for the files

A class with the eight functions of `WEX\Media\Files`: `keep`, `has`, `read`, `remove`, `publish`, `unpublish`, `address`, `room`.

- Private is private: no address works without the library.
- `publish` and `unpublish` done twice are the same as once.
- The public address is `https://…/wex-media/<space>/<id>.<ending>` and stays the same for good.
- It knows ids only, never names or folders.

## 5. Kits

A kit is sent without files: an Image with one of the WEX Studio's library arrives empty, for the business to fill. To take files along is not built. The contract has what it needs:

1. Find them: `wexMediaIn(address)` on every address in a template gives `{ space, id }`.
2. Take them: only files that are public in the business the kit is made in, and that it is allowed to give away. Never its private ones.
3. Put them in: an ordinary upload into the other business's library, which checks it and gives it an id of its own.
4. Exchange each address in the template before it is stored there.

## 6. What was tried

2 January 2027, after the corrections.

- **Automatic,** on PHP 8.5.8 and 8.2.37: `media.test.mjs` (types, limits, paths, rights, previews, other businesses, uploads cut off, the Bin), `media-records.test.mjs` (drafts, publishes that fail or are killed, saving against taking away at the same moment, steps that fail, where the private folder may be), `media-deployment.test.mjs`
  (new, existing, update, rollback, failures at each step), `admin-station-media.test.mjs` (the Studio's side and the kit, over the real PHP).
- **On a throwaway WordPress 7.2,** both PHP versions, MariaDB 11.8, a new website and one that exists: a draft, a publish whose transaction is rolled back, a publish, previews for an administrator, a subscriber and someone signed out, a real H.264 video of 3.7 MB in parts and published, update and rollback with every file the same, and a private folder that is suddenly in the website.
- **A web server that reads no `.htaccess`,** as nginx: Apache 2.4 with `AllowOverride None` over that website. Public files are given out, and nothing private by any path.
- **By hand,** in the WEX Studio in the built-in browser on a copy of the kit, at 1280 and 375: choosing, preview and Save leave the file at 404 for anyone else, Publish gives it out; the Bin; the video; a service's image field.
- **Not tried:** nginx itself, a real host, Safari, Firefox, WordPress 6.1 with the library, more than one server.

## 7. The WEX Studio on this computer

`pnpm --filter @weerax/web-runtime studio` runs the same PHP library over `kits/<kit>/.media`, which is not in git. It needs PHP. Templates there have addresses at `https://media.wex.invalid/`, which is no website: the Studio shows them from the folder. They are never sent (section 5). A record of the kit that names a file is written by the same `store`, so it needs PHP too. Vite does not give out `.media` by its path.
