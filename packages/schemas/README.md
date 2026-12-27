# `@weerax/schemas`

Framework-neutral, serializable runtime and TypeScript contracts for WeeraX Studios.

This foundation exposes only serializable identity, semantic action, and WEX tier
primitives required by the architecture. Portable WEX Identity records validate
WEX-owned platform registration, initialization state, allocation lifecycle evidence,
and allocation lookup keys; they do not issue IDs, persist data, resolve domain
references, or implement storage adapters. The WEX Form configuration contract
(`wex-form-configuration@1`, ADR 0039) defines the configuration, receipt and the
host storage adapter interface; hosts implement the adapter. It has no React, Vite, DOM, CSS,
adapter, or UI dependency.
The WEX Foundation profile contract (`wex-foundation-profile@1`, ADR 0040) records a
business's own colour changes on top of the WEX root tokens, with the same receipt
and host storage adapter approach. Version 2 (ADR 0050, proposed) adds `settings`, its own type
and spacing defaults as registered choices; both versions are read.
The WEX Element registration contract (`wex-element-registration@1`, ADR 0046) checks
what each element is, which properties it has and what may be chosen; the registration
itself is WEX's, in `@weerax/wex/elements`.
The WEX Template configuration contract (`wex-template-configuration@2`, ADR 0047)
records a website part or a saved composition: its Main wrappers and elements with permanent identities, their chosen settings
and their order, with the same receipt and host storage adapter approach.
