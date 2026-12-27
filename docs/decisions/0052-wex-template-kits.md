# 0052: WEX Template Kits

## Status

Proposed — 27 December 2026. One part is Owner-directed and built: templates are made in the WEX Studio first and kept in WEX, as the
first kit for scuba, and QSD receives them with a Studio release (rules 3 to 6, and How it is sent). The rest is not built and waits for the Owner. It would extend
[ADR 0047](0047-wex-template-configuration.md), [ADR 0049](0049-wex-reusable-compositions.md) and
[ADR 0051](0051-wex-website-delivery.md); all three stay as they are until the Owner accepts it.

## In short

A whole website is built once in WEX, with placeholders, and kept there as a **kit**. A business's site takes a copy of the kit,
fills the placeholders with its own words, pictures and data, and publishes. The next business starts from the same kit.

## Three sources of templates

The Owner's picture, 27 December 2026: WEX runs in the background as the library that every business's website draws on.

| | Made by | Kept in | For QSD, the first business |
| --- | --- | --- | --- |
| Default kit | WEX, for that business | WEX; the business has its copy | The scuba kit, there from the start |
| WEX library | WEX, more over time | WEX, until a business adds one | A new Header kit it may use if it likes |
| Its own templates | The business, in the same Studio | The business's own storage | Whatever QSD makes; WEX never sees or takes it |

## Context

- The Owner's aim: build many websites quickly from one system, first for scuba diving, then for example for a dancing teacher.
- WEX makes templates but keeps none. The host stores them, for one business (ADR 0047). A copy can be made only within that business.
- WEX has no server and no database. It publishes files on GitHub Pages, and anyone who has their address can read them.
- A Text or an Image holds only what was typed or chosen in the template. Nothing in a template can come from a page or a service yet,
  and there is no element that repeats and none for video.

## Two kinds of placeholder

This is the most important choice in the plan, as it decides where a business's work is stored.

| | Fill in once | Data field |
| --- | --- | --- |
| For | What is on the site once: the Header, the Footer, the home page's heading | What each page or service has: its title, main photo, price |
| In the kit | An example, marked as one | A plain name, such as `title` or `main-photo`, with an example |
| Filled by | Clicking it in the Editor and typing, or choosing from the business's media | The page or service that is shown |
| Stored in | The business's own template | The host's own storage: a page's in its page, a custom post's in its post |
| One template serves | One place | Every page or service of that kind |

## Decision proposed

1. **A kit is a set of existing records.** `wex-template-kit@1` holds a name, a version, its templates, optionally a Foundation, and a list of
   the fields it uses. Header, Footer, page and component stay the templates of ADR 0047, made in the same Editor. There is no kit builder.
2. **WEX keeps the masters as files.** A kit is a file in this repository, with its history. It is published like a Studio release: a version
   never changes, and its digest is checked by who takes it.
3. **Built in the WEX Studio.** WEX is where the scuba website is made; the business's Studio is where it arrives (Owner-directed, 27 December
   2026). The Studio, run on the Owner's computer, saves into the kit's files, `kits/scuba`, instead of a business's storage. No server is
   needed. A kit is sent only at the Owner's word.
4. **A business gets a copy.** It is the business's own once saved there, and a later change to the master never changes it by itself. A sent template
   keeps its identity, unlike a copy within one site (ADR 0049), so that WEX's and the business's are known to be the same one.
5. **It arrives as drafts.** The business's Studio shows what was sent among its templates. Nothing is written to its storage until it saves or
   publishes one there, so visitors see no change.
6. **It never writes over work.** What the business changed and saved under that identity is shown and WEX's is not; its card then offers **Use WEX
   version**, which opens WEX's as a change not saved yet, so Discard goes back. What it stored exactly as WEX sent it is no work of its own: a
   newer version from WEX is shown in its place, as a draft, and the website keeps the old one until it is published there. A new name counts as a
   change. When it cannot be told, it is the business's own. Deleting it there brings WEX's back, as it does a website part's sketch. When the business's storage cannot be read, WEX's is not shown in the editor in its place.
7. **Names, not storage.** A data field names what it wants and its type: words, picture, link, number, date or list. The host connects each name
   to its own storage. WEX never knows a table, a post type or an address, so the same kit works for scuba and for dance.
8. **The host reads and checks.** On the website the host finds the value, checks who may see it, escapes it and writes it, as safeguard 4 of ADR
   0051 has it. WEX decides how it looks. In the Editor the host gives values to show; with none, the example is shown.
9. **An example is never public.** What was not filled in is left out of the published website. Publish says how many are left and where.
10. **Nothing private in a kit.** Publishing one is refused if it has a business's own web, email or telephone address, a picture from a business's
    media, or a colour its Foundation does not have. Example pictures are a neutral shape drawn by WEX, so there are no photo rights to clear.
11. **New kits are offered, never put in.** A kit WEX publishes later, a whole website or only a few Headers, appears in the library in every
    business's Studio by itself, without a new Studio release. The business sees it, looks at it and adds it, or leaves it. What it uses stays as it is.
