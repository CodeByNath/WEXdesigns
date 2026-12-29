# 0060: The business's logo in templates

## Status

Accepted — Owner-directed, 29 December 2026: the website Header uses the logo connection the Studio already has. Built, not released. It adds to
[ADR 0023](0023-logo-image-property-binding.md) and [ADR 0046](0046-wex-element-registration.md).

## Decision

- An Image has a **Source**: Chosen image, or **Business logo**, the same on all devices. With nothing chosen, Chosen image, as before.
- Business logo is the picture the host gives as `profile.logo`, the connection of ADR 0023. There is no second one, and the host changes nothing for it.
- **A template never holds its address**, only that the Image shows the logo. So a kit's Header has each business's own logo wherever it is used.
- While it is chosen there is no picture to choose. One chosen before is kept, and is back with Chosen image. With no logo given, the Image is empty: a stand-in in the Editor, nothing on the website.
- On Publish the address of that moment is written into the website part. **A logo changed later is on the website after the Header is changed and published again.** To follow by itself, the
  host has to fill it in when it shows the page; that belongs with the account page.
- `businessLogoBinding` is optional, for a host whose Studio Logo is not the business's. Without it, `logoImageBinding` is used. The local WEX Studio uses it, so that its own corner stays as it is.

## Later, not built

The Owner's direction: the Studio's top left corner gets WEX's logo, and the business's goes to its profile at the top right. An account page in the Studio then holds the business's logo, locations, phone
numbers, addresses and opening times, for use on the website. `profile.logo` is then given by that page; templates do not change.
