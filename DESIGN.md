---
name: "/void ! — Spatial Command Deck"
description: "SRE & infrastructure knowledge base styled as a spatial desktop console: persistent ~/void filesystem explorer, build-time telemetry headers, dot-matrix instrument canvas, and Catppuccin code frames with smart Copy Raw."
colors:
  night-bg: "#0b0f14"
  night-rail: "#0f141b"
  night-panel: "#121821"
  night-border: "#232d3b"
  night-ink-strong: "#eef2f7"
  night-ink: "#c9d3df"
  night-ink-muted: "#8593a4"
  night-signal: "#39d353"
  night-cyan: "#38bdf8"
  day-bg: "#f4f6f9"
  day-rail: "#eaeef3"
  day-panel: "#ffffff"
  day-border: "#cbd3de"
  day-ink-strong: "#111822"
  day-ink: "#253040"
  day-ink-muted: "#526071"
  day-signal: "#0969da"
typography:
  sans: "Source Sans 3, Segoe UI, system-ui, sans-serif"
  mono: "JetBrains Mono, ui-monospace, monospace"
rounded:
  sm: "3px"
  md: "5px"
---

# Design System: /void ! — Spatial Command Deck

## Creative North Star

`/void !` is structured as an **SRE Command Deck & Spatial Filesystem Console** rather than a traditional scrolling brochure site. Visitors (engineers, colleagues, recruiters, and the author) stay spatially anchored at all times inside a persistent `~/void` directory tree on the left, a live Unix path & `⌘K` command bar on top, an instrument-grade dot-matrix workspace in the center, and a telemetry statusline along the bottom.

Every number in the interface is **100% factual and computed at build time by Zola** (node counts per directory, `<pre>` code-snippet counts per fiche, word counts, and reading times). Nothing is invented or decorative fluff.

## Key Characteristics

- **Persistent `~/void` Explorer Rail:** Collapsible directory tree (`cheat-sheet/`, `blog/`, `who/`, `games/`) with live node filtering, active green/blue status LEDs, and responsive drawer behavior on mobile/tablet.
- **Instrument Surfaces (Night & Day):** Defaults to Telemetry Obsidian (`#0b0f14`) with Signal Green (`#39d353`) and Cyan (`#38bdf8`) channels; switches cleanly to Cleanroom Daylight (`#f4f6f9`) with Signal Blue (`#0969da`).
- **Catppuccin Terminal Code Frames:** Syntax highlighting via Zola's native dual theme (`catppuccin-latte` / `catppuccin-macchiato`), framed with a language header bar and dual copy actions: **Copy Raw** (strips shell `$ ` prompts and `#` comment lines for direct terminal pasting) and **Copy** (verbatim).
- **Modal `⌘K` / `/` Command Palette:** Centered HUD quick-open overlay with keyboard arrow navigation and live result count.
- **Real Build-Time Page Telemetry:** Document headers surface exact path slug, real snippet block count, reading time, word count, and timestamps.
