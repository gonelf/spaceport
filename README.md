# SpacePort 🐑

Arc-style organisation for Brave, Chrome and other Chromium browsers, as a
side-panel extension. Built local-only on purpose: **no account, no server,
no sync, and it never reads page contents** — your browser keeps the
engine, passwords, cookies and security patches; SpacePort only organises
tabs.

Free and open source (MIT). If it saves your sanity:
☕ [buymeacoffee.com/gonelf](https://buymeacoffee.com/gonelf)

## What you get

- **Spaces** — your Chromium tab groups, listed as Arc Spaces with colours.
  The whole sidebar tints to match the Space you're in. Click a Space to
  focus it (others collapse). Double-click the name to rename, click the
  colour dot to cycle colours, ＋ adds a tab to the Space.
- **Drag & drop** — drag any tab onto a Space header to move it there;
  drag onto "Loose tabs" to ungroup it.
- **Favorites** — ★ pins the active tab as a global Favorite (shared across
  all Spaces, like Arc). Click to jump to it — in whatever window it's open
  in — or reopen it; × / right-click removes it.
- **Search** — filter tabs by title/URL; Enter opens the first match.
- **Auto-archive** — tabs idle longer than the limit (default 12h, on/off
  and hours adjustable in the footer) are closed and saved to the Archive
  list at the bottom (URL, title and time archived; capped at 200 entries,
  clearable in one click from the Archive header). Click an archived item
  to restore it. Pinned, active and playing tabs are never archived.
- **Export / Import** — the footer downloads your Favorites, Archive and
  settings as one JSON file you own, and imports it back on any machine.
  Local-only doesn't mean trapped: the file moves only where you move it.

## Permissions (the whole list)

`tabs`, `tabGroups`, `sidePanel`, `storage`, `alarms` — and **no host
permissions**, so the extension cannot read or modify any web page. It
makes zero network requests. See [PRIVACY.md](PRIVACY.md).

## Install

**From the Chrome Web Store (recommended):**
https://chromewebstore.google.com/detail/spaceport/mblkdbfbgofjfgfedjileloboifnhndk

**From source:**

1. Clone this repo.
2. Generate the icons (they're built, not committed):
   `python3 make_icons.py`
3. Open `brave://extensions` (or `chrome://extensions`).
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select this folder.
6. Click the SpacePort toolbar icon to open the side panel.
   Tip: pin it, and it pairs well with Brave's vertical tabs.

## Notes & limits

- Spaces are per-window, matching how tab groups work.
- A Space needs at least one tab — closing its last tab removes the Space.
  Favorites and Archive survive restarts; Space names/colours persist with
  the tab groups themselves.
- No Split View, Peek or Boosts. Boosts would need page-modifying
  permission, which SpacePort deliberately does not request.

## License

MIT — see [LICENSE](LICENSE). Contributions welcome.
