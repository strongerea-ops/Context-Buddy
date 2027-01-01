# Context Buddy (`context-buddy`)

**Language:** **English** | [🇹🇭 ภาษาไทย](./README_TH.md)

[![CI](https://img.shields.io/badge/CI-Ubuntu%20%26%20Windows-22c55e)](#testing--verification)
[![Dependencies](https://img.shields.io/badge/dependencies-0%20npm%20packages-0284c7)](#how-it-works)
[![License: MIT](https://img.shields.io/badge/License-MIT-eab308)](./LICENSE)

A **standalone, zero-dependency Antigravity Sidecar Plugin** that visualizes live **Context Memory Usage** with **Happy** — a hand-drawn Thai Tabby cat wearing a blue fish-tag collar — alongside a **50/50 Quota Usage** dashboard featuring hand-drawn **ceramic cat food bowls**.

<p align="center">
  <img src="./docs/demo.gif" alt="Context Buddy Live Demo — Happy running, grooming, sleeping with z Z Z, wrap-around playground, and ceramic food bowl Quota Usage" width="340" />
</p>
<p align="center">
  <em>Live side-pane preview (Reminder pastel mode): 6-frame running cycle, wrap-around playground, lifelike grooming &amp; sleeping <code>z Z Z</code>, 5-category breakdown, and ceramic food bowl quota meters.</em>
</p>

---

## Quick Install (Copy & Paste)

No manual cloning or `npm install` needed — requires **Node.js 20+**.

### Windows (PowerShell)
```powershell
iwr -useb https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs -OutFile "$env:TEMP\cb_install.mjs"; node "$env:TEMP\cb_install.mjs"
```

### macOS / Linux (Terminal)
```bash
curl -fsSL https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs -o /tmp/cb_install.mjs && node /tmp/cb_install.mjs
```

### Or Paste Directly into Antigravity Chat
```text
Install Context Buddy by running https://raw.githubusercontent.com/strongerea-ops/Context-Buddy/main/install.mjs and help me choose English or Thai.
```

> During installation, you will be prompted to pick **[1] English (en)** or **[2] ภาษาไทย (th)** — or append `--lang en` / `--lang th` at the end of the command. After installing, **restart Antigravity once** and open the **Context Buddy** tab in the side pane.

---

## Highlights

- **Zero External npm Dependencies:** Pure Node.js ESM built-ins + Antigravity `sidecar_sdk`, bundled transparent hand-drawn PNG sprites, CSS keyframes, and Web Audio synthesis. No `npm install` required.
- **Zero-Token Live Monitoring:** Reads conversation transcripts strictly **read-only** with bounded memory scans (`16 MB` full / `4 MB` tail-read) and ETag change detection — consumes **0 model tokens**.
- **Happy the Thai Tabby Cat (Full-Width Playground):**
  - **6-Frame Running Cycle (`happy_run_1`–`happy_run_6`)** with wrap-around off-screen running (exits one edge, reappears from the opposite edge) and natural deceleration as context grows fuller.
  - **Balanced Run & Sleep Rhythm (~50/50):** Alternates naturally between running, napping with animated floating `z Z Z`, meowing, hopping, and **11 context-stage animations** scaling up every `10%` (`0.68x` → `1.16x`).
  - **Pre-Decoded Sprite Pool:** All sprites are pre-decoded via `img.decode()` with GPU opacity transitions and velocity easing for stutter-free switching.
  - **Interactive Meow & Purr Audio (`🔊 / 🔇`):** Built-in Web Audio API meow/chirp/purr/alert synthesizer plus optional custom `.wav`/`.mp3`/`.ogg` sound drop-in.
- **3 View Modes (`Happy 🐱` / `Ring ⭕` / `Reminder 🔔`):**
  - **`Happy 🐱`:** Full-width Happy playground + ceramic cat food bowls.
  - **`Ring ⭕`:** Classic 5-category Context Ring + circular Quota rings.
  - **`Reminder 🔔`:** Happy playground with a **3-level muted pastel alert frame** (soft green `< 45%`, soft orange `45%–79%`, soft red `>= 80%`) tuned for both Dark and Light themes.
- **5-Category Breakdown & 4-Level Alerts:** Tracks *Conversation*, *Tool Calls*, *Sub-agents*, *AI Thinking*, and *System & Rules* (normalized to exact `usedTokens` and reset on `/compact` checkpoints).
- **Ceramic Cat Food Bowl Quota Dashboard:** Polls `agy usage --json` every `60s` (with manual `↻` refresh) and renders 6 aligned fill levels (`100%` brimming mountain → `80%` → `60%` → `40%` → `20%` → `0%` empty bowl) with independent reset-countdown colors.
- **Bilingual UI (English / Thai) — Selectable During Installation:** Choose `en` or `th` interactively when running the installer (or via `--lang en|th`), persisted atomically in `ui_config.json`.
- **Safe Standalone Namespace:** Installs to `~/.gemini/config/plugins/context-buddy/` and never overwrites `context-meter` or unrelated directories.

---

## How It Works

```mermaid
flowchart LR
    subgraph Host["Antigravity App Host"]
        Pane["Side Pane WebView<br/>index.html + styles.css + app.js<br/>(/preload.js -> conversationId)"]
        Brain["appDataDir/brain/&lt;convId&gt;/<br/>.system_generated/logs/<br/>transcript_full.jsonl | transcript.jsonl"]
        Agy["agy CLI<br/>agy usage --json"]
    end

    subgraph Sidecar["Node.js Sidecar (sidecars/context_buddy/)"]
        Main["main.mjs<br/>HTTP Router + ETag + 60s Quota Cache<br/>/api/context, /api/quota, /api/sprites, /api/sounds"]
        Core["meter_core.mjs<br/>Bounded Tail-Read, 5-Category Breakdown,<br/>Capacity Resolver, Quota & Activity Helpers"]
        Cfg["ui_config.json<br/>({ language: en | th })"]
        Assets["sprites/ (28 PNGs)<br/>sounds/ (optional custom audio)"]
    end

    Pane -- "GET /api/context (1.5s / hidden 15s + ETag)" --> Main
    Pane -- "GET /api/quota (60s / force=1)" --> Main
    Pane -- "GET /api/sprites & /api/sounds (once on load)" --> Main
    Main --> Core
    Main --> Cfg
    Main --> Assets
    Core -- "Read-Only + realpathSync Guard" --> Brain
    Core -- "execFile (10s timeout, windowsHide)" --> Agy
```

### 1. Context Memory Calculation & 5-Category Breakdown
- Reads `transcript_full.jsonl` when `<= 16 MB`, or performs a bounded `4 MB` tail-read on `transcript.jsonl` to prevent high memory usage in very long sessions.
- Extracts `usedTokens = input_tokens + cache_read_tokens` strictly from `PLANNER_RESPONSE` records (ignoring non-planner records).
- Estimates weights across **5 categories** (*Conversation*, *Tool Calls*, *Sub-agents*, *AI Thinking*, *System & Rules*), resets cleanly upon `CHECKPOINT` (`/compact`), and normalizes so the sum always equals exact `usedTokens`.

### 2. Alert Levels & Reminder Pastel Tones

| Alert Level | Threshold | UI Badge (EN / TH) | Reminder Frame Tone |
| :--- | :--- | :--- | :--- |
| 🟢 **Green** | `< 45%` and `< 450K` | `Normal` / `ปกติ` | Muted Pastel Green |
| 🟡 **Yellow** | `>= 45%` or `>= 450K` | `Warning` / `เตือน` | Muted Pastel Orange |
| 🟠 **Orange** | `>= 60%` | `High` / `มาก` | Muted Pastel Orange |
| 🔴 **Red** | `>= 80%` | `Critical` / `วิกฤต` | Muted Pastel Red |

### 3. Happy's 11 Context-Stage Animations

| Context Usage | Pose ID | Animation (EN / TH) | Scale |
| :--- | :--- | :--- | :---: |
| Idle / `0%–9%` *(Default #1)* | `idle_tail` | Tail Swish (mirrored left/right) / นั่งแกว่งหาง | `0.68x` |
| Idle / `0%–9%` *(Default #2)* | `idle_sleep` | Sleeping with floating `z Z Z` / นอนหลับ `z Z Z` | `0.68x` |
| `10%–19%` | `curious_ear` | Curious Ears / หูกระดิกสงสัย | `0.73x` |
| `20%–29%` | `stretching` | Big Stretch / บิดขี้เกียจยืดตัว | `0.78x` |
| `30%–39%` | `grooming` | Grooming Paw / เลียอุ้งเท้าล้างหน้า | `0.83x` |
| `40%–49%` | `playful_paw` | Playful Yarn Ball / ตะปบเล่นคึกคัก | `0.88x` |
| `50%–59%` | `loaf_chubby` | Chubby Loaf / นั่งท่าขนมปัง | `0.93x` |
| `60%–69%` | `eating_snack` | Snacking Fish / งับขนมกินจุ | `0.98x` |
| `70%–79%` | `heavy_panting` | Full & Panting / ท้องป่องนั่งหอบ | `1.04x` |
| `80%–89%` | `dizzy_overfull` | Overfull Dizzy / อิ่มจัดมึนหัว | `1.10x` |
| `90%–100%` | `mega_chonk_alarm` | Mega Chonk Alarm (`/handoff`) / พุงกางสุดขีด! | `1.16x` |

### 4. Quota Usage Food Bowls & Reset Countdown Colors
- Polls `agy usage --json` every `60` seconds (gracefully displays `Unavailable` if `agy` CLI is not signed in, while Context Buddy continues working normally).
- **Food Bowl Fill Tiers:** `100%` (`> 90%`), `80%` (`71–90%`), `60%` (`51–70%`), `40%` (`26–50%`), `20%` (`1–25%`), `0%` (`0%`).
- **Independent Reset Wait Colors:** Green (`< 25%` of window left or Full), Orange (`25%–50%`), Red (`> 50%`).

---

## Installation

### Requirements
- **Node.js 20+** (tested on Node.js 22 on Ubuntu & Windows)
- **Antigravity Desktop App**
- *(Optional)* `agy` CLI signed in for live Quota Usage data

### 1. Clone & Install (From Local Repository)

```bash
git clone https://github.com/strongerea-ops/Context-Buddy.git
cd Context-Buddy

# Interactive install — prompts you to pick English (1) or Thai (2)
node install.mjs
```

Example interactive prompt:
```text
Select UI Language / เลือกภาษาหน้าจอปลั๊กอิน:
  [1] English (en)
  [2] ภาษาไทย (th)
Choose [1/2] (default 1 = en):
```

### 2. Non-Interactive / Direct CLI Options

```bash
# Install directly with English UI
node scripts/install.mjs --lang en

# Install directly with Thai UI
node scripts/install.mjs --lang th

# Update in-place without prompting (preserves your existing ui_config.json language)
node scripts/install.mjs --yes

# Install to a custom folder (useful for testing)
node scripts/install.mjs --lang en --dest /path/to/context-buddy

# Safely uninstall Context Buddy
node scripts/install.mjs --uninstall
```

### 3. Activate in Antigravity
1. **Restart Antigravity once** after the first install (or after Node sidecar updates).
2. Open the **Context Buddy** tab in the side pane.
3. Click **Happy** (or the `🔊` button) once to unlock WebView audio and hear Happy meow!

> **Tip:** To switch languages later without reinstalling, either re-run `node scripts/install.mjs --lang th` (or `en`), or edit `~/.gemini/config/plugins/context-buddy/ui_config.json` (`{"language": "th"}` or `{"language": "en"}`) — it updates live on the next poll cycle!

---

## Optional Customization

### Custom Real Cat Sound Files
Drop your own short audio files (`.wav`, `.mp3`, or `.ogg`, up to `2 MB` each) into:
```text
~/.gemini/config/plugins/context-buddy/sidecars/context_buddy/sounds/
```
Supported filenames:
- `meow.wav` (or `.mp3` / `.ogg`) — normal meow / click interaction
- `meow_alert.wav` — alert meow when context crosses into a higher warning tier
- `purr.wav` — petting purr sound

`scripts/install.mjs` automatically **preserves** your `sounds/` folder during updates. Restart Antigravity once after adding new sound files.

### Capacity Overrides
Model capacity is inferred automatically (`1M` default, `200K` for Claude/200K models, `2M` for 2M models) and can be overridden in priority order:
1. Header dropdown (`Auto` / `1M` / `200K` / `2M`)
2. Environment variable `CONTEXT_METER_CAPACITY` (positive integer)
3. Environment variable `CONTEXT_METER_CAPACITY_MAP` (JSON map of model substring → token capacity)
4. Workspace file `.agents/ck/context_capacity.json`

---

## Security & Reliability Guardrails

- **Path Traversal & Symlink Defense (Runtime):** `isValidConversationId()` rejects `.`, `..`, and path separators; transcript access enforces `realpathSync()` containment inside `<appDataDir>/brain/`.
- **XSS & Framing Defense:** All dynamic UI text is escaped with `escHtml()`, and `index.html` enforces `Content-Security-Policy: frame-src 'none'; child-src 'none'`.
- **Safe Installer (`scripts/install.mjs`):**
  - Refuses symlink/junction destinations and nested symlinks.
  - Refuses filesystem roots, home directory, repository root, and protected paths.
  - Refuses to overwrite or uninstall non-empty directories unless `plugin.json` matches `"name": "context-buddy"` (never touches `context-meter`).
  - Performs **in-place copies** to avoid Windows `EBUSY`/`EPERM` folder-lock failures while Antigravity is running.
  - Writes `ui_config.json` **atomically** (temp file + rename) and preserves custom `sounds/`.

---

## Project Structure

```text
.
├── install.mjs                            # One-line standalone remote & local ESM installer (copy-paste URL target)
├── docs/
│   ├── demo.gif                           # Animated README demo preview
│   └── preview.png                        # High-resolution static screenshot
├── plugin/
│   ├── plugin.json                        # Antigravity plugin manifest ("name": "context-buddy")
│   ├── assets/logo.svg                    # Hand-crafted Happy icon
│   └── sidecars/context_buddy/
│       ├── package.json                   # ESM module definition
│       ├── sidecar.json                   # Antigravity AUX_PANE sidecar specification
│       ├── main.mjs                       # SidecarApp server (/api/context, /api/quota, /api/sprites, /api/sounds)
│       ├── meter_core.mjs                 # Core transcript parser, 5-cat breakdown, quota & animation helpers
│       ├── meter_core.test.mjs            # Core unit tests (node:test)
│       ├── index.html                     # Side pane DOM + CSP
│       ├── styles.css                     # 50/50 layout, Dark/Light themes, 3-level pastel reminder, animations
│       ├── app.js                         # Pre-decoded sprite pool, wrap-around runner, Web Audio meow, TH/EN i18n
│       └── sprites/                       # 28 transparent PNG sprites (22 Happy frames + 6 aligned food bowls)
├── scripts/
│   ├── install.mjs                        # Safe cross-platform ESM installer with interactive TH/EN selector
│   └── install.test.mjs                   # Installer safety, language choice & CLI smoke tests
├── .github/
│   ├── workflows/ci.yml                   # Ubuntu & Windows CI (syntax, unit tests, UTF-8 no-BOM, smoke test)
│   └── ISSUE_TEMPLATE/                    # Bug report & feature request templates
├── README.md                              # English documentation
├── README_TH.md                           # Thai documentation (ภาษาไทย)
├── CHANGELOG.md                           # Release notes
├── CONTRIBUTING.md                        # Contribution & testing guide
└── LICENSE                                # MIT License
```

---

## Testing & Verification

```bash
# Syntax checks
node --check install.mjs
node --check plugin/sidecars/context_buddy/main.mjs
node --check plugin/sidecars/context_buddy/meter_core.mjs
node --check plugin/sidecars/context_buddy/app.js
node --check scripts/install.mjs

# Run all unit & installer safety tests
node --test plugin/sidecars/context_buddy/meter_core.test.mjs scripts/install.test.mjs
```

---

## License

Released under the [MIT License](./LICENSE).
