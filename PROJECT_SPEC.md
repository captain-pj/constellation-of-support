# Constellation of Support — Project Spec

**Context:** Seed & Spark campaign for **Alienation** (independent film: UFOs, road trips, alienation). This interactive “Constellation of Support” thanks backers by placing them in a shared sky as celestial objects. Each donation level maps to a tier; higher tiers should feel more special (more interactivity, animation, and complexity).

---

## Tier hierarchy (low → high)

| Order | Tier      | Relative “enticement” |
|-------|-----------|-------------------------|
| 1     | **Star**  | Base: small, twinkling star |
| 2     | **Nebula**| Nebula image + name/description, link to NASA/ESA |
| 3     | **Galaxy**| Galaxy image + name/description, link to NASA/ESA |
| 4     | **Comet** | Moves across the sky, trail effect |
| 5     | **Nova**  | Animated sprite (e.g. explosion/ pulse), more eye‑catching |
| 6     | **Supernova** | Larger, brighter, more emphasis |
| 7     | **UFO**   | Top tier: custom UFO object, special interactions (e.g. abduction) |

Design rule: each tier should be *slightly more enticing* than the one below (more interactivity, more animation, more complexity).

---

## What every backer gets (same for all tiers)

1. **An object in the sky** — Placed on the scrollable canvas; tier determines how it looks and behaves.
2. **Hover tooltip** — Shows:
   - Name  
   - Tier  
   - Social handle (as a link to their chosen platform)
3. **Click = pin** — Clicking the object keeps the tooltip visible (pinned) until they click again or close.
4. **Click handle → social** — The handle in the tooltip is a real link that opens their profile on the chosen platform.

Tooltip content and styling can *add* tier‑specific extras (e.g. nebula/galaxy name + “View on NASA/ESA”) but must always include name, tier, and social handle/link.

---

## Backer data (what we need per person)

- **Name**
- **Tier** (one of: `star`, `nebula`, `galaxy`, `comet`, `nova`, `supernova`, `ufo`)
- **Social handle** (e.g. `@johndoe`)
- **Social platform** (e.g. `instagram`, `x`, `youtube`, `tiktok`, `linkedin`, `facebook`, `bluesky`, `snapchat`, `twitch`, `discord`)

Position (`x`, `y`) on the canvas can be generated (e.g. from a seeded layout or placement algorithm) or stored if you later want hand‑placed backers.

---

## Data pipeline (current state and options)

**Current:** All backer data is static dummy data in `supporters.json`. No live connection to Seed & Spark or any form yet.

**Intended flow:** Backers fill out a form with the info above; you use that to produce the JSON (or similar) that the site reads.

**Possible approaches:**

1. **Google Form → Google Sheet → export**
   - Form fields: Name, Tier (dropdown), Social Handle, Platform (dropdown).
   - Responses go to a Sheet. You then:
     - **Option A:** Use Sheet “File → Download → CSV” and run a small script (Node or browser) to convert CSV → `supporters.json`.
     - **Option B:** Use a Google Apps Script that, on form submit or on demand, writes/updates a JSON file (e.g. in Drive or triggered via a simple Cloud Function/Netlify build that pulls from the Sheet API and writes `supporters.json`).
2. **Google Form → Zapier/Make (Integromat) → JSON**
   - Form submits → Zapier/Make → call a small API or update a hosted JSON file so the site always reads fresh data.
3. **Custom form → static JSON**
   - Simple HTML form (or Typeform, etc.) that writes to a backend or to a file in the repo; you run a build step or manual script to refresh `supporters.json`.

The repo already has:
- `supporters.json` — canonical list the app loads.
- `supporters-import-template.csv` — template for “Name, Tier, Social Handle, Platform” to match the form and any CSV→JSON script.

Once you pick a form + storage (e.g. “Google Form + Sheet”), we can add a clear CSV→JSON script and, if you want, document the exact column names and tier values so imports stay consistent.

---

## Background stars

The decorative starfield (parallax layers, twinkling) is generated **at runtime** in `scripts/scene/BackgroundStars.js` via `generateBackgroundStars(width, height)`. There is no separate “generate starfield” build step in the current project. The old `generate_starfield.js` mentioned in `package.json` was for creating that background; its role is now covered by `BackgroundStars.js`. If you want a standalone script for pre‑generating or editing that layout, we can add one later.

---

## App context

Cross-module refs live on **`appContext`** (`scripts/config/appContext.js`) instead of `window.*`:

- **index** sets: `vanInstance`, `canvasUFO`, `supporterTakeover`, `testAbduction`
- **supporters** sets: `supporterElements`, `updatePinnedSupporterState`, `resetNovaAnimation`, `playNovaAnimation`
- **Tooltip** sets: `closeTooltip`; uses: `supporterElements`, `updatePinnedSupporterState`, `resetNovaAnimation`
- **nova** sets: `novaBlinkingData`, `startNovaBlinking`, `initializeNovaBlinking`
- **Search** sets: `search` (for debugging, e.g. `appContext.search`)

Modules that need these import `appContext` and read/write properties. Browser APIs (`window.innerWidth`, `window.open`, etc.) stay on `window`.

**Logging:** Use `log`, `warn`, `error` from `scripts/utils/logger.js` instead of `console.*`. `log` and `warn` are gated by `CONFIG.DEBUG` (in `scripts/config/constants.js`); set `CONFIG.DEBUG = false` for production to quiet them. `error()` always forwards to `console.error`.

---

## File reference

| File / folder | Purpose |
|---------------|---------|
| `index.html` | Main app: canvas, overlay, tooltip, search, takeover. Loads `supporters.json` and tier modules. |
| `supporters.json` | List of backers (id, x, y, backer: { name, tier, socialhandle, socialplatform }). |
| `scripts/supporters.js` | Loads supporters, enhances with nebula/galaxy/comet data, creates DOM elements, handles pinning and movement (comet/UFO). |
| `scripts/tiers/*.js` | One module per tier: how to render and (for comet/ufo) how to move. |
| `scripts/config/constants.js` | Canvas size, desert/sky bounds, comet/tooltip/performance settings. **Tier order (low→high)** lives here for “enticement” logic. |
| `scripts/config/appContext.js` | Shared app-context object used instead of `window.*` for cross-module refs (van, UFO, takeover, supporters, tooltip, nova, search). |
| `scripts/utils/logger.js` | Gated logger: `log`, `warn`, `error`; `log`/`warn` respect `CONFIG.DEBUG`. |
| `scripts/ui/Tooltip.js` | Tooltip content (name, tier, social link), positioning, pin/close. |
| `supporters-import-template.csv` | Column template for CSV import (Name, Tier, Social Handle, Platform). |
| `nebula_database.json`, `galaxy_database.json`, `comet_database.json` | Optional metadata (names, thumbnails, links) for nebula/galaxy/comet tiers. |

---

*Last updated from project breakdown — tier order and data pipeline reflect current intent.*
