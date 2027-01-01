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

**Not in it:** `packages/deployment/server/wex-deploy.php`, the one way in. It checks a package before any of it runs, so it may not come with one. Whoever manages the server takes it from the approved commit of this repository, compares
it with `git show <commit>:packages/deployment/server/wex-deploy.php`, and keeps it outside the public files and outside any package. It changes only when the format of a package does.

Needs PHP 8.5 or later and WordPress 6.1 or later (run on 6.1 and 7.2, both with PHP 8.5; earlier PHP is refused until it has been run), MySQL or MariaDB, WP-CLI, and one website per WordPress. The Studio's own files are fetched and checked by the host, as now.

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
| `whyNotNew($afterFirstTry)` | The first thing it has for this business, or null: records, credentials, connections, templates, a Studio. Not sure is a reason too. With `true`, the first Foundation and settings are no reason while they are exactly as `storeFirst…` left them |
| `studio()`, `connectStudio()` | The release in use; changes to another, or to none. It checks the digest first, and refuses a release that cannot draw what is published |
| `hasFoundation()`, `storeFirstFoundation()` | Saves and publishes the two texts as they are, together, by the rules of [website delivery](qsd-website-delivery.md), only where there is none |
| `hasSettings()`, `storeFirstSettings()` | Stores all of them at once, only where there are none; then [the settings](qsd-website-settings.md) give these back |

Tables of its own it names through the filter `wex_deployment_host_tables`, a list with their prefix. One that nobody names makes a website not new.

`wex-website-settings@1` is the adapter of ADR 0065, and `wex-studio-connections@1` the one of ADR 0064.

**`wex-shell@1`**, on each page:

1. Take `get_theme_support('wex-shell')[0]`. Act only if `contract` is `wex-shell@1` and `file` is the very file that WordPress is about to use (`template_include`, last).
2. For each of its `places` that the host can fill, choose the template by Display Conditions, check it and write it, before anything is sent.
3. Print its HTML on `wex_shell_place_<place>`, and the CSS and script in `wp_head`, last, in the order of website delivery, section 5. Nothing published, or a failed check: leave the place empty and log it.
4. Answer `wex_shell_shows_title` with `true` only where `page-title` is on.
5. Keep the shell's `noindex`. Allowing a page in search engines needs a later contract.

## 3. A new website

1. Install WordPress and the host on it. Keep one of WordPress's own themes there. If the shell's folder is ever lost, visitors get an empty page: run
   the same order again, or recover (section 5).
2. Set `WP_ENVIRONMENT_TYPE`; WordPress says `production` without it.
3. Copy the package to a folder that the web cannot reach, and look:

```bash
wp eval-file wex-deploy.php describe <package> <approved digest>
```

4. It changes nothing. The digest comes from who approved the package, not from the package's folder. `refusals` has to be empty and `isNew` true; `whyNotNew` says why not, and then the website is connected (section 6). Compare `target` with
   the website that is meant.
5. Write the order, with that `target` and the approved digest, outside the package. Write one with `recover` beside it, to have it ready:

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
wp eval-file wex-deploy.php run <package> <order.json>
```

It checks, puts the shell there, connects the Studio, stores the Foundation and the settings, changes the theme, and looks at the home page. It answers with `outcome`, and ends with a number for scripts:

| `outcome` | | Then |
| --- | --- | --- |
| `successful` | 0 | Done. The same order again says "nothing to do", and brings back a lost shell folder |
| `failed` | 1 | `because` says why. The theme and Studio are as before, or nothing was changed at all. Put it right and run the same order again |
| `unverified` | 2 | In use, but **not done**: `homePage.because` says what is in front of it. Look at the website yourself, then one of these |

For one that is unverified, and `describe` shows it as `waiting`:

- Open the way (let the server reach its own address, empty the cache) and run the same order again.
- Right, and it cannot be opened: an order with `confirm`. It looks once more, and still takes it back if it sees that it is wrong.
- Wrong: an order with `rollback`. Nothing else is taken until one of these is done.

## 4. An update

`update`, with the new package. The business's templates, Foundation, settings and conditions are not touched. It is refused if someone chose another theme since, or if the version is not later. Shells from before stay in
their folders: keep the last one, for going back.

## 5. Going back

`rollback`, with the package that is in place. It brings back the theme and the Studio release from before, one step. What the business made since stays stored. The host may refuse the earlier Studio release if it cannot draw
what was published since; then everything stays as it is.

**If the website or the Studio does not open**, nobody needs WordPress's administration. On the server, with the order `recover` for the package in place:

```bash
wp --skip-themes eval-file wex-deploy.php run <package> <order.json>
```

It works when the shell has an error, when its folder is lost, and when the host does not load. It gives back the theme from before, or WordPress's own if that one is gone, then the Studio from before. Without the host it says `unverified`
and what is `left`; the next run, with the host, does that. If a plugin stops WP-CLI itself, add `--skip-plugins`. Without any package: `wp --skip-themes --skip-plugins theme activate <theme>`, and `recover` afterwards.

A theme that someone chose since is never changed: the installer then refuses, and to go on with the shell its theme is chosen again in WordPress.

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

**Automatic:** the command, the installer and the shell against a stand-in, `packages/deployment/test/reference-host`; `deployment-safety.test.mjs` has the three findings of the review.

**On a throwaway WordPress, 1 January 2027,** 7.2 and 6.1, each with WP-CLI 3.0.1, PHP 8.5.8, MariaDB 11.8 and a small host made for it:

1. `describe`, `new`, the same again, `update`, `rollback`. A failure, and the process killed, at each of the host's three steps and after the theme was changed; then the same order. Two at the same moment: one is refused.
2. Nine states of a WordPress: a draft, a post, an edited first post, a second account, a category, a page in front, a table of its own and another theme each make it one that exists; a deleted first post does not.
3. A business with a theme, sidebar, menu, pages, settings, Foundation and a credential: `connect` beside and in place, `rollback`, `recover` and a refused package. Its database was compared row by row before and after: only WEX's note, the Studio in
   use and WordPress's own notes of the theme differ. Widgets and menus are where they were.
4. A home page that is empty, has an error, asks to sign in or sends elsewhere, each only with the shell: taken back. A sign-in, a cache and no connection from before: unverified, then seen, confirmed or rolled back.
5. `recover` with an error in the shell, with its folder gone, and without the host. A package with changed code: nothing of it ran. Files that may not change: refused.

**By hand, before the corrections:** scuba's published Header in Chromium at 1280, 768 and 375, signed in and out.

**Not tried:** PHP before 8.5 (refused), the WordPress versions between 6.1 and 7.2, a real host such as QSD with its own checks and Connections, a real cache in front of a website, MySQL, Safari, Firefox.
