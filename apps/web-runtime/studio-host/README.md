# QSD Studio host assets

Phase 1A originally supplied the portable shell with empty Main and Footer.
The current WEX-owned bundle also mounts the standalone Services preview and
Owner-directed Drawer presentation, including combo activity tabs. It mounts
into the host-owned `#qsd-studio-host` element. It does not call QSD APIs, read
or write business records or initialise an identity space. Hosts may now supply
resolved product presentation data; local sample data is used only when no
Services snapshot is supplied. Draft scopes are local keys, never platform IDs.

Current source, release evidence and boundaries are indexed in the
[Drawer product preview Code Map](../../../docs/code-map/admin-drawer-product-preview.md).

## Build and install

From the repository root, build the release assets:

```sh
pnpm --filter @weerax/web-runtime build:studio-host
```

This command rebuilds the Schema and Shared UI workspace dependencies before
Vite packages the host entry. Do not invoke Vite's Studio configuration alone:
that can package stale workspace output and omit an already-approved Logo
rendering branch.

The resulting `apps/web-runtime/studio-host-dist/` directory contains a
versioned `manifest.json` and its relative `assets/` files. Copy the contents
of that directory (not the directory itself) into QSD's plugin-local
`wp-content/plugins/qsd-platform/studio-assets/` directory, replacing an
earlier WEX asset set as one release operation. Keep every path in the
manifest unchanged and copy the complete `assets/` directory alongside it.

The manifest has QSD's required shape:

```json
{ "entry": "assets/wex-studio-host-<hash>.js", "styles": ["assets/<hash>.css"], "version": "0.0.0" }
```

`StudioAssetGateway` resolves these paths only relative to `studio-assets/`
and enqueues them on QSD's authorised `/studio/` route. The bundle does not
depend on a GitHub Pages base path.

## Logo and primary-action input boundary

Before loading the WEX entry, the host may assign one serializable object to
`globalThis.wexStudioHostOptions`. Its approved shape is the closed Logo and
Header primary-action property bindings and their already-resolved source
values:

```js
globalThis.wexStudioHostOptions = {
  logoImageBinding: { source: 'profile.logo', target: 'imageUrl' },
  primaryActionIcon: 'primary',
  primaryActionImageBinding: { source: 'profile.primary-action-image', target: 'imageUrl' },
  sourceValues: {
    'profile.logo': 'https://media.example/logo.svg',
    'profile.primary-action-image': 'https://media.example/action.svg',
  },
};
```

This is a one-time bundle-initialisation value, not a connector, event bus,
host API, identity protocol, or data-loading mechanism. The host retains all
record lookup and authorisation. The bundle accepts only safe HTTPS image URLs.
An absent, invalid, or unsafe Logo value keeps the label-only Logo fallback;
an absent, invalid, or unsafe primary-action image keeps its built-in plus icon.

The same Logo value is the picture of every template Image whose Source is
Business logo (ADR 0060). A host changes nothing for it. When the Studio's own
Logo is no longer the business's, the host names the business's with
`businessLogoBinding`, shaped as `logoImageBinding`; until then that one is used.

The `version` defaults to `0.0.0`, the current package release label. A
release process may supply a different label with
`WEX_STUDIO_ASSET_VERSION=<label>` when building; the filename hashes still
identify the exact emitted assets.

## Versioned Pages releases

The WEX producer creates a retained release with:

```sh
pnpm --filter @weerax/web-runtime build:studio-release
```

Each release is a complete, relative asset directory at
`/WEXdesigns/studio-releases/wex-studio-v1-<full-source-sha>/`. Its manifest
uses `wex-studio-host@1` and lists SHA-384 digests for every JS, CSS and font
file. A consumer must pin the release ID and manifest digest; it must not load
`main`, `latest`, or a mutable host directory. A retained release is created
only once and validates exactly on repeat builds, preserving explicit rollback.

If a Pages run fails (for example at Deploy Pages), do not re-run it: the re-run uploads a
second `github-pages` artifact and deploy then fails with "Multiple artifacts". Push a new
commit under a watched path instead; the unchanged release and pointer are redeployed by the
fresh run.

