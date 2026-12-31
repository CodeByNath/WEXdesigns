# 0064: Connections, and approving them in the Studio

## Status

Accepted — Owner-directed, 1 January 2027 ("Build step 1"). Built and tested with a stand-in host; not released, and no website uses it yet. It adds an
option to the Modal of [ADR 0041](0041-shared-dropdown-and-editor-shells.md). Contract for the host: [QSD connections](../integration/qsd-studio-connections.md).

## Decision

- A website may ask an administrator before the Studio does more on it than store and draw, such as running a script for a moving Header. **Tools, Connections**
  is the one place in the Studio where those are looked at, approved and stopped.
- **The host has everything**: the list, its words, who may decide, the stored decisions and what they do. WEX shows it and passes on yes or no, through the optional
  `connectionAdapter`. Without one there are no Connections, and the Studio is as before. Nothing in it is about one website.
- What an administrator is told has fixed parts: provider, purpose, resources, where it runs, permissions, if approved, if not. WEX has the headings and the host the words,
  shown as plain text. **One with a part missing is not taken**, so nobody approves what was not told in full.
- Each decision carries the host's `offer`, which names exactly what was shown. If that has changed, the host refuses, and the Studio shows its words and what is true now.
  While it is not known what is true, nothing can be decided.

| Status | Pill | Can be done |
| --- | --- | --- |
| `ask`: nothing decided | Pending | Not now, Approve |
| `active` | Active | Stop using it |
| `declined` | Disabled | Approve |
| `waiting`: approved, not usable now | Pending, with the reason | Stop using it |
| `unavailable` | Disabled, with the reason | Nothing |

- Close, the x, Escape and an outside click decide nothing. Someone who may not decide can read it all and is told who can.
- **It opens by itself once, when the Studio opens**, for the first one nothing was decided for, only for someone who may decide and with nothing else open.
- A Publish that lacks only an approval says so and names Tools, Connections. Any other reason keeps its own message.
- The mount has `data-wex-studio-connections="ready"` while the Studio has a usable adapter, so that a host's own screen can stand back.

## Design

Only what is there already: the Modal, the module rows, the status pill, the buttons and the registered type and colours. The Modal gets one option, `choices`: a requester that
takes a decision and saves nothing brings its own footer buttons, and Cancel reads Close. Other modals are unchanged. No component or token is new.
