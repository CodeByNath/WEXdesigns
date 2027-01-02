# Brief for QSD: the media library

Prepared 2 January 2027. **On hold: nothing here is to be started without the Owner's word.** Nothing was changed or read at QSD for it. Decision: [ADR 0067](../decisions/0067-media-library.md). Contract: [the media library](wex-media.md).

It comes after WEX's review and release, and with the deployment package, whose own steps for QSD are in [putting WEX on a website](wex-deployment.md), section 6.

## What QSD would do

1. Answer `wex_media_access` from its own roles. Whoever may publish templates may `change`; only an administrator `delete`.
2. Store **every** record that can have a picture through `store` of the library, with its own database transaction inside: saving, publishing, bringing back an earlier version; templates, services, profile and settings. This is the largest part, and the library cannot be used before it is whole.
3. Answer `wex_media_references` from all those records and every version that can be brought back, each with whether visitors see it. Say `wex-media-records@1` in it only once 2 is done everywhere. If something cannot be searched, answer `null`. Answer only what is stored for good, past any cache and any open transaction, also for a visitor: after a server stopped, this answer alone decides whether a file is given out.
4. Give the Studio `mediaAdapter: '/?wex-media='` once 1, 2 and 3 work.
5. Allow two more places in its deploy: `wp-content/mu-plugins/wex-media*` by the package only, and the private folder, which no deploy may ever clean.
6. Put the private folder and `uploads/wex-media` in its backup.
7. Find out whether the folder above the website is private and can be written to. If not, set `WEX_MEDIA_PRIVATE` to one that is, and check that no rule of the web server leads there.
8. Let the web server hand an address under `uploads/wex-media/` that has no file to WordPress, and let no cache keep that 404.
9. Receive a package with a kit's files as something private, outside the public folders.
10. Accept a Studio release with one more file, `kit.json`, as it does `website.json`. Put the option `wex_kits` in the backup, and never write to it.

## What stays as it is

Pictures that are in use today keep their addresses. Nothing is moved: pictures go into the library when someone adds them. Moving the existing ones is a separate work package.

## Done when

- Signed out and without the right, every request is refused, previews too.
- A picture that is chosen and saved cannot be reached by anyone else; once published it can. A publish that fails, or is killed, leaves it private at every moment in between, for someone who keeps asking too.
- A template from WEX arrives with its pictures, each in QSD's own library, and no address of `media.wex.invalid` is stored or shown anywhere.
- Saving a record and deleting its picture at the same moment never ends with both done.
- A picture used in a service or a template cannot be deleted, and the place is named.
- A template from before opens, saves and publishes unchanged.
- An update and a rollback leave every file as it was.
