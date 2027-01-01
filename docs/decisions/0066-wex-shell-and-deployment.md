# 0066: The WEX Shell, and putting WEX on a website

## Status

Accepted — Owner-approved, 1 January 2027 ("WEX — Reusable Website Shell and Deployment Foundation"). Built, and tested with a stand-in and on a throwaway WordPress 7.2; not
released, and no website has it. Corrected on 1 January 2027 after the first independent review (below). Awaiting review again. Contract and runbook: [putting WEX on a website](../integration/wex-deployment.md).

## Context

- WEX Studio is the one place a business works in. WordPress, the host's adapters and the database are beneath it.
- Until now only QSD could show what is published in WEX, in its own theme `qsd-shell`, which names QSD in its hooks. The next business would have to copy it.
- ADR 0052 has the WEX plugin, the kit library and the installation identity at step 9. This brings forward only the theme and the way to put WEX on a website. The order of 0052 is unchanged.

## Decision

**The WEX Shell is a theme with one page file and no look.** It writes the document and has three places: `header`, `main` and `footer`. What goes into a place, and its CSS, is brought by the host
from what is published, under [ADR 0051](0051-wex-website-delivery.md) and [0053](0053-display-conditions.md). So there is still one renderer and one set of Display Conditions.

- It has no CSS rule, brand, text, menu location, option or query. It names no business.
- A place with nothing published is empty. It never prints a page's own content: only the host knows whether that is public, and WEX's page templates, which will show it, come later in the order.
- It prints the website's name as a heading only where the host says so (`page-title`, [ADR 0065](0065-website-settings.md)).
- **Every page is `noindex`,** until page templates come with a contract for which pages are public.

**A package is one version of everything a website gets**, made from one WEX commit: the shell, the first Foundation, the first settings, the installer, and the Studio release by address and digest. It lists
the contracts the host must do already. Each file has its digest in the manifest, and the manifest's digest is what an order names. The same commit and release give the same bytes.

**A package does not vouch for itself.** `wex-deploy.php` is a file of its own, put on the server once from an approved commit, and not in any package. It is given the approved digest from outside the package, compares the
manifest with it before reading a word of it, then every file with the manifest, no more and no less, and only then runs the package's installer: from the bytes it checked, not from the folder again.

**An order allows it, for one website.** It names the website (address, environment, and a fingerprint of its folder and database), the package and the action. Anything else is refused before a change.

| Action | For | The shell | Foundation and settings | Theme in use |
| --- | --- | --- | --- | --- |
| `new` | One that shows every sign of being as WordPress made it | Put there | Stored, where there are none | The shell |
| `connect` | One that exists | Put there | Not touched | Kept, or replaced if the order names it |
| `update` | One that has WEX | The new version beside the old | Not touched | The new shell, if the shell was in use |
| `rollback` | Back by one | Both stay there | Not touched | The one from before |
| `confirm` | One that is unverified, after a person looked | As it is | Not touched | As it is |
| `recover` | One that does not work | Stays there | Not touched | The one from before, or WordPress's own |

- **Each action is allowed by itself, every time.** Only the very order that was done is a repeat, and changes nothing; the same package under another action has to pass that action's own rules. So the shell takes the place of a theme
  on an existing website only through a `connect` that names that theme.
- **A website is new only when everything says so:** its theme and the theme's options, its accounts, posts, comments, categories, plugins and tables, what WordPress itself notes, and what the host has. Anything else, and anything that
  cannot be read, makes it one that exists. No single sign, such as a name or a number, is enough.

- **Each shell version has its own folder**, never written over. Changing version is changing the theme in use, in one step, forwards or back.
- **What visitors see changes last**, and then the home page is looked at. What was under way is noted first, so the next run also cleans up after one that was cut off.

| It ends | When | The website then |
| --- | --- | --- |
| `successful` | The page was made for this request by this version of the shell, whole, and not empty where there was something | Has it, noted as done |
| `failed` | It was seen to be anything else: an error, nothing, another page, another version, cut short, or closed when it was open before | Has the theme and Studio from before |
| `unverified` | It could not be seen: a sign-in, a cache or no connection, as before the change | Has it in use, noted as waiting and **not** as done, until it is seen, confirmed by a person, or rolled back |

- **The shell writes the installer's one-time code into the page** when the address has one, and nothing else from the address. That tells a page made now from one out of a cache.
- **Nothing is deleted**, and no template, record, user, permission or `/wp-admin/` address is touched. An administrator can always sign in to WordPress and choose another theme, but
  nobody has to: `recover` does it on the server, also when the shell or the host does not load.

## Who does what

| WEX | Host |
| --- | --- |
| The shell, its places and contract; the package; the order; the installer; what a new website starts with | Records, credentials, permissions, lifecycle, which pages are public, and enforcing the settings |
| Asks through the PHP interface `Host`, eight small functions | Answers them from the storage it has already; WEX adds only a note of what was deployed |

WEX brings no generic storage plugin with this. A new business therefore still needs a host that does the contracts; that is step 9 of ADR 0052.

## Other ways

| | Why not |
| --- | --- |
| Make `qsd-shell` generic where it is | WEX would depend on QSD's repository |
| One theme folder, written over at each update | Visitors could meet half of each, and going back needs a copy |
| Put the Studio's files in the package | A release is checked by digest already, and has one place |
| Let the package check itself | Then the code that is not yet trusted says whether it can be |
| Put an unverified website back at once | A website behind a sign-in could never get WEX |
| Call an unverified website done | Nobody would have seen it |
| Run it from a button or an address on the web | It would be a way in. Whoever can sign in to the server can run it |

## Limits

- **Supported: what was run.** WordPress 6.1 or later and PHP 8.5 or later: 6.1 and 7.2 were run, both on PHP 8.5. PHP 8.0 to 8.4 were not, so the package refuses them until they have been.
- A WordPress installed in another language than English is never taken for new, as its first posts have other addresses: it is connected.
- One step back. Several websites in one WordPress are refused.
- Connections are part of what the host must do; approving one stays an administrator's act in the Studio ([ADR 0064](0064-studio-connections.md)). Tools and plugins join the package when they exist, in a later version of its format.
- **The first real package needs a Studio release with the website settings (ADR 0065).** Until then only one marked as a trial can be made, and it is refused on staging and production.
- Where packages are published is not decided. They are small; the Studio releases already take most of the room on GitHub Pages.

## Seen on WordPress 7.2

- WordPress prints styles of its own on every page. They take the browser's 8px edge away from around the page, so the Header reaches the sides; WEX's own website CSS does not do that. An earlier
  WordPress or another platform may show a white edge. If that matters, the rule belongs in the website CSS of a release, on the Owner's word, and not in the shell.
- The shell keeps pages out of search engines. WordPress's feed, its `wp-json` addresses and its sitemap still answer with what is published in WordPress; whether they may is the host's, as for every page.
