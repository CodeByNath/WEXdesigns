# 0067: The Media Library

## Status

Owner-approved as a work package, 2 January 2027 ("WEX Media Library"). Built and tested. **Not reviewed, merged or released.** Contract: [the media library](../integration/wex-media.md).
It changes two sentences elsewhere: "WEX stores no files" in [ADR 0052](0052-wex-template-kits.md), and what the installer writes in [ADR 0066](0066-wex-shell-and-deployment.md).

## Context

- Pictures in templates, services and brand settings had no home in WEX. The Studio asked the host for one (`wex:admin-media-pick`), and no host answered from a library of its own.
- Every business needs the same: a place for its files, used from every editor, without WordPress's Media Library.
- Later, kits take their pictures along to a business, and files may be kept somewhere else than on the website's server.

## Decision

**WEX brings the library: the code, the storage contract and the Studio's page. The files and the registry are the business's own, on its own server.** WEX still has no server and keeps no business's file.

**It comes with the deployment package** ([ADR 0066](0066-wex-shell-and-deployment.md)): `new`, `connect` and `update` put it there. Each version has its own folder; a small loader that stays the same runs the one in use. Going back changes which version is used, and nothing else. No order, update or
rollback deletes or rewrites a file of the business.

**A file is known by an id that never changes.** The id has nothing of the name, folder or place in it: `md-` and 16 characters, in a business space `ms-` and 16 more. They are made as the ids of elements are, at random and never given twice.
The ids of the UI allocation authority ([ADR 0023](0023-dedicated-ui-allocation-identity-contract.md)) are for registered parts of WEX and not for a business's records, so they are not used here.

**What a template stores is the public address, as it did already.** The address has the space and the id in it, so the file behind any stored address can be found (`wexMediaIn`). Nothing that is stored had to change, and no template, record or Foundation is migrated.

**Private until it is used.** A file is in a private folder. Making it public puts a copy in a public one under its id. Choosing a file in an editor makes it public, and the picker says so. Taking it back removes the copy.

**What is in use is not taken away.** Only the host knows where its records name a file. It is asked before a file goes to the Bin, becomes private or is deleted for good. In use: refused, with the places named. Not known: it may go to the Bin, as that can be undone, and nothing else. A public file in
the Bin keeps its address until it is made private or deleted, so the Bin never breaks a page.

**The host says who may do what,** in one answer: look, change, delete. No answer means no.

**One picker.** Every image field already asked its host for a picture; the picker is now the answer, and the fields did not change. It can take images, videos and documents, one or several, for the elements that come later.

**Storage is behind an interface of eight functions** (`Files`). Files on the server are the first. A cloud provider is another class; ids, registry, Studio and templates stay as they are. Its public addresses have to keep the form `…/wex-media/<space>/<id>.<ending>`.

**For kits, later:** the contract has what is needed to find a template's files, read them, add them to another business's library, and exchange the addresses. Each business has its own space, registry and keys, and an id of one is nothing in another. Until that is built, a kit that shows a file of the library is not built.

## Safety

- The type is read from the file's bytes, never from its name or what the browser says. Only JPEG, PNG, GIF, WebP, AVIF, MP4, WebM and PDF. No SVG or HTML, as they can hold code.
- Files are kept by id, so a name is never part of a path. Uploads come in parts with limits; what is not finished in a day is removed.
- The private folder is asked for from the web before files are accepted. If it answers, the library stays closed and says what to do.
- Every request needs a header that another website cannot send, and the website's own origin.
- The registry is written whole or not at all, one at a time, with the version before it beside it.

## Other ways

| | Why not |
| --- | --- |
| WordPress's Media Library | The Owner decided against it. Its files are public, and known by number and path |
| A database table | A backup is then in two places, and the installer would have to change the database. Look again above 10,000 files |
| Store only the id in a template | Every stored template and every host would have to change |
| Keep everything public | A file added by mistake is then on the web at once |

## Limits

- 10,000 files, 1,000 folders, 8 deep. Images and documents to 25 MB, videos to 200 MB.
- No smaller copies of pictures, no video conversion, no cloud storage, no statistics, no kit export. All deferred by the Owner.
- There is no Background, Gallery or Video element to connect: each needs its own approved design. Brand settings and services have only the image fields they had.
- On a server that does not read `.htaccess`, the private folder has to be put outside the public files (`WEX_MEDIA_PRIVATE`).
