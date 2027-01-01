# 0065: Website settings in the Studio

## Status

Accepted — Owner-approved, 1 January 2027 ("WEX Studio — Website Settings and Host Adapter Contract"). Built and tested with a stand-in host, and accepted after
independent review. Published in `wex-studio-v1-768af7473d5c42bc0c5eaf82c39c0622afc1a490`, which staging has not been given yet; no website uses it. Contract for the host: [QSD website settings](../integration/qsd-website-settings.md).

## Decision

- The Studio is where a business runs its website, without opening the platform beneath it. **Account, Settings, Website** switches what that platform shows of itself.

| Setting | On | Off | Meant to be |
| --- | --- | --- | --- |
| `admin-bar` | The platform's bar is on the website for people signed in | It is not, for anyone | Off |
| `page-title` | The platform prints its own title on pages that WEX presents | It does not | Off |
| `exit-link` | The account menu has the way out to the platform | It has not | On, for now |

- **They belong to the website**, not to a person: one value for everyone.
- **WEX has the settings there are, their words and the screen. The host has the values, who may change them, and what they do**, through the optional
  `websiteSettingsAdapter`. WEX never reads or writes the platform's storage. The host names its platform; WEX's settings code names none.
- **Connecting changes nothing** on a website that exists. Its host, with nothing stored, answers what is true there that day. "Meant to be" is then what an administrator is expected to
  choose in the Studio; no code applies it, and no update of WEX does.
- **A new website starts as it is meant to be** (Owner, 1 January 2027): when WEX is put on an empty website its host stores the third column, once, before anyone sees the website
  ([ADR 0066](0066-wex-shell-and-deployment.md)). In code it is `WEX_NEW_WEBSITE_SETTINGS`. From then on they are switched in the Studio as anywhere.
- A switch shows what the website has stored, is saved when pressed, and moves only once the website says so. Each change carries the `revision` it was made on; on an older one the host refuses.
  A refusal is shown in the host's words with what is true now. While that is not known, nothing can be changed.
- **A setting the website says it cannot do, or leaves out, has no switch** and reads "Not available on this website", with the host's reason. One that WEX does not know is not shown,
  so a website may be ahead of its Studio or behind it.
- Only who may change them can open Settings. Everyone's account menu follows `exit-link`.

## Limits

- `page-title` is about the title the platform prints by itself on a page WEX presents. Pages WEX does not present, titles within content, the browser tab, metadata and search engines are not
  touched. Once WEX has page templates, those say what a page shows.
- **Taking the way out away locks nothing.** The platform's own address and its sign-in stay as they are for administrators. The link stays wherever the Studio cannot tell: no adapter, no answer, or a
  setting that is not available.

## Design

What is there already: the Modal with its `choices` option (ADR 0064), the Editor's On / Off switch, the registered type, colours and spacing. "Account settings" in the account menu, until now
without use, is now Settings. No component or token is new. `admin-station-host-state.js` holds what Connections and these settings do alike: the last answer, refusals and answers out of turn.