12. **A default kit.** The host names the kit its business starts with. A new site is offered it first; it is added by rule 5 and 6, as drafts.
13. **Services stay as they are.** A service's content is still edited in its locked Drawer. A template only shows it.

## How it is sent

Built 27 December 2026. In the WEX Studio, **Save** keeps work in WEX and **Publish** marks it ready to send. A Studio release puts what is published
in `kits/scuba` inside the Studio itself, so it has the release's digest and needs nothing new from the host. The build stops if a
template is not valid, not registered, or uses a colour added in the WEX Studio's Foundation, as the Foundation is not sent yet. A picture
has to be a placeholder: WEX stores no files.

Every business on the Studio's release would be sent this one kit. That is right while there is one business; the library and the default kit (rules
11 and 12) come before the second.

To tell an untouched copy from a changed one, `kits/scuba/versions` keeps the digest of every version ever published in the WEX Studio, and the
Studio is built with them. A published template that is not in its list stops the build. The lists are never shortened.

## Options

| | Where kits are kept | Verdict |
| --- | --- | --- |
| A | Files in WEX, published with a version | **Proposed**: no server, history and going back are there already |
| B | A WEX server with accounts and a database | Later, if kits must be private or sold: something new to run, secure and pay for |
| C | One business's site is the master, exported to others | No: mixes a business's private content with the product, and ties all to one site |

| | How a business uses a kit | Verdict |
| --- | --- | --- |
| A | Its own copy | **Proposed** |
| B | Linked to the master | No: one change in WEX could alter many live websites |

## What changes

| WEX | Host |
| --- | --- |
| The kit contract, its checks and test cases | The first kit needs nothing new: it comes with the release, and through `save` and `publish` |
| The workspace, and the library in the Studio: a list of kits read when it is opened | The name of its default kit, and a place for the note of which kit a template came from |
| Marks for examples: a new template version, `@3` | Reads `@3` before any Studio writes it |
| Data fields, and an element that repeats for a list | Connects names to its pages and posts, and gives their values |
| A new website version that can hold a field | Checks, fills in, escapes and caches it |
| A Video element, from an approved design | Media storage, as now for pictures |

The order for a new version is always the same: the host learns to read it, then the Studio writes it.

## Order

Each step is useful by itself and is a release of its own, at the Owner's word.

| Step | What | Finished when |
| --- | --- | --- |
| 0 | The WEX Studio keeps what is built (done) | A named Header is saved in `kits/scuba` and is there after a reload |
| 1 | Main header for scuba, and sending it (sending is built) | Built in the WEX Studio, it arrives on staging as a draft; published there, it closes the Header proof of ADR 0051 |
| 1b | Kits: contract, publishing, the library | A small kit, a Header, a Footer and one page, is built in WEX and arrives on staging as drafts; a second one published later shows in the library by itself |
| 2 | Examples to fill in | They are found, filled from the business's own media, and never public |
| 3 | Data fields for pages | One page template shows two different pages |
| 4 | Lists and custom posts | One template shows every service, and a grid shows them all |
| 5 | Video, then the full scuba kit | The scuba website is built from the kit |
| 6 | The second business | A dance kit made from a copy of the scuba one, without new code |

Step 3 needs the host's page work, queued as Managed WordPress Pages. In step 1 the pages are templates only: the kit creates no
page on the website. Step 6 is the real test of the idea: if it needs new code, the names or the kit were too much about scuba.

## Risks

- **Too much at once.** Fields, lists and pages touch both systems. Hence the small steps; steps 1 and 2 have value without them.
- **Names that do not fit the next business.** Names say what a thing is (`title`, `main-photo`), never what it is about (`dive-site`).
- **Fields and private data.** A hidden page's values must not show through a list, a search or an old cached page. That is the host's check,
  and it needs test cases before step 3 is released.
- **Space.** Retained Studio releases are 742 MB of about 1 GB on GitHub Pages. Kits are text and small, but what to do about the
  limit must be decided before many more releases.

## For the Owner to decide

1. **Copies.** Each business gets its own copy, and a changed master never changes a live website. Proposed: yes.
2. **What was not filled in.** Left out of the website, with Publish saying so; or Publish refused until all is filled. Proposed: left out.
3. **Who can read kits.** The repository and GitHub Pages are both public: anyone with the address could take the design, though no business content is
   in it. Proposed: accept that for the first kits, and choose a server when kits are to be sold or kept private.

## Not decided

- How a business that changed its copy sees what is different in WEX's newer one, side by side. Today it takes the whole of WEX's or keeps its own.
- Selling, licences, and accounts for others who make kits.
- Names and types of the first fields; they are agreed with the host before step 3.
- How all of it looks. Each screen comes from the Owner's design or from existing WEX components.
- Where a template is shown: on every page or on chosen ones. The Owner wants it as a setting of a Header; WEX would keep the choice
  and the host apply it. It needs the Owner's design and a contract with the host (ADR 0049 leaves it open).
- Menus made from the site's pages, forms, and production.
