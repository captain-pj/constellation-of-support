// NovaSystems.js — Novae as binary stars, drawn on the main canvas.
//
// The astronomy: a nova is a white dwarf pulling hydrogen off a companion star.
// When enough builds up on its surface it ignites in a thermonuclear flash,
// blows off a thin shell of gas, and fades back. The white dwarf survives, so
// it can happen again (a "recurrent nova").
//
// Each nova's DOM element is the white-dwarf core (and the click target). This
// module draws everything around it: the orbiting companion, the gas stream,
// and the flare (flash + expanding shells). Positions are world coordinates;
// main.js has already applied the scroll transform. All timing is in ms.
import { reducedMotion } from '../utils/motion.js';

const COMPANION_COLOR = '255, 140, 90';  // cool orange-red companion (RGB)
const ORBIT_RADIUS = 38;                 // px from the white dwarf
const ORBIT_TILT = 0.42;                 // squash the orbit so it reads as inclined
const FLARE = {
  BUILDUP: 700,      // stream brightens before an unprompted flare
  CLICK_BUILDUP: 120, // clicked flares flash almost immediately
  FLASH: 900,        // white flash fades
  SHELL: 2600,       // shells expand and fade
  SHELL_RADIUS: 150  // px reached by the outer shell
};
const SPONTANEOUS_MIN = 25000; // ms between unprompted flares (per nova)
const SPONTANEOUS_MAX = 70000;
const SPONTANEOUS_GAP = 6000;  // ms between unprompted flares anywhere, so they never cluster

const systems = [];
let lastSpontaneous = -Infinity;

