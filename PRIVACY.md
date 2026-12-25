# SpacePort Privacy Policy

_Last updated: 21 December 2026_

SpacePort is an open-source browser extension that organises tabs into
Arc-style Spaces in the browser's side panel.

## What SpacePort collects

**Nothing.** SpacePort has no server, no account system, no analytics and
no tracking. The extension makes zero network requests.

## What SpacePort stores, and where

To do its job, SpacePort reads tab metadata (titles, URLs, favicons and
tab group names/colours) through the `tabs` and `tabGroups` permissions,
and stores the following **only in your browser's local extension storage
(`chrome.storage.local`) on your own device**:

- your Favorites (URL, title, favicon),
- your auto-archive list (URL, title, favicon, time archived) — capped at
  200 entries, removable item by item or all at once with the Clear button
  in the Archive header,
- your settings (auto-archive on/off and idle-hours limit).

This data never leaves your device, is never transmitted to the developer
or any third party, and is deleted when you uninstall the extension or
clear its storage.

## What SpacePort cannot do

SpacePort requests **no host permissions**, so it cannot read, modify or
intercept the content of any web page. It has no access to passwords,
cookies, form data or payment information — those stay with your browser.

## Permissions used

- `tabs` — list, activate, close and group your tabs; read last-accessed
  times for auto-archive.
- `tabGroups` — Spaces are the browser's own tab groups; rename, recolour,
  collapse and expand them.
- `sidePanel` — show the UI in the side panel.
- `storage` — keep Favorites, Archive and settings locally.
- `alarms` — run the periodic auto-archive check.

## Contact

Questions: open an issue at https://github.com/gonelf/spaceport/issues
