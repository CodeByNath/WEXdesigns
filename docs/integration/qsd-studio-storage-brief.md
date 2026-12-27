# Brief for QSD: store Studio templates, pictures and Foundation colours

Prepared 26 December 2026 from WEX Studio release 515
(`wex-studio-v1-a2c6f9bff7604eeefc657f59132d0bc39aa61d0c`).

## The job

The WEX Studio lets the Owner design Headers, Footers, pages, components and brand colours. It stores nothing itself. QSD must
store them, through connection points the Studio already has. Until then, that work is lost when the page is refreshed.

QSD needs to supply:

1. `templateAdapter`: stores templates.
2. Two picture events: store an uploaded picture, and offer the picture library.
3. `foundationProfileAdapter`: stores Foundation colours.

**First, check what QSD already has.** This brief was written without looking at the QSD repository. Some of it may exist
already, for example a `formConfigurationAdapter`, whose load, save and publish pattern can be followed.

**Not part of this job:** showing published templates on the public website, page web addresses, choosing which page uses which
Header or Footer, menus, forms and live service data. Do not change the WEX Studio files or edit the WEX repository.

## How it connects

The Studio reads one object, `globalThis.wexStudioHostOptions`, **once, when its entry script loads**. The adapters must be on it
before that. Add to the existing object; do not replace what is already there.

```js
globalThis.wexStudioHostOptions = {
  ...globalThis.wexStudioHostOptions,
  templateAdapter,
  foundationProfileAdapter,
};
```

An adapter missing `load`, `save` or `publish` is ignored without an error. The functions may be asynchronous.

The Studio does not send a business id. QSD decides the business from the signed-in session, on the server, and never trusts one
sent by the browser.

## 1. Templates

Per business and template id, keep two records: the **saved** (working) one and the **published** (live) one.

| Function | Must do | Must resolve with |
|---|---|---|
| `load(id)` | Read both records | `{ template, published }`, each a record or `null` |
| `save(template)` | Create or replace the saved record | `{ persisted: true, revision }` |
| `publish(template)` | Create or replace the published record | `{ persisted: true, revision }` |
| `list()` | Read every template of the business | An array of saved records (the published one if there is no saved one) |
| `remove(id)` | Delete both records | `{ persisted: true, revision }` |

`list` and `remove` are optional to the Studio, but QSD should supply both. Without `list`, extra templates, components and pages
are stored but not shown after a refresh. Without `remove`, Delete stays greyed out.

How the Studio uses them:

- Opening Templates calls `list()` once and `load(id)` for each of the 14 built-in kinds, at about the same time. An id with
  nothing stored is normal: return `{ template: null, published: null }`, not an error.
- Publish calls `save` first, then `publish`. If the second fails, the saved record stays saved.
- Rename and Duplicate call `save`. A rename does not change the published record until the next Publish.
- Deleting is permanent and has no Undo. Copies used in other templates are separate and must not be touched.

### A template record

```json
{
  "schema": "wex-template-configuration@2",
  "id": "header",
  "kind": "header",
  "roots": [
    {
      "id": "el-abcdefghijklmnop",
      "type": "div",
      "settings": {},
      "children": [
        {
          "id": "el-qrstuvwxyz234567",
          "type": "text",
          "content": { "kind": "static", "text": "Book your dive" },
          "link": "/contact",
          "settings": {},
          "children": []
        }
      ]
    }
  ]
}
```

- `id` and `kind` are lowercase words joined by hyphens, up to 120 characters. A built-in template's id is its kind (`header`);
  others look like `header-el-abcdefghijklmnop`. Do not limit them to a fixed list.
- `name` is present only on templates that have one, up to 80 characters.
- Elements can hold elements to any depth, so store the record as one JSON document, not as columns.
- Records with `wex-template-configuration@1` are still read. New ones are always `@2`.

## 2. Pictures

A template keeps only a picture's web address and its description, never the file. Both events bubble, so listen on `document`.
Only template pictures have `event.detail.choose`; the service editor fires the same events without it, so ignore those here.

| Event | When | `event.detail` |
|---|---|---|
| `wex:admin-media-pick` | The user clicks to choose a picture | `field`, `multiple`, `choose` |
| `wex:admin-media-files` | The user picked a file from their device | `field`, `files`, `choose` |

- **Library:** call `event.preventDefault()` on the pick event and open QSD's picture library. When a picture is chosen, call
  `choose({ src, alt })`. If the event is not cancelled, the Studio opens the device's file chooser, so the library should also
  offer upload.
- **Upload:** on the files event, store `files[0]`, then call `choose({ src, alt })` with the stored picture.

`choose` may be called later, once the upload finishes. It returns `false` if the picture is refused. The rules are:

- `src` is a full `https://` address, up to 2048 characters. `http://`, `blob:`, `data:` and relative addresses are refused, so
  the staging site must serve its pictures over https too.
- `alt` is required and is text up to 500 characters. Use `''` when there is none.
- `src` must stay valid. No links that expire, and warn before deleting a picture a template uses.

If an upload fails, do not call `choose`; show QSD's own error message. The Studio keeps showing the picture with a note that it is
only on this device, and leaves it out of what is saved.

```js
document.addEventListener('wex:admin-media-pick', (event) => {
  const { choose } = event.detail;
  if (!choose) return;
  event.preventDefault();
  openPictureLibrary((picture) => choose({ src: picture.url, alt: picture.alt ?? '' }));
});

document.addEventListener('wex:admin-media-files', async (event) => {
  const { choose, files } = event.detail;
  if (!choose) return;
  try {
    const picture = await uploadPicture(files[0]);
    if (!choose({ src: picture.url, alt: picture.alt ?? '' })) showUploadError();
  } catch {
    showUploadError();
  }
});
```