const hexToRgb = (hex) => {
  const n = parseInt((hex || '#ffffff').replace('#', ''), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};
const randomBetween = (min, max) => min + Math.random() * (max - min);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/** Register a nova's white-dwarf element at its world position. */
export function registerNova(element, supporter, x, y) {
  const seed = [...String(supporter.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  systems.push({
    element,
    x,
    y,
    color: hexToRgb(supporter.color),
    phase: (seed % 360) * (Math.PI / 180),  // where the companion starts
    period: 9000 + (seed % 7) * 1500,        // ms per orbit, 9–18s
    flareStart: null,
    buildup: FLARE.BUILDUP,
    nextSpontaneous: performance.now() + randomBetween(SPONTANEOUS_MIN / 3, SPONTANEOUS_MAX)
  });
}

/**
 * Start a flare on this nova (ignored if one is already running).
 * Clicked flares use a very short build-up so the flash lands right away;
 * spontaneous ones build up more slowly for anticipation.
 */
export function flareNova(element, { now = performance.now(), buildup = FLARE.CLICK_BUILDUP } = {}) {
  const system = systems.find((s) => s.element === element);
  if (!system || system.flareStart !== null) return;
  system.flareStart = now;
  system.buildup = buildup;
  // The core's own flash is a CSS animation, timed to the flash moment
  setTimeout(() => {
    element.classList.remove('nova-flash');
    void element.offsetWidth; // restart the animation if it ran before
    element.classList.add('nova-flash');
  }, buildup);
}

// Worth drawing: anything within a shell's reach of the screen
const isNearView = (s, view) =>
  s.x > view.x - FLARE.SHELL_RADIUS && s.x < view.x + view.w + FLARE.SHELL_RADIUS &&
  s.y > view.y - FLARE.SHELL_RADIUS && s.y < view.y + view.h + FLARE.SHELL_RADIUS;

// Worth a spontaneous flare: the core itself is comfortably on screen
const isOnScreen = (s, view, inset = 40) =>
  s.x > view.x + inset && s.x < view.x + view.w - inset &&
  s.y > view.y + inset && s.y < view.y + view.h - inset;

const drawCompanion = (ctx, cx, cy) => {
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 9);
  glow.addColorStop(0, `rgba(${COMPANION_COLOR}, 0.95)`);
  glow.addColorStop(0.35, `rgba(${COMPANION_COLOR}, 0.55)`);
  glow.addColorStop(1, `rgba(${COMPANION_COLOR}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
};

const STREAM_TRAVEL = 3000; // ms for a speck of gas to travel the whole stream
const STREAM_SPECKS = 3;

// Point on a quadratic curve at t (0 = companion, 1 = white dwarf)
const curvePoint = (x0, y0, x1, y1, x2, y2, t) => {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
};

// Gas stream: a soft curved arc from the companion onto the white dwarf, with a
// few specks drifting slowly along it so the flow reads without flickering
const drawStream = (ctx, s, cx, cy, intensity, now, still) => {
  const dx = s.x - cx;
  const dy = s.y - cy;
  // Control point offset sideways, so the stream curves like it's spiralling in
  const ctrlX = cx + dx * 0.5 - dy * 0.45;
  const ctrlY = cy + dy * 0.5 + dx * 0.45;

  const gradient = ctx.createLinearGradient(cx, cy, s.x, s.y);
  gradient.addColorStop(0, `rgba(${COMPANION_COLOR}, ${0.35 * intensity})`);
  gradient.addColorStop(1, `rgba(${s.color}, ${0.6 * intensity})`);

  ctx.save();
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2 + intensity * 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.quadraticCurveTo(ctrlX, ctrlY, s.x, s.y);
  ctx.stroke();

  // Drifting specks; t^2 easing makes them speed up as they fall inward
  // (left out with reduced motion: the arc alone shows the flow)
  for (let i = 0; i < (still ? 0 : STREAM_SPECKS); i++) {
    const t = Math.pow(((now / STREAM_TRAVEL) + i / STREAM_SPECKS + s.phase) % 1, 2);
    const [px, py] = curvePoint(cx, cy, ctrlX, ctrlY, s.x, s.y, t);
    ctx.fillStyle = `rgba(255, 235, 210, ${0.8 * intensity * Math.sin(t * Math.PI)})`; // fade in and out
    ctx.beginPath();
    ctx.arc(px, py, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const drawFlash = (ctx, s, t, still = false) => {
  const fade = 1 - t;
  const radius = still ? 60 : 20 + easeOutCubic(t) * 70; // still: brightens and fades in place
  const bloom = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, radius);
  bloom.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
  bloom.addColorStop(0.3, `rgba(${s.color}, ${0.6 * fade})`);
  bloom.addColorStop(1, `rgba(${s.color}, 0)`);
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
  ctx.fill();
};

const drawShell = (ctx, s, t, maxRadius) => {
  if (t <= 0 || t >= 1) return;
  const radius = 8 + easeOutCubic(t) * maxRadius;
  // Fade faster than the ring grows: bright at first, mostly gone by halfway
  ctx.strokeStyle = `rgba(${s.color}, ${0.85 * Math.pow(1 - t, 3)})`;
  ctx.lineWidth = 2.5 * (1 - t) + 0.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
  ctx.stroke();
};

/**
 * Called every frame from the main loop (world transform already applied).
 * @param {object} view - visible world rectangle { x, y, w, h }
 */
export function drawNovaSystems(ctx, now, view) {
  for (const s of systems) {
    // Spontaneous flares: only on screen, never while pinned, never two at once
    if (!reducedMotion() && s.flareStart === null && now >= s.nextSpontaneous) {
      if (isOnScreen(s, view) && !s.element.classList.contains('pinned') &&
          now - lastSpontaneous >= SPONTANEOUS_GAP) {
        flareNova(s.element, { now, buildup: FLARE.BUILDUP });
        lastSpontaneous = now;
        s.nextSpontaneous = now + randomBetween(SPONTANEOUS_MIN, SPONTANEOUS_MAX);
      } else {
        s.nextSpontaneous = now + randomBetween(2000, 8000); // try again a little later
      }
    }
    if (!isNearView(s, view)) continue;

    // Reduced motion: the companion holds its place instead of orbiting
    const still = reducedMotion();
    const angle = s.phase + (still ? 0 : (now / s.period) * Math.PI * 2);
    const cx = s.x + Math.cos(angle) * ORBIT_RADIUS;
    const cy = s.y + Math.sin(angle) * ORBIT_RADIUS * ORBIT_TILT;

    let streamIntensity = 0.45; // a visible trickle at rest
    if (s.flareStart !== null) {
      const elapsed = now - s.flareStart;
      if (elapsed < s.buildup) {
        streamIntensity = 0.45 + 0.55 * (elapsed / s.buildup);
      } else {
        const sinceFlash = elapsed - s.buildup;
        streamIntensity = 0.45 * Math.min(1, sinceFlash / FLARE.SHELL); // stream is blown away, then recovers
        if (sinceFlash < FLARE.FLASH) drawFlash(ctx, s, sinceFlash / FLARE.FLASH, still);
        if (!still) { // reduced motion: a glow that fades, no expanding rings
          drawShell(ctx, s, sinceFlash / FLARE.SHELL, FLARE.SHELL_RADIUS);
          drawShell(ctx, s, (sinceFlash - 250) / FLARE.SHELL, FLARE.SHELL_RADIUS * 0.7);
        }
        if (sinceFlash > FLARE.SHELL) s.flareStart = null;
      }
    }

    drawStream(ctx, s, cx, cy, streamIntensity, now, still);
    drawCompanion(ctx, cx, cy);
  }
}