The existing plugin-local installation above remains the historical QSD host
path until QSD separately accepts and implements its release lock/loader.

## Phase boundary

Identity integration is deferred. QSD's current single JSON-blob endpoint is
not an approved WEX identity storage adapter because it does not provide the
required atomic lifecycle operations. Do not add client-side read/modify/write
behaviour, call QSD storage endpoints, or trigger QSD storage initialization
from this bundle.

`fixture.html` configures the approved Logo and primary-action inputs and
demonstrates the image paths; `error-fixture.html` covers the missing-host-mount
state. They are local browser fixtures, not QSD deployment files.

## Previewing source and a published release

The local development fixture is `/WEXdesigns/studio-host/fixture.html` on the
Vite server (port 5174 in the current session). Open Add new → Add New → View (footer)
to reach Full Presentation. The default fixture is Combo;
select Description, Snapshot, Meeting, Itinerary, Info or FAQ / Booking to inspect
the two activity tabs. Single rendering is verified with explicit non-combo test
inputs; no product-type editor or preview switch has been added.

The fixture HTML is not a deployed Pages route. The published `/admin-station/`
catalogue route is also distinct from the portable Studio host entry and is not
proof of that entry's Drawer behavior. To inspect an exact published bundle, a
local preview wrapper can supply `#qsd-studio-host` and load the selected immutable
manifest's `styles` and module `entry` from its release directory. Use the existing
release/pointer tooling to verify the selected manifest and assets first. Such a
wrapper is a local inspection aid, not a QSD deployment or a new host contract.
The 2026-11-20 browser inspection used a temporary wrapper for pointer 422;
its localhost address and process are session-specific, not durable release URLs.

## Services record input — Owner-directed, 30 November 2026

Before loading the entry, a host may set `wexStudioHostOptions.servicesSnapshot`:
`{ stationId, services }`, using the existing `ServiceStationSnapshot` list shape
in `src/admin-station-services.js`. Each item may include `product`, a complete
`ProductRecord` from `src/admin-station-product-record.js`, and `notifications`
using the existing Notification input. `ProductRecord` composes the existing
summary, pricing, description, media, snapshot, meeting, itinerary, info, keywords
and booking section inputs (FAQs and Booking share that last input).

The supplied snapshot replaces both Overview counts and Manager records, including
an empty list. Each View/Edit uses only its selected item. Without `product`, only
the item's identity and list price are known; detail sections stay empty. A host
can start with the shape from `createEmptyProduct()` and populate all supplied
values. Never merge sample fixtures into missing live fields. The first local
sample alone retains the previously filled demo; fixtures are not business data.

Without `servicesSnapshot`, or when it cannot be read or any of it has another shape, the
Studio shows no services and never the samples; the browser's console says why
(`src/studio-host-services.js`, 3 January 2027). An item needs `id`, `name`, `category`,
a number as `value` and a `status`. A section or field that a `product` leaves out is empty.
Only `fixture.html` and the WEX Studio's own page ask for the samples, by giving them;
`fixture.html?services=none` gives nothing.

This is resolved presentation input at mount time. The host owns data resolution,
record authorisation, field mapping, refresh/remount, and persistence. WEX does not
fetch Scuba records or save product content to a backend. Existing Save/Publish
content behavior is local editor baseline behavior; the separate Form configuration
adapter still stores only form layout/status configuration. New products are blank
inputs, not persisted records. Station/service scopes isolate form settings;
new drafts get a fresh local scope and a blank platform ID.

Fixture proof: `fixture.html?services=host-test` supplies a replacement record from
`service-record-test-snapshot.js`; it tests this exact mount path without QSD access.

## Template storage

`templateAdapter` in the Studio host options lets the host store the templates edited on the Templates page (ADR 0047). WEX only
calls it, and it must already be scoped to one business:

- `load(id)` resolves with `{ template, published }`, each the stored `wex-template-configuration@2` record or `null`.
- `save(template)` keeps a working copy; `publish(template)` makes that template the live one. Each resolves with
  `{ persisted: true, revision }` only once it is stored, and rejects otherwise.
