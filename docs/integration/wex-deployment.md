# Putting WEX on a website

Prepared 1 January 2027. Decision: [ADR 0066](../decisions/0066-wex-shell-and-deployment.md). Source: `packages/deployment`. Records: `packages/schemas/src/deployment/deployment.schema.ts`.
Accepted at `768af747`, 1 January 2027. QSD's part, in section 6, is **on hold: Owner approval required**.

**Package 1.0.0**, made from `68e85499d30904f1149b3635b40700dde40e8db9`, is published nowhere: where packages are published is not decided, and no website has it. Anyone with the repository gets the same bytes from that commit:

| | |
| --- | --- |
| Package digest | `sha384-Fy9/JGtb/fuitG9HSDn2W7KIvCmsrlrn+L+Y4dSwVCVTy1E6BzbmtR3M6P0DaYax` |
| Studio release | `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490` |
| Its manifest | `sha384-4hCTcbh8fgdi+qVtQbyTBzXU1mc2f0RyPyZhfFuqmgh7L7V1eg/jz8rABwzap1Oq` |
| Shell 1.0.0 | `sha384-cdmSzGeLWUAEbAD7REf4H+cV80qJmt4loSFmfUKE02hKjSFg1MdtTqJY0HYy0/K4` |

## 1. What a package holds

| | |
| --- | --- |
| `manifest.json` | Version, WEX commit, Studio release and its digest, shell version, what a new website starts with, what it needs, and a digest for each file |
| `shell/` | The theme `wex-shell-<version>` |
| `foundation/` | The first Foundation, which changes nothing of the WEX values, and its website version |
| `host/` | The installer and the interface the host answers |
| `kit/parts/`, `kit/foundation.json` | Only where a kit was chosen: that kit, as the Studio release lists it (`kit.json`, `wex-kit@1`). Kept on the website in the option `wex_kits`, every version of each part that came, for comparing later ([ADR 0052](../decisions/0052-wex-template-kits.md)). It puts no template in use. A record that cannot be read stops the order before anything is changed: put it back from a backup |
| `kit/files/` | Only where the templates of the Studio release show files of the WEX Studio's library: [those files](wex-media.md), section 5. **Such a package is for the business alone.** It is not put in git, a release or any public place |
| `media/`, `loader/` | From 1.1.0: the [media library](wex-media.md), `wex-media-<version>`, and what WordPress loads it with |

**1.1.0 is blocked and goes to no business:** it took over the kit of its Studio release without being asked, with QSDC's name in it. **1.2.0** is blocked too: it did not prove what a Studio offers. **1.3.0** does, and waits for review. Each needs the `wex-deploy.php` of its own commit: the server's copy has to be exchanged before it is run. The one of 1.0.0 fails on it before anything is changed.

**Not in it:** `packages/deployment/server/wex-deploy.php`, the one way in. It checks a package before any of it runs, so it may not come with one. Whoever manages the server takes it from the approved commit of this repository, compares
it with `git show <commit>:packages/deployment/server/wex-deploy.php`, and keeps it outside the public files and outside any package. It changes only when the format of a package does.

Needs PHP 8.2 or later and WordPress 6.1 or later (run: PHP 8.2 and 8.5, each with 6.1 and 7.2), MySQL or MariaDB, WP-CLI, and one website per WordPress. The Studio's own files are fetched and checked by the host, as now.

**Which kit, or none, is said each time** ([ADR 0052](../decisions/0052-wex-template-kits.md)). There is no default, and no package without it:

```bash
pnpm --filter @weerax/deployment package --release wex-studio-v1-<sha> --no-kit
```

```bash
pnpm --filter @weerax/deployment package --release wex-studio-v1-<sha> --kit <id>@sha256-… --for <installation>
```

- The Studio of that release has to offer exactly this, as the business opens that Studio. The command reads it from the Studio's script, and then builds the release again from its commit to compare every file: that takes about a minute, needs the commit, and fetches what `pnpm` has not stored yet. Releases up to 541 are refused, as they cannot prove it. `--no-kit` needs a release without a kit; **none is released yet**.
- A kit needs a word in `packages/deployment/kit-approvals.json`: `kit`, `version`, `installation`, `because`, `by`, `on`. With an `installation`, as `describe` gives it on the website, it is for that website alone, and `--for` names it.
  Without `--for` the word has to have `"installation": null`, which says that nothing in the kit is of a single business. The list is empty.
- `describe` shows the choice as `kit`. The installer refuses a package that does not say it, that has another kit than it says, or whose kit is for another website.
- **The host gives its own services,** `servicesSnapshot`, also when it has none (`services: []`). Without it, or with one in another shape, the Studio shows none and says why in the browser's console. This is so from the first release after 541; until then it shows samples, which are QSDC's courses. The host also keeps to the Studio release of its package: another may offer another kit.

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

