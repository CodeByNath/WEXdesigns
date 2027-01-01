# Putting WEX on a website

Prepared 1 January 2027. Decision: [ADR 0066](../decisions/0066-wex-shell-and-deployment.md). Source: `packages/deployment`. Records: `packages/schemas/src/deployment/deployment.schema.ts`.
**Nothing here is released.** QSD's part, in section 6, is on hold until the Owner says otherwise.

## 1. What a package holds

| | |
| --- | --- |
| `manifest.json` | Version, WEX commit, Studio release and its digest, shell version, what a new website starts with, what it needs, and a digest for each file |
| `shell/` | The theme `wex-shell-<version>` |
| `foundation/` | The first Foundation, which changes nothing of the WEX values, and its website version |
| `host/` | The installer and the interface the host answers |

Needs PHP 8.0 and WordPress 6.1 or later (run so far on PHP 8.5 and WordPress 7.2 only), MySQL or MariaDB, WP-CLI, and one website per WordPress. The Studio's own files are fetched and checked by the host, as now.

```bash
pnpm --filter @weerax/deployment package --release wex-studio-v1-<sha>
```

It needs a clean worktree, and prints the folder and the package's digest. `--trial` marks one that only a local or development website accepts. Releasing one is the Owner's word, and then the shell's version and
digest (`shellDigest`) go into `shell-versions.json`, so that a released shell can never change under its version.

## 2. What the host does

It answers the filter `wex_deployment_host` with an object of `WEX\Deployment\Host`. The installer loads that interface first, so declare the class in a file that is loaded within the filter.

| Function | Answers |
| --- | --- |
| `contracts()` | What it does already. All of these are needed: `wex-studio-host@1`, `wex-website@1`, `wex-website-part@1`, `wex-website-foundation@1`, `wex-shell@1`, `wex-studio-connections@1`, `wex-website-settings@1` |
| `whyNotNew()` | The first thing it has for this business, or null |
| `studio()`, `connectStudio()` | The release in use; changes to another, or to none. It checks the digest first, and refuses a release that cannot draw what is published |
| `hasFoundation()`, `storeFirstFoundation()` | Saves and publishes the two texts as they are, together, by the rules of [website delivery](qsd-website-delivery.md), only where there is none |
| `hasSettings()`, `storeFirstSettings()` | Stores all of them at once, only where there are none; then [the settings](qsd-website-settings.md) give these back |

`wex-website-settings@1` is the adapter of ADR 0065, and `wex-studio-connections@1` the one of ADR 0064.

**`wex-shell@1`**, on each page:

1. Take `get_theme_support('wex-shell')[0]`. Act only if `contract` is `wex-shell@1` and `file` is the very file that WordPress is about to use (`template_include`, last).
2. For each of its `places` that the host can fill, choose the template by Display Conditions, check it and write it, before anything is sent.
3. Print its HTML on `wex_shell_place_<place>`, and the CSS and script in `wp_head`, last, in the order of website delivery, section 5. Nothing published, or a failed check: leave the place empty and log it.
4. Answer `wex_shell_shows_title` with `true` only where `page-title` is on.
5. Keep the shell's `noindex`. Allowing a page in search engines needs a later contract.

## 3. A new website

1. Install WordPress and the host on it. Keep one of WordPress's own themes there. If the shell's folder is ever lost, visitors get an empty page until
   an administrator opens Appearance, Themes: WordPress then changes to its own theme by itself.
2. Set `WP_ENVIRONMENT_TYPE`; WordPress says `production` without it.
3. Copy the package to a folder that the web cannot reach, and look:

```bash
wp eval-file <package>/host/deploy.php describe
```

4. It changes nothing. `refusals` has to be empty and `isNew` true. Compare `target` with the website that is meant, and `package` with the digest that was approved.
5. Write the order, with that `target` and `package`:

```json
{
  "schema": "wex-deployment-order@1",
  "action": "new",
  "target": { "installation": "…", "address": "https://example.com", "environment": "staging" },
  "package": "sha384-…",
  "replaces": null
}
```

```bash
wp eval-file <package>/host/deploy.php run <order.json>
```

It checks, puts the shell there, connects the Studio, stores the Foundation and the settings, changes the theme, and asks for the home page. `homePage.is` is `right`, or `unknown` when a cache or a sign-in is in front of it: then look at it.

**If it fails** it says why and that the theme and Studio are as before. Put that right and run the same order again. Run after it was done, it says "nothing to do".

## 4. An update

`update`, with the new package. The business's templates, Foundation, settings and conditions are not touched. It is refused if someone chose another theme since, or if the version is not later. Shells from before stay in
their folders: keep the last one, for going back.

## 5. Going back

`rollback`, with the package that is in place. It brings back the theme and the Studio release from before, one step. What the business made since stays stored. The host may refuse the earlier Studio release if it cannot draw
what was published since; then everything stays as it is.

**If WordPress or the Studio does not open:** sign in at `/wp-admin/` and choose another theme under Appearance, or on the server `wp theme activate <theme>`. The installer then refuses to change the theme over that choice. To go on
from there, choose the shell's theme again.

After a rollback of `new` the first Foundation and settings stay, so the website is no longer new: go on with `connect`, naming the theme to replace.

## 6. A website that exists, and QSD

1. Back up the files and the database, and try it on a copy first. A copy is another website and needs its own order.
2. `connect` with `"replaces": null`. The website looks as before; the Studio is connected.
3. Compare the pages: the shell shows published templates only. Whatever the present theme prints besides them will be gone.
4. With the Owner's word for that website, `connect` with `replaces` naming the theme in use. Look at the home page, a page, a post, search, a wrong address, and as someone signed out.
5. Not right: `rollback`.

**For QSD**, read at `28e25aa`, when its work is taken up:

- `WebsiteSite` acts only on the theme support `qsd-website-header` and the action `qsd_website_header`. It has to take `wex-shell` and `wex_shell_place_header` as well, and both until the change is over.
- The `<h1>` in `qsd-shell/index.php` becomes the answer to `wex_shell_shows_title`. QSD has no stored settings yet, so today's title and bar stay on until the Owner switches them off.
- `connectStudio()` has to agree with `StudioStagingPointer`, which moves staging to new releases by itself: either the order or the pointer decides, not both.
- Its deploy writes only to the folders `qsd-platform` and `qsd-shell`. Bringing the package and its shell folder to the server needs the Owner's approval for that one more place.
- `/studio/`, `/station/`, `/website-test/`, services and the `qsd/v1` API do not use the theme and stay as they are.

## 7. What was tried

**Automatic:** the installer and the shell against a stand-in, `packages/deployment/test/reference-host`.

**By hand, 1 January 2027,** on a throwaway WordPress 7.2 with WP-CLI 3.0.1, PHP 8.5 and MariaDB 11.8, and a small host made for it:

1. `describe`; `new`, and again; `connect` beside and in place of a theme; `update`; `rollback`. Two at the same moment: one is refused.
2. The process killed, and a failure, at each of the host's three steps; the next run put it right. A shell page with a PHP error: the earlier theme came back.
3. Files that WordPress may not change: refused, and done once the shell's folder was put there.
4. Scuba's published Header on the home page, a page, a post, search, a category and a wrong address (404), signed in and out: `noindex` on each, no title, no bar, `/wp-admin/` open, no PHP notice. Chromium at 1280, 768 and 375.

**Not tried:** a real host such as QSD with its own checks and Connections, a server on the web with a cache, MySQL, earlier WordPress or PHP, Safari, Firefox.
