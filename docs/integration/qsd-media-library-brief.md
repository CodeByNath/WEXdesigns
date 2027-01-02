# Brief for QSD: the media library

Prepared 2 January 2027. **On hold: nothing here is to be started without the Owner's word.** Nothing was changed or read at QSD for it. Decision: [ADR 0067](../decisions/0067-media-library.md). Contract: [the media library](wex-media.md).

It comes after WEX's review and release, and with the deployment package, whose own steps for QSD are in [putting WEX on a website](wex-deployment.md), section 6.

## What QSD would do

1. Answer `wex_media_access` from its own roles. Whoever may publish templates may `change`; only an administrator `delete`.
2. Answer `wex_media_references` from **all** its records: saved and published templates and their versions, services, profile and settings. If one of them cannot be searched, answer `null`.
3. Give the Studio `mediaAdapter: '/?wex-media='` once 1 and 2 work.
4. Allow two more places in its deploy: `wp-content/mu-plugins/wex-media*` by the package only, and the private folder, which no deploy may ever clean.
5. Put the private folder and `uploads/wex-media` in its backup.
6. Find out which web server it has, and set `WEX_MEDIA_PRIVATE` if that does not read `.htaccess`.

## What stays as it is

Pictures that are in use today keep their addresses. Nothing is moved: pictures go into the library when someone adds them. Moving the existing ones is a separate work package.

## Done when

- Signed out and without the right, every request is refused.
- A picture used in a service or a template cannot be deleted, and the place is named.
- A template from before opens, saves and publishes unchanged.
- An update and a rollback leave every file as it was.