For the media library it answers two more filters, `wex_media_access` and `wex_media_references`, and stores its records through `wex_media` ([contract](wex-media.md), section 1). Without them the library is there and closed to everyone. Its private files go beside the website's folder; where that cannot be, it stays closed and `media.closed` says so, and the installation counts. Only a package with a kit's files is then refused, before anything is changed, and so it is on a staging or live website without https.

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
  "replaces": null,
  "window": null
}
```

```bash
wp eval-file wex-deploy.php run <package> <order.json>
```

It checks, puts the shell there, connects the Studio, stores the Foundation and the settings, changes the theme, and looks at the home page. It answers with `outcome`, and ends with a number for scripts:

| `outcome` | | Then |
| --- | --- | --- |
| `successful` | 0 | Done. The same order again says "nothing to do", and brings back a lost shell folder. With a window that is over, it is refused and nothing changes |
| `failed` | 1 | `because` says why. The theme and Studio are as before, or nothing was changed at all. Put it right and run the same order again |
| `unverified` | 2 | In use, but **not done**: `homePage.because` says what is in front of it. Look at the website yourself, then one of these |

For one that is unverified, and `describe` shows it as `waiting`:

- Right: an order with `confirm`. It looks once more, and still takes it back if it sees that it is wrong.
- Wrong: an order with `rollback`. Nothing else is taken until one of these two is done.
- Not sure: open the way (let the server reach its own address, empty the cache) and run the same order again. It looks again, and takes it back if it is wrong; `homePage.is` is `right` when it was seen. It still has to be confirmed.

It is never left unverified where the website was seen to be broken before: there would be nothing to go back to.

### On a live website

Live is every website that does not say `local`, `development` or `staging`. What cannot be verified there is taken back at once, unless the order has a window:

```json
"window": { "supervisor": "Name of who watches", "until": "2027-02-01T10:30:00Z" }
```

Required by the Owner for every live website, 1 January 2027: no unattended, unverified deployment; a theme in use is replaced only with the Owner's word for it; going back and `recover` are tested on the server; and the timer of
step 3 is independently tested before the first live run. The installer does not check that the timer is there.

1. The Owner allows the deployment and the window. `until` is in UTC, at most two hours after the order is run. Only `new`, `connect` and `update` take one.
2. Have the orders `confirm`, `rollback` and `recover` ready, each with `"window": null`, and a second connection to the server.
3. Put the same command with the same order on the server's own timer (`at` or `cron`), once, a few minutes after `until`. It is for a server that stops in between: it takes back what was left, and after a
   deployment that was ended it is refused and changes nothing.
4. Run it. If it is unverified it says so and **stays running**. Look at the website, then confirm or roll back from the second connection; the first command then ends by itself.
5. At `until`, or when that command is stopped or loses its connection, it takes the deployment back and ends with `failed`. `describe` shows `until` and `isOverdue`.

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
2. `connect` with `"replaces": null`. The website looks as before; the Studio is connected. Its home page has to work already: with an error, `connect` is taken back.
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

**Automatic:** the command, the installer and the shell against a stand-in, `packages/deployment/test/reference-host`; `deployment-safety.test.mjs` has the findings of the first review,
`deployment-unverified.test.mjs` those of the second.

**On a throwaway WordPress, 1 January 2027,** 7.2 and 6.1, each with PHP 8.5.8, 8.2.37 and 8.2.0, WP-CLI 3.0.1, MariaDB 11.8 and a small host made for it:

1. `describe`, `new`, the same again, `update`, `rollback`. A failure, and the process killed, at each of the host's three steps and after the theme was changed; then the same order. Two at the same moment: one is refused.
2. Nine states of a WordPress: a draft, a post, an edited first post, a second account, a category, a page in front, a table of its own and another theme each make it one that exists; a deleted first post does not.
3. A business with a theme, sidebar, menu, pages, settings, Foundation and a credential: `connect` beside and in place, `rollback`, `recover` and a refused package. Its database was compared row by row before and after: only WEX's note, the Studio in
   use and WordPress's own notes of the theme differ. Widgets and menus are where they were.
4. A home page that is empty, has an error, asks to sign in or sends elsewhere, each only with the shell: taken back. A sign-in, a cache and no connection from before: unverified, then confirmed or rolled back.
5. `recover` with an error in the shell, with its folder gone, and without the host. A package with changed code: nothing of it ran. Files that may not change: refused.
6. Beside the theme: an error, an empty answer and an error that PHP prints in the page, with and without them before: taken back, and the database as it was. A sign-in from before: unverified.
7. An update to an empty page: unverified where the page before could not be seen, and taken back where that was broken.
8. As staging, and as a live website: without a window taken back at once; with one confirmed, rolled back, left until the time was over, and stopped three ways, as a closed connection does. Killed, and the same order after the time: taken back,
   and refused when run once more.

**By hand, before the corrections:** scuba's published Header in Chromium at 1280, 768 and 375, signed in and out.

**Not tried:** PHP 8.3 and 8.4, PHP without `pcntl`, a server that restarts while one is watched (only the command was killed), the WordPress versions between 6.1 and 7.2, a real host such as QSD with its own checks and Connections, a real cache in front of a website, MySQL, Safari, Firefox.
