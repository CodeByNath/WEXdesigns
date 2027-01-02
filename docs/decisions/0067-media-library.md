# 0067: The Media Library

## Status

Owner-approved as a work package, 2 January 2027 ("WEX Media Library"). Built and tested; corrected twice the same day, after the first review (privacy of drafts, where private files are, records and files together) and the second (public only after the record is stored, kits with their files). **Accepted by the Reviewer at `9e439a43` with safeguards, and merge and release approved by the Owner, the same day.** Not in use at any business: a real host has to be proven first. Contract: [the media library](../integration/wex-media.md).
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

**Private until it is published.** A file is in a private folder; being public is a copy in a public one under its id. Choosing, previewing and saving change nothing in the library: the template gets the address that the file has for good, and nobody gets anything there yet. It becomes public in one
of two ways: the host publishes a record that names it, or someone presses Make public. The Studio shows a stored address from the private file, to the person signed in.

**A record and its files are stored together** (`wex-media-records@1`). The host stores whatever names a file through the library (`Records::store`), which holds the library's one lock until the host's own transaction has ended. In it each file is checked, and for a publish a copy is made ready in the private folder. Only when the host has ended its transaction does that copy go to its public place. The same lock is
held while the host is asked whether a file is in use and while it is taken away. So neither can happen in the middle of the other. In use, or not known: the Bin, Make private and Delete are all refused. A host that does not store this way has to say nothing, and then no record can have a file.

**Nobody gets a file before its record is stored for good.** Not while a slow transaction is open, not when it fails, and not when the server stops in it: there is nothing in the public folder that a web server could give out. Before anything is changed the file's id is noted. If the server stops after the
record is stored, the note says that a file is still to be given out, and the next request for that very address, or for any page of the website, does it from what the host has stored. Nobody has to open the Studio. Where it cannot be told what is stored, the answer is no. Visitors never wait for the lock.

**The Bin is not private.** The Bin puts a file out of sight in the Studio. A public one keeps its address there, is asked about first, is marked "Still public", and can be made private in the Bin.

**The host says who may do what,** in one answer: look, change, delete. No answer means no.

**One picker.** Every image field already asked its host for a picture; the picker is now the answer, and the fields did not change. It can take images, videos and documents, one or several, for the elements that come later.

**Storage is behind an interface of eight functions** (`Files`). Files on the server are the first. A cloud provider is another class; ids, registry, Studio and templates stay as they are. Its public addresses have to keep the form `…/wex-media/<space>/<id>.<ending>`.

**A kit's files go with the deployment package, and its templates with the Studio release.** Two ways, because a release is public and the files are not for everyone.

- A template in a release names a file as the WEX Studio has it, at `https://media.wex.invalid/`, which is no website. The release has the name and never the file.
- The package for a business is made from that same release. It gets exactly the files that the kit listed in the release needs, part by part, from the WEX Studio's library on the computer where it is made. Each has to be published there, unchanged, and have a person's word, for those very contents, that WEX may give it away. One that lacks any of this stops the package. Packages are private, and like the files never in git.
- The installer checks each file again and puts it in the business's own library, private, under an id of the business's own. All of them or none, before the Studio is connected. Brought again nothing changes; what the business did with one since stays; going back deletes none.
- The Studio exchanges each name for the business's own address before a template is shown or stored: pictures and links. The library says which is which, for good: that is also how a later kit can be compared ([ADR 0052](0052-wex-template-kits.md)). A template with a file that is not there is not offered, and the Templates page says so. It is never shown with a hole in it, and never with an address of WEX.
- From there it is a template like any other: publishing it makes its files public.

## Safety

- The type is read from the file's bytes, never from its name or what the browser says. Only JPEG, PNG, GIF, WebP, AVIF, MP4, WebM and PDF. No SVG or HTML, as they can hold code.
- Files are kept by id, so a name is never part of a path. Uploads come in parts with limits; what is not finished in a day is removed.
- **Private files are only ever outside the website's own folder,** by default beside it. The real path is looked at, with its links followed, at every request and before anything is read: not in or around WordPress, its content, its uploads or what the web server says it gives out, and not in a folder that looks like a website.
  Anything else, or not being able to tell, closes the whole library, with what to do. The server is not asked over the web whether a folder is safe: an answer today says nothing about tomorrow's settings.
- A preview needs the sign-in and the right to look at every request, is good for the one person it was made for, for at most two hours, and is never stored by a browser or a cache (`no-store`).
- No page gets the words of an error of the server, and who may not look does not hear how it is set up.
- Every request needs a header that another website cannot send, and the website's own origin.
- The registry is written whole or not at all, one at a time, with the version before it beside it.

## Other ways

| | Why not |
| --- | --- |
| WordPress's Media Library | The Owner decided against it. Its files are public, and known by number and path |
| A database table | A backup is then in two places, and the installer would have to change the database. Look again above 10,000 files |
| Store only the id in a template | Every stored template and every host would have to change |
| Keep everything public | A file added by mistake is then on the web at once |
| Make a file public when it is chosen (the first version) | A change that is cancelled, or only saved, had already shown it to everyone |
| Keep private files in `wp-content` behind `.htaccess`, tried over the web (the first version) | nginx does not read it, a redirect or a sign-in page looks like a no, and the settings can change afterwards |
| Make a file public just before the record is stored, and take it back if that fails (the second version) | Whoever asks in between gets it, and after a stop until someone opens the library |
| Put a kit's files in the Studio release | It is public, and a picture that one business may have would be everyone's |
| Send a kit without its files (the second version) | A finished design arrives with holes |
| Look for uses a second time before taking away | Still two moments, with a save between them |

## Limits

- 10,000 files, 1,000 folders, 8 deep. Images and documents to 25 MB, videos to 200 MB.
- No smaller copies of pictures, no video conversion, no cloud storage, no statistics, no kit manager. All deferred by the Owner.
- There is no Background, Gallery or Video element to connect: each needs its own approved design. Brand settings and services have only the image fields they had.
- **The website has to be able to write beside its own folder,** or to a folder named in `WEX_MEDIA_PRIVATE`. Where it cannot, or where the folder above is a public one too (`/var/www/html` is), there is no library until someone with the server names one. This is meant.
- PHP cannot see a server's whole setup. A web server told to give out that outside folder under another address (an `alias`) is not noticed.
- After a record is stored its file is a 404 for some milliseconds, and if the server stops just then until the next page or request. Never the other way round. Where the web server does not hand an address it has no file for to WordPress, a page has to be opened for it.
- After such a stop a file cannot be taken away for a minute, as the database may still be ending what it began.
- A kit with files needs an open library and https addresses, or nothing of the package is put there. On a local website without https its Studio says what it cannot show.
- A file of a kit that a business deletes for good comes back, private, with the next package that needs it.
- A file stays public when the last record with it is taken off the website; Make private takes it back.
- The lock is a file's lock: it serves one server, or several with one disk that has such locks.
