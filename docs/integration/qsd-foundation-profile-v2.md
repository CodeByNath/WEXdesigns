# Contract for QSD: Foundation profile version 2

Prepared 27 December 2026. Decision: [ADR 0050](../decisions/0050-wex-foundation-settings-contract.md) (proposed; do not deploy before
it is accepted). It extends section 3 of the [storage brief](qsd-studio-storage-brief.md), whose other rules all still hold.

## The job

Change the existing profile validator, and the existing `foundationProfileAdapter` routes and store, to accept version 2 beside
version 1. No new route, table or general storage. The adapter's functions and receipts do not change.

## The record

```json
{
  "schema": "wex-foundation-profile@2",
  "colours": { "accent": "#0f62fe" },
  "custom": [{ "id": "reef-blue", "group": "base", "name": "Reef Blue", "value": "#0a7ea4" }],
  "settings": {
    "heading-large": { "desktop": { "size": "48", "weight": "semibold" }, "mobile": { "size": "32" } },
    "main-wrapper": { "desktop": { "padding": "16" } }
  }
}
```

| Part | Rule |
| --- | --- |
| `schema` | `wex-foundation-profile@1` or `wex-foundation-profile@2`; any other is refused |
| `colours`, `custom` | As in version 1, unchanged |
| `settings` | Version 2 only, optional. An object of 1 to 64 targets; when there are none, absent |
| Target | Key: `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`, up to 120 characters. An object with 1 to 4 scopes |
| Scope | Key: `all`, `desktop`, `tablet` or `mobile`. An object of 1 to 64 properties |
| Property | Key: as a target's. Value: text, `^[a-z0-9][a-z0-9-]*$`, up to 120 characters |
| Anything else | Refused: extra fields, `null`, empty objects in `settings`, lists where an object belongs, numbers |

In PHP use `\z`, not `$`, at the end of these patterns: `$` also allows a line break there.

**Check the shape, not the names.** Do not list the targets, properties or choices WEX has today. WEX checks those, and adds more
without a new version.

## Writing

- **Refuse version 1 where version 2 is stored**, for the saved and the published record each on its own, with an error status, so the
  adapter rejects. An older Studio page would otherwise delete the settings. Check and write in one step, so two requests cannot pass
  each other.
- Version 2 over version 1, and either over nothing, is accepted.
- Restoring an earlier version on purpose, as recovery, is not refused.
- Store and return the text exactly. `"colours": {}` must not come back as `[]`.
- Keep sign-in, permission, forgery protection, the byte limit, revisions, recovery, and saved apart from published, as they are.

## Fixtures

[foundation-profile-fixtures.json](foundation-profile-fixtures.json) has every case: `records`, each with whether it is `accepted`, and
`writes`, by stored and incoming version. The WEX tests run the same records. `registered: false` marks a record WEX has no
such setting for; QSD still accepts it.

## Order

QSD can deploy this to staging before any Studio writes version 2. WEX writes it only once QSD has reported it done. If QSD must go back
after that, it must still return stored version 2 records as they are.

## Done when

1. Every fixture gives the stated result, and accepted records come back byte for byte.
2. The profile already stored, version 1, still loads, saves and publishes, and its colours are unchanged.
3. A version 2 record with colours and settings is saved, published and read back; publishing leaves the saved one alone.
4. Version 1 over version 2 is refused in both slots, and the stored record is unchanged.
5. Signed-out users and other businesses can still neither read nor change it.
6. A record over the byte limit is refused.
7. Remove the test records afterwards, or restore what was there.

Report back the staging commit, the byte limit, the error status for a refused step back, and each result.
