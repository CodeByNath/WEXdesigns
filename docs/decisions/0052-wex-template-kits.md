# 0052: WEX Template Kits

## Status

Owner-approved product direction and safeguards — 28 December 2026. The approved order below supersedes the 27 December sequence; ADRs 0047, 0049 and 0051 remain authoritative for their technical contracts. The master-template delivery and version protection are built; later kit, data, installation and commercial details remain unimplemented and require their bounded contracts. Approval of the direction does not approve undecided implementation details.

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
    Since [ADR 0067](0067-media-library.md) also a file of the WEX Studio's own library that a person allowed to be given away; it goes in the business's private package.
11. **New kits are offered, never put in.** A kit WEX publishes later, a whole website or only a few Headers, appears in the library in every
    business's Studio by itself, without a new Studio release. The business sees it, looks at it and adds it, or leaves it. What it uses stays as it is.
12. **A default kit.** The host names the kit its business starts with. A new site is offered it first; it is added by rule 5 and 6, as drafts.
13. **Services stay as they are.** A service's content is still edited in its locked Drawer. A template only shows it.

## How it is sent

Initial delivery, built 27 December 2026 (historical; ADR 0054 subsequently added kit colours). In the WEX Studio, **Save** keeps work in WEX and **Publish** marks it ready to send. A Studio release puts what is published
in `kits/scuba` inside the Studio itself, so it has the release's digest and needs nothing new from the host. The build stops if a
template is not valid, not registered, or uses an added colour that is not published. The Foundation is sent too ([ADR 0054](0054-kit-colours.md)). A picture
has to be a placeholder: WEX stores no files, but for drawings of its own in a kit ([ADR 0059](0059-picture-menu.md)). A business's files are in its own [media library](0067-media-library.md), and the files that a kit's templates show go to it in its private deployment package, never in a release.

Every business on the Studio's release is sent this one kit. That is right for staging, which is one business. What any other website gets is chosen for it:

### Chosen for each business (corrections approved by the Owner, 2 and 3 January 2027; awaiting review)

A Studio has its kit built in and offers it to whoever opens it. Until this correction a deployment package took over whatever kit its Studio release had, so a second business would have been given QSDC's name and Header.

- **A package is made with a kit that was named, or with the words that there is none.** Nothing is taken over, and there is no default. The kit is named by its id and version, as `kit.json` has it.
- **The Studio release has to offer exactly that.** To leave a kit out of the package does not take it out of the Studio, so without a kit only a release without one will do. One that lists nothing in `kit.json` (every release before 2 January 2027) is refused, as its Studio has a kit all the same.
- **What a release offers is proven, in two ways, and not taken from what it says of itself.** Neither a name nor a digest that is found in a script proves what goes with it.
  1. *From the script.* A build gives the Studio its kit as one text: the templates, the Foundation, where to show them, the versions of each, and the id and version of `kit.json`. The Studio reads its kit from that text, so what is there is what it offers. The proof takes it out of the script, makes every digest again from the contents, and compares the whole with `kit.json`. There is exactly one, in the script that the host starts, with no template beside it.
  2. *From the commit.* The release is built again from the commit it is named after, with that kit, and has to be the same byte for byte. So nothing can be in it that the source does not have.
  A release that has no such text (all up to 541) is refused, with a kit or without.
- **Without services from the host the Studio shows none.** WEX's samples are QSDC's courses. What a host leaves out, cannot give or gives in another shape becomes an empty list where the host's values come in, and a section that a product leaves out is empty. Only the pages for designing ask for the samples.
- **A kit needs a person's word,** in `packages/deployment/kit-approvals.json`, for that version and either for one website or for every business. The second says that the kit has nothing of a single business in it. A new version needs a new word. The list is empty: **no kit may go to any business yet.**
- **The package says what was chosen** (`selection`), and the installer compares it before anything is changed: nothing said, another kit, files that nobody named, or a kit that is for another website. Going back is never refused for it.
- A Studio without a kit is built with `WEX_STUDIO_KIT=none`, and released with `--kit none`, from a commit of its own, as a release is named by its commit. None is released yet. Without that the scuba kit is built in, as before.

The scuba kit is not changed: its Header has QSDC's own name, and that is the Owner's design. For another dive business it needs a version with placeholders, which is the Owner's to decide. The library and the default kit (rules 11 and 12) are still to come.

To tell an untouched copy from a changed one, `kits/scuba/versions` keeps the digest of every version ever published in the WEX Studio, and the
Studio is built with them. A published template that is not in its list stops the build. The lists are never shortened.

### The master and its copies (Owner-approved, 2 January 2027)