- `remove(id)`, optional, deletes the saved and the published template and resolves with a receipt. Without it the cards offer no Delete.
- `list()`, optional, resolves with every stored template as last saved: other Headers, components and pages (ADR 0049). Without it they
  are stored but not shown again after a refresh. `overview()` and `conditions`, both optional, tell what is published and keep where a Header or a
  Footer is shown (ADR 0053, `docs/integration/qsd-display-conditions.md`). Ids are not limited to WEX's kinds, and `@1` records are still read.

`WexTemplateConfigurationSchema` and `unregisteredInTemplate` in `@weerax/schemas` check a record. Without an adapter
templates can be edited, but nothing is stored and Save and Publish report `wex:admin-template-persist-failed`. A published
template is a record only. WEX can turn it into HTML and CSS (`src/website/`, ADR 0048), but how a website gets them is not decided, so
no Studio release carries them yet. `website.html` shows the template published in `fixture.html` in the same tab, or a test Header with
`?example`.

An Image holds only an https address the host gives, never a file. `wex:admin-media-pick` asks for a picture: cancel it to open
the host's own library. `wex:admin-media-files` carries the files chosen from the device, for the host to store. For an Image in a
template both have `detail.choose({ src, alt })`, called with the stored picture; it returns false for an address that is not
https. Until then the picture is shown but left out of what is saved.

Fixture proof: `fixture.html` stores templates for the browser session through `template-test-adapter.js`;
`?templateStorage=fail` rejects the writes, `=off` supplies no adapter and `=old` takes no website versions. `?conditions=off` is a host without
`conditions` and `overview()`.

## Connections

`connectionAdapter` in the Studio host options lets an administrator approve or stop what the Studio may do on the website, under Tools, Connections (ADR 0064).
The host has the list, its words, the permission check and the decisions; WEX only shows them. Without the adapter there are no Connections.

- `load()` resolves with `{ mayDecide, connections }`; `decide(id, decision, offer)` stores and applies `approved` or `declined`, and resolves with the same, read again.
  Reject with an `Error` whose message is for the person. Shapes: `WexConnectionsSchema` and `WexConnectionAdapter` in `@weerax/schemas`.
- The mount gets `data-wex-studio-connections="ready"` once the Studio is mounted with a usable adapter.
- `fixture.html?connections=` shows a state with a stand-in host: `ask`, `approved`, `declined`, `waiting`, `unavailable`, `reader`, `changed`, `fail`, `empty` or `off`.

QSD's contract: `docs/integration/qsd-studio-connections.md`.

## Website settings

`websiteSettingsAdapter` in the Studio host options gives administrators Account, Settings, Website (ADR 0065): the platform's admin bar, its page title and the way out to it.
The host has the values, the permission check and what they do. Without the adapter, Settings stays off and the way out stays in the menu.

- `load()` resolves with `{ platform, mayChange, revision, settings }`; `save(id, value, revision)` stores one and resolves with the same, read again. Reject with an `Error` whose
  message is for the person. Shapes: `WexWebsiteSettingsSchema` and `WexWebsiteSettingsAdapter` in `@weerax/schemas`.
- A setting with `value: null`, or left out, reads "Not available on this website".
- `fixture.html?settings=` shows a state with a stand-in host: `ready`, `reader`, `partly`, `changed`, `refuse`, `ignore`, `later`, `fail` or `off`; `&wait=900` answers slowly.

QSD's contract: `docs/integration/qsd-website-settings.md`.

## Website versions

An adapter for templates or the Foundation profile with the optional `website()` is sent, with every Publish, the record's exact text and its
website version, to store together (ADR 0051). `docs/integration/qsd-website-delivery.md` is the contract, and
`docs/integration/website-version-fixtures.json` its cases. An adapter without `website()` is called as before. A build also has
`website.json`, which names the website's CSS and fonts; the Studio does not load them.

Fixture proof: `website.html` shows what `fixture.html` published in the same tab, from the stored versions only.

<!-- 2026-12-07: fresh Pages deployment retry for pointer 471 after run 47765100705 failed at deployment. -->
<!-- 2026-12-08: fresh Pages deployment retry for pointer 473 after run 47842433238 failed at deployment. -->
