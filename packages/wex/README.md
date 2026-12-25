# `@weerax/wex`

Canonical presentation authority for WeeraX Studios.

`src/source/WEX-SOURCE.md` preserves the supplied WEX v1.1 authority byte-for-byte. The files under `src/foundations/` organize its implementable CSS declarations. Accepted system-level extensions are recorded in `docs/decisions/` and implemented here without modifying the historical source artifact.

IBM Plex Sans is self-hosted by this package. Importing WEX loads the registered Light, Regular, and Semibold weights in normal and italic styles.

Button geometry and other decisions explicitly left unresolved remain unresolved here. Extending WEX requires an approved system-level decision; consumers must not fill gaps with local visual values.

Import the foundation bundle with:

```css
@import "@weerax/wex";
```

`@weerax/wex/elements` is the Element registration (ADR 0046): the elements, their
properties and choices, by token name. Read it through `WexElementRegistrationSchema`
of `@weerax/schemas`.
