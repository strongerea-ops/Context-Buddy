# Changelog

All notable changes to **Context Buddy (`context-buddy`)** are documented in this file.

## [1.0.0] - 2027-01-01

### Added
- **Standalone Antigravity Sidecar Plugin (`context-buddy`):** Separate plugin namespace (`~/.gemini/config/plugins/context-buddy/`) with zero external npm dependencies and zero model token usage.
- **Happy the Thai Tabby Cat Playground:**
  - 28 bundled transparent hand-drawn PNG sprites (22 Happy frames + 6 aligned ceramic fish-emblem food bowls).
  - Smooth 6-frame running animation (`happy_run_1`–`happy_run_6`) with wrap-around off-screen running, pre-decoded sprite pool (`img.decode()`), velocity easing, and ~50/50 balanced run/sleep rhythm.
  - 11 context-stage animations scaling every `10%` (`0.68x` → `1.16x`), mirrored left/right idle pose, and animated floating `z Z Z` sleep overlay.
  - Built-in Web Audio API meow/chirp/purr/alert sound synthesizer (`🔊 / 🔇`) plus optional custom audio drop-in under `sounds/`.
- **3 View Modes (`Happy 🐱` / `Ring ⭕` / `Reminder 🔔`):** Includes a 3-level muted pastel Reminder cat frame tuned for Dark and Light themes.
- **5-Category Context Breakdown & 4-Level Alerts:** Tracks *Conversation*, *Tool Calls*, *Sub-agents*, *AI Thinking*, and *System & Rules* with `CHECKPOINT` (`/compact`) reset support.
- **Ceramic Cat Food Bowl Quota Dashboard:** 50/50 card polling `agy usage --json` every `60s` with 6 pixel-aligned fill tiers and independent reset-countdown colors.
- **Bilingual UI (English / Thai) & Safe Cross-Platform Installer (`scripts/install.mjs`):**
  - Interactive language selection during installation (`[1] English` / `[2] ภาษาไทย`) plus `--lang th|en`, `--dest`, `--yes`, and `--uninstall`.
  - Symlink/junction guards, non-plugin overwrite protection, Windows lock-safe in-place copy, atomic `ui_config.json` writes, and preservation of custom `sounds/`.
- **Automated Testing & CI (`.github/workflows/ci.yml`):** 23 unit, remote-tarball, and safety tests via `node:test`, UTF-8 no-BOM validation, and CLI smoke tests on Ubuntu and Windows.
