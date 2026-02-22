# Optimization Audit — Constellation of Support

Findings from a pass over the codebase: dead code, redundancy, and clearer patterns.

---

## 1. Dead / unused code

| Item | Location | Recommendation |
|------|----------|----------------|
| **Instructions.js** | `scripts/ui/Instructions.js` | Never imported in `index.html`. Either wire it in (e.g. “Use scroll / WASD…”) or remove. |
| **Unused import in comet.js** | `scripts/tiers/comet.js` line 2 | `createGlowFunctions` is imported from `./glowUtils.js` but never used; comet uses local `createCometGlowFunctions`. Remove the import. |
| **generate_starfield.js** | `package.json` "generate" script | Script is missing; background stars come from `BackgroundStars.js` at runtime. Remove or point the script at something that exists (or delete the script entry). |

---

## 2. Redundant logic / unnecessary work

| Item | Location | Recommendation |
|------|----------|----------------|
| **updateCometPositions(args) ignored** | `index.html` animate loop | `updateCometPositions(getSupporterElements(), getPinnedSupporter(), () => {})` — supporters.js wraps cometMovement.update and passes its own state; it takes no arguments. Call `updateCometPositions()` with no args and avoid extra calls each frame. |
| **Duplicate deactivateGlow in mouseleave** | `scripts/supporters.js` ~391–411 | In `mouseleave`, `dot.deactivateGlow()` is called, then “Remove pinned class and deactivate glow” calls `dot.deactivateGlow()` again. Second call is redundant; remove it. |
| **getPinnedSupporter import** | `index.html` | Only used in the updateCometPositions(arg1, arg2, arg3) call. After simplifying that call, the import is unused unless Search or something else uses it; confirm and drop if unused. |

---

## 3. Config / single source of truth

| Item | Location | Recommendation |
|------|----------|----------------|
| **Hardcoded CANVAS_WIDTH / HEIGHT** | `index.html` 91–92 | Uses 5000/2000 and TODOs. Import from `CONFIG.CANVAS` and use that so canvas size lives in one place. |
| **Tooltip fallback 3400** | `scripts/ui/Tooltip.js` (4 places) | Uses `window.CANVAS_WIDTH \|\| 3400`. Real width is 5000; fallback is wrong. Prefer importing `CANVAS_CONFIG` and using `CANVAS_CONFIG.WIDTH` so Tooltip doesn’t depend on globals. |
| tierConfigs (done) | scripts/config/constants.js | `tierConfigs` repeats display names that exist in `CONFIG.TIERS`. Either derive tierConfigs from CONFIG.TIERS or document CONFIG.TIERS as canonical and keep tierConfigs only where it’s needed for backward compatibility. |

---

## 4. Duplicate glow utilities

| Item | Location | Recommendation |
|------|----------|----------------|
| **Two glowUtils** | `scripts/tiers/glowUtils.js` and `scripts/utils/glowUtils.js` | Different signatures: tiers version uses `(element, color, size, glowElement)` and a separate glow element; utils version uses `(element, color, size)` and mutates the element. Star/nebula/galaxy/comet use tiers; nova/supernova/ufo use utils. Either (a) consolidate into one API (e.g. optional 4th param for glow element), or (b) keep both but rename for clarity (e.g. `glowUtilsLegacy.js`) and add a short comment on when to use which. |

---

## 5. Globals and coupling

| Item | Location | Recommendation |
|------|----------|----------------|
| **Many window.* assignments** | supporters.js, Tooltip.js, nova.js, ufo.js, Search.js, index.html | Used for cross-module access (tooltip, takeover, van, UFO, pinned state, etc.). Refactor to a small “app context” object passed into init functions if you want fewer globals; otherwise document the surface (e.g. in PROJECT_SPEC or a short GLOBALS.md) so it’s clear what’s part of the public cross-module API. |
| **window.search** | `scripts/ui/Search.js` ~248 | “Make search available globally for debugging.” Safe to remove for production or guard with a dev flag. |

---

## 6. Console logging — done

**Implemented:** `scripts/utils/logger.js` with `log`, `warn`, `error` gated by `CONFIG.DEBUG`. All app code (index + scripts) uses the logger instead of `console.*`. Set `CONFIG.DEBUG = false` in `scripts/config/constants.js` for production to quiet `log`/`warn`; `error()` always forwards to `console.error`.

---

## 7. Minor / polish

| Item | Location | Recommendation |
|------|----------|----------------|
| **Unused `tooltip` variable** | `index.html` line 87 | `const tooltip = document.getElementById('tooltip');` — not used in the inline script (Tooltip uses its own ref). Remove if nothing else references it. |
| **Unused `mouse`** | `index.html` line 130 | `const mouse = { x: 0, y: 0 };` — never updated or read. Remove or use (e.g. for future cursor effects). |
| **Instructions text “4000px”** | `scripts/ui/Instructions.js` | Says “Explore 4000px wide starfield” but canvas is 5000px. Update if Instructions is re-enabled. |

---

## 8. Summary of “quick wins” applied in code

- **index.html**: Use CONFIG for canvas dimensions; call `updateCometPositions()` and `updateUFOPositions()` with no args; drop unused `getPinnedSupporter` from the animation call (and from imports if unused elsewhere).
- **scripts/supporters.js**: Remove the redundant second `deactivateGlow` (and duplicated “Remove pinned” block) in mouseleave.
- **scripts/tiers/comet.js**: Remove unused `createGlowFunctions` import from `./glowUtils.js`.
- **scripts/ui/Tooltip.js**: Import CANVAS_CONFIG and use `CANVAS_CONFIG.WIDTH` instead of `window.CANVAS_WIDTH || 3400`.
- **package.json**: Remove or fix the "generate" script so it doesn’t reference a missing file.

Deferrable or higher-effort:

- Consolidating glowUtils or formally documenting the two variants.
- Replacing window.* with an explicit app context.
- ~~Cleaning up or guarding console usage.~~ **Done:** logger + CONFIG.DEBUG.
- Removing or integrating Instructions.js.
- ~~Deriving tierConfigs from CONFIG.TIERS.~~ **Done:** tierConfigs is derived in constants.js.
