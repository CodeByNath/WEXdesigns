# 0046: WEX Element Registration

## Status

Accepted — Owner-approved, 26 December 2026: the machine-readable registration and the template structure. Generated CSS
kits are not approved yet and wait.

## Context

The template Editor held its own list of a div's settings. Text, Image and Icon, and later the Site Foundation, would each
have added another. The Owner's architecture plan asks to register once and use it anywhere.

## Decision

1. **One registration.** `@weerax/wex/elements` holds `wex-element-registration@1`: the properties, each registered once,
   and the elements, each naming by id the properties it has, in which tab and section, and which elements it may hold.
2. **The contract is a schema.** `WexElementRegistrationSchema` in `@weerax/schemas` checks it: nothing twice, nothing
   unregistered, no undeclared fields. WEX keeps no dependency on the schemas package; readers parse the registration.
3. **Tokens by name.** A choice names its WEX token and never holds its value. Without a token it is None or 0, or the
   browser's own word. A size in a name is tested against its token.
4. **Default is not registered.** Nothing chosen inherits. Choosing Default removes what was kept.
5. **Devices.** `follow`: a smaller device follows the wider one. `separate`: each device on its own. `all`: one choice.
6. **Shared controls.** `createPropertyControl` draws a dropdown, buttons or a switch from a registered property. It knows no
   template, storage or history; the surface using it keeps the choice. They are the controls the Editor already had.
7. **The template Editor is the first reader.** The Main wrapper is a `div`. Text, Image and Icon are registered with no
   properties yet, so their tabs stay empty.

## Not decided

- Saving a template and permanent element identities (next).
- The Foundation page reading the registration. Until then a test keeps its colour and width names the same.
- Business colours in the choices, editable scopes for a property, and content properties for Text, Image and Icon.
- CSS kits. The rules that draw each choice are still written by hand in `admin-station-template-properties.css`; a test
  checks every choice has one that uses its registered token.
