# Al Din (`al_din_app`) — Live-Play D&D 5e Campaign Dossier

Self-contained, offline-ready live-play web application for **Al Din**, a Level 7 Draconic Bloodline Sorcerer (Fire) / Wayfarer / Diamond Guild operative, built for rapid mobile and desktop use at the table.

## Running Offline (Zero Dependencies)

- **Modular version:** Open `index.html` directly in any desktop or mobile browser (works over `file://` or any static server—no build tools or external CDN assets required).
- **Single-file portable build:** Open or copy `dist/al_din_offline.html` to a phone/tablet for one-file offline play.
- **Rebuild the single-file bundle after edits:**
  ```powershell
  node scripts/build-singlefile.js
  ```

## Architecture

- `index.html` — Responsive shell (pinned HUD, single-row sliding pill nav, independently scrollable pane viewport, modals, toasts).
- `css/styles.css` — Warm desert-parchment, aged ink, burnished brass, and slate ledger styling with embedded SVG cartography background.
- `js/canon-data.js` — Preloaded canonical state (`HP 34/51`, `AC 16`, `EXP 26,008/34,000`, `500 GP`, `SP 1/7`, `Luck 2/3`, `HD 5/7d6`, `Slots 1/0/3/1`), all spells, skills, Sol Cañar (Year 1701) dossier, Druid Guild handouts, Season 1 debrief boundaries, inventory, *Slipstream Dagger* `[Unconfirmed Meta Pitch]`, and reverse-chronological seeded session log.
- `js/engine.js` — State mutations, dice roller (Normal / Advantage / Disadvantage / Lucky reroll), Flexible Casting (`Slot ↔ SP`), inline Subtle (1 SP) & Quicken (2 SP) casting, two-way potion sync with Inventory, Short/Long Rests, Markdown/JSON exporters, and versioned `localStorage` persistence (`al_din_live_state_v2`).
- `js/render.js` — DOM renderers for the HUD, all 7 panes, and modals.
- `js/app.js` — Event delegation, keyboard shortcuts (`Alt+1`–`Alt+7` tab switching, `Esc` modal close), clipboard copy, and file backup download/import.