`openPictureLibrary`, `uploadPicture` and `showUploadError` stand for QSD's own code.

## 3. Foundation colours

Version 2, with type and spacing settings, is in [its own contract](qsd-foundation-profile-v2.md) (accepted 27 December 2026).

One profile per business, again with a saved and a published version.

| Function | Must do | Must resolve with |
|---|---|---|
| `load()` | Read both | `{ profile, published }`, each a record or `null` |
| `save(profile)` | Replace the saved profile | `{ persisted: true, revision }` |
| `publish(profile)` | Replace the published profile | `{ persisted: true, revision }` |

```json
{
  "schema": "wex-foundation-profile@1",
  "colours": { "accent": "#0f62fe" },
  "custom": [
    { "id": "reef-blue", "group": "base", "name": "Reef Blue", "value": "#0a7ea4" }
  ]
}
```

- Only changed colours are listed. A colour that is absent keeps the WEX value; do not fill it in.
- Each call sends the **whole profile**. Replace the stored one; never merge, or removed colours come back.
- Keep each custom colour's `id` unchanged. Templates refer to it.
- `colours` may be empty (`{}`), and `custom` is absent when there are none.

## Rules that apply to all of it

**Return exactly what was stored.** The Studio checks every record strictly. One wrong record makes `load` fail, and the Studio then
refuses to save over it. In a list, a wrong template is silently left out. Each of these was tested and is refused:

- An empty object that comes back as an empty list: `"settings": []` or `"colours": []` instead of `{}`. **PHP does this** when
  JSON is decoded to arrays and encoded again. Store and return the original JSON text instead.
- Extra keys, such as `updatedAt` in a record, or `revision` in what `load` returns.
- `null` where a key should be absent, such as `"name": null` or `"custom": null`.
- A missing `published` key in what `load` returns. It must be there, as `null`.
- A receipt with extra keys, or with `revision` as text. It must be a whole number, 0 or more.

**Confirm only what is stored.** Resolve once the write has succeeded. On any failure, reject. `fetch` does not reject on a 403 or 500,
so check `response.ok`. The Studio then keeps the user's changes on screen.

**Security, on the server for every request:**

- The user is signed in and may edit that business; publishing and deleting need whatever permission QSD requires for them.
- The request is protected against forgery (in WordPress, a nonce).
- No business can read or change another's records.
- The request body has a sensible size limit, is valid JSON, and has the expected `schema`; the `id` is well formed.
- Uploads are checked by their real content, not only their name. Decide deliberately whether to allow SVG, as it can carry scripts.
- Saved records are never shown publicly. Only published ones may be, in the later website job.

**If QSD runs on WordPress:** use a column large enough for long JSON (`LONGTEXT`, `utf8mb4`), and take care that slashes are not
stripped or added and that text is not run through HTML filters. Any of these changes the record.

**Two people editing at once:** the Studio does not send which revision it started from, so the last save wins. Keep a revision number
that goes up with every write, and consider keeping earlier versions so that a mistake can be recovered.

## An example adapter

`request` is QSD's own function: it adds the sign-in protection, throws unless `response.ok`, and returns the JSON.
The addresses are only examples.

```js
const send = (path, method, body) => request(path, { method, body: body && JSON.stringify(body) });
const at = (id) => `/studio/templates/${encodeURIComponent(id)}`;

const templateAdapter = {
  load: (id) => send(at(id), 'GET'),
  save: (template) => send(at(template.id), 'PUT', template),
  publish: (template) => send(`${at(template.id)}/publish`, 'PUT', template),
  list: () => send('/studio/templates', 'GET'),
  remove: (id) => send(at(id), 'DELETE'),
};

const foundationProfileAdapter = {
  load: () => send('/studio/foundation-profile', 'GET'),
  save: (profile) => send('/studio/foundation-profile', 'PUT', profile),
  publish: (profile) => send('/studio/foundation-profile/publish', 'PUT', profile),
};
```

## Done when

QSD's staging Studio runs release 515 or later (needed for Delete on the cards), and on it:

1. A Header with text and an untouched Div is saved, and is the same after a refresh and in another browser.
2. Publish updates the published record. A later Save leaves the published record alone.
3. A new template, a component and a page still show after a refresh.
4. Rename, Duplicate and Delete on a template card work, and are still right after a refresh.
5. A picture uploaded from the device, and one from the library, are both saved and show after a refresh.
6. A failed upload shows an error and saves no picture.
7. A changed colour and an added colour stay after a refresh. Resetting or removing them also stays.
8. With the server refusing writes, Save and Publish fail, nothing is reported as saved, and the changes stay on screen.
9. A signed-out user, and a user of another business, can neither read nor change anything.
10. Text with quotes, a backslash, an emoji and `<b>` comes back exactly as typed.

Report back what already existed, what was added, where the records are kept, and the result of each check.

## Where the rules come from

In the WEX repository, `CodeByNath/WEXdesigns` (read only):

- `apps/web-runtime/studio-host/README.md`: what the Studio accepts from its host
- `packages/schemas/src/composition/template-configuration.schema.ts`: templates
- `packages/schemas/src/forms/foundation-profile.schema.ts`: colours
- `apps/web-runtime/studio-host/template-test-adapter.js` and `foundation-profile-test-adapter.js`: small working examples
- `docs/decisions/` 0040, 0047 and 0049: the decisions behind them