WEX has the masters and their versions. A business gets its own copy of the kit chosen for it, and works on without WEX. A later version never changes that copy by itself, and what a business changes never goes back to WEX.

**Built now: everything is kept that a later update needs, and nothing is updated by it.**

| What | Its identity, which never changes |
| --- | --- |
| A kit | Its id: `scuba`, its folder |
| A part | Its template id. Each element in it has its own id too |
| A file | Its id in the WEX Studio's library, with its SHA-256 |
| A version of a part, the Foundation or the kit | The digest of its contents, as in `kits/scuba/versions`. There is no second count |

- A Studio release lists its kit in `kit.json` (`wex-kit@1`): each part whole, with its digest and the files it needs, and the Foundation. It is made from what the Studio shows, and is no more public than that.
- The deployment package takes over the one that was chosen, and the installer keeps it in the website's option `wex_kits` (`wex-kits-installed@1`): every version of each part that ever came, as it was. Nothing in it is changed or removed, by an update or a rollback. The first of a part is the first that came, which does not show that the business used it.
- The business's library says which of its files is which of WEX's ([ADR 0067](0067-media-library.md)). So its copy can be read with WEX's addresses again, and compared.
- **How to compare:** a copy that is the same as one of the kept versions, with WEX's addresses, began with that one and is unchanged. One that is not has changes of the business, and **which version it began with is not known**: that a version came does not show that it was used. No version may be taken for its base, not the first and not the newest. With a wrong base a later update can mistake the business's work for WEX's, or the other way round. Unknown stays unknown: such a part is not compared three ways, no conflict in it is settled by itself, and it is left as it is.

**The copy is there from the first day, and is in use when the business says so.** The installer does not write templates into the host's storage: rules 5 and 6 stay, and explicit Publish stays the only way to visitors. Today the Studio offers the version of its release as a draft; once saved it is the business's alone.

**Not built, for later:** the library service of WEX, the notification, and the Owner's three ways to update: replace what is the kit's, take only WEX's changes, or choose parts. Each with a preview, conflicts shown, the Owner's yes and a way back, and none touches data, credentials, connections, the business's files or its bindings. **Before any of them the version each part was really taken from, and its identity, must be recorded when it is taken;** that needs a place at the host and can be added without changing any of this. Parts taken before then stay unknown. What WEX suggests for Display Conditions is not kept: those are the business's.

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
| A Video element, from an approved design | The [media library](0067-media-library.md) |

The order for a new version is always the same: the host learns to read it, then the Studio writes it.

## Owner-approved delivery order (28 December 2026)

This is the locked product sequence, not a claim that the later capabilities are built. Only the Owner may change it through explicit accepted authority.

| Step | What | Prerequisite / completion |
| --- | --- | --- |
| 1 | Header | WEX sends it; QSD adds Display Conditions, then menu delivery; real Header is on the scuba website after separate site cutover approval. |
| 2 | Footer | Build independently of QSD Header work; deliver as draft; show after host readiness and approved cutover. |
| 3 | Sections | Own place in Templates; Video only if an approved design requires it; each section can be inserted into a page. |
| 4 | 404 page | Full-page template kind and Display Conditions; wrong address shows it with correct HTTP status. |
| 5 | Search and archives | Typed data fields and a repeatable element; one template displays a host-supplied list. |
| 6 | Single page template | Reuse step 5 fields; one template serves two different records. |
| 7 | WordPress pages | Managed Pages, existing lifecycle semantics; a page can be made, filled, shown and hidden via Studio. |
| 8 | Scuba kit | Kit ID and immutable version; assemble already proven parts; an empty site becomes the complete website after business approval. |
| 9 | Second kit and kit library | Standalone WEX WordPress plugin, kit selection/library and installation identity; second business runs without new business-specific platform code. |

Steps 1–4 need no dynamic record binding; agree step 5's contract with QSD while 2–4 are built. Templates are sent one by one first; the whole kit is assembled last. Footer work must not wait for QSD Header delivery. QSD Services and their existing form, storage and lifecycle remain unchanged.

**Noted for step 7 (Owner, 28 December 2026): editing on the live page.** The order above is unchanged and nothing of this is built. While a WEX admin, not a
WordPress one, is signed in, the template editor's top bar stays on every page of the live website: the page can be seen on Desktop, Tablet and Mobile, and a
button in Publish's place opens the Editor's panel there, so a page is edited without going to the Studio and back. To settle when step 7 is planned:

- how the host proves who is a WEX admin, and that a visitor gets no bar and none of its code;
- saying that a Header, a Footer or another shared template changes every page that shows it;
- how a live page is shown at another device's width;
- explicit Publish stays the only way to the public website.

**Noted for after step 7 (Owner, 28 December 2026): connect your own AI.** Admins and developers work by chat from their own AI, through actions WEX offers; drafts
only. The plan is [ADR 0056](0056-connect-your-own-ai.md). The order above is unchanged and nothing of this is built.

## Permanent product and integration safeguards (Owner approved, 28 December 2026)

- WEX is one independent horizontal product: page builder, templates, components, Foundation, forms, custom post type/field definitions, generic storage and website runtime. Start with QSD, then any WordPress business, with other hosts possible later. WEX never depends on QSD; QSD owns scuba-domain identity, persistence, relationships, lifecycle, permissions and business rules. Generic WEX runtime code currently in QSD must remain separable through explicit host adapters; no premature extraction or second domain system.
- Masters and immutable versions live in WEX. Release offers drafts only. Each site owns its saved/published copy, data, media, assignments and modifications; explicit business Publish is the public boundary. Unknown provenance fails closed. Never overwrite modified local work or expose draft replacements. Retain stable template IDs across delivery, new IDs for independent duplicates, immutable fingerprints, kit ID/version at step 8 and installation/site ID at step 9. Names, positions and slugs are not identity.
- Design inheritance: WEX root tokens → kit defaults → business Foundation → template/element overrides. Overrides never mutate upstream. Protect published rendering from incompatible CSS/renderer revisions; validate compatibility and rollback before promoting a release. A release does not silently replace a business's published choices.
- Before commercial use, enforce editor-observed revisions on writes (including Foundation and assignments), rejecting stale/conflicting saves rather than relying only on database transactions. Preserve independent saved/published records, authenticated site scope, atomic artifact binding, recovery and cache invalidation.
- One versioned, typed binding contract for single records and collections: WEX defines stable semantic field IDs, type, presentation and fallback; host connects to authoritative data and validates permission, visibility, escaping and limits. Repeaters take bounded host-supplied collections. No QSD database access from WEX; no private/disabled/draft data or example placeholders in public output. Compatibility readers precede writers. Agree contract/fixtures during 2–4; implement at 5, not before.
- Managed Pages at step 7 reuse the established QSD lifecycle, native WordPress storage and platform identity. A stored native published post is not a public authorization: only Active, settled records are public, across direct routes, REST, search, archive, menus, sitemaps, feeds and caches. Enable/Restore returns to Pending; deletion preserves tombstone rules. Template/fallback cannot bypass eligibility.
- Before selling: independent WEX plugin, generic CPT/form capabilities, installation/update/licensing/payment design, code and kit privacy/distribution decision, capacity and compatibility testing. No commercial server, customer telemetry, licence/payment scheme or new deployment authority is implied today. Initial public repository visibility is known, not a permanent commercial privacy decision.
- Staging proof and independent evidence precede any site cutover. No production deployment, existing website replacement, unapproved visual value or locked Service change is authorised by this decision. Scope changes, contract changes outside accepted authority and any departure from this order require explicit Owner approval.

## Risks

- **Too much at once.** Fields, lists and pages touch both systems. Hence the small steps; steps 1 and 2 have value without them.
- **Names that do not fit the next business.** Names say what a thing is (`title`, `main-photo`), never what it is about (`dive-site`).
- **Fields and private data.** A hidden page's values must not show through a list, a search or an old cached page. That is the host's check,
  and it needs test cases before step 5 is released.
- **Space.** Retained Studio releases are 742 MB of about 1 GB on GitHub Pages. Kits are text and small, but what to do about the
  limit must be decided before many more releases.

## Earlier proposal choices (resolved only where covered by the approved safeguards)

1. **Copies.** Each business gets its own copy, and a changed master never changes a live website. Accepted: yes.
2. **What was not filled in.** Left out of the website, with Publish saying so; or Publish refused until all is filled. Proposed: left out.
3. **Who can read kits.** The repository and GitHub Pages are both public: anyone with the address could take the design, though no business content is
   in it. Proposed: accept that for the first kits, and choose a server when kits are to be sold or kept private.

## Not decided — implementation details, not changes to the locked direction

- How a business that changed its copy sees what is different in WEX's newer one, side by side. Today it takes the whole of WEX's or keeps its own.
- Selling, licences, and accounts for others who make kits.
- Names and types of the first fields; they are agreed with the host during steps 2–4, before step 5 is built.
- How all of it looks. Each screen comes from the Owner's design or from existing WEX components.
- Menus made from the site's pages, forms, and production.
