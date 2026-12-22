// SupernovaEvent.js — The supernova as a whole-sky event, drawn on the main canvas.
//
// The astronomy: a supernova is a star's death. The core collapses, a shockwave
// tears outward, the debris becomes a glowing remnant nebula (like the Crab),
// and often a pulsar is left spinning at the center, sweeping beams of light.
//
// Sequence (ms after click):
//   0–SWELL        the star brightens; the rest of the sky dims
//   SWELL          flash + the explosion sprite starts
//   SWELL→+SHOCK   a shockwave races outward; stars and supporters glint as it passes
//   TAKEOVER_AT    the full-screen thank-you takeover
//   afterwards     remnant nebula + pulsar, until the tooltip closes
// Positions are world coordinates (main.js applies the scroll transform).

import { playSprite } from '../utils/SpriteAnimation.js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const TIMING = {
  SWELL: 450,
  FLASH: 800,
  SHOCK: 2400,
  TAKEOVER_AT: 2600,
  REMNANT_GROW: 4000,
  REMNANT_FADE: 1000
};
const DIM_MAX = 0.45;          // how dark the rest of the sky gets
const REMNANT_RADIUS = 95;     // px, fully grown
const GLINT_BAND = 28;         // px either side of the shock front that glints

let event = null; // only one supernova event at a time

const hexToRgb = (hex) => {
  const n = parseInt((hex || '#ffffff').replace('#', ''), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// Deterministic pseudo-random so each supporter's remnant keeps its shape
const seededRandom = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// The remnant's gas: ~150 soft puffs in a ragged, clumpy shell, painted once
// into an offscreen canvas. Each frame just draws it scaled and rotated.
const TEXTURE_SIZE = 320; // px; drawn at REMNANT_RADIUS scale
const makeRemnantTexture = (seed, color) => {
  const rand = seededRandom(seed || 1);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  const c = TEXTURE_SIZE / 2;
  const shell = TEXTURE_SIZE * 0.34; // radius of the shell within the texture
  ctx.globalCompositeOperation = 'lighter'; // overlapping gas glows brighter

  // A handful of clump directions where gas gathers
  const clumps = Array.from({ length: 6 }, () => rand() * Math.PI * 2);
  const palette = [color, color, color, '120, 200, 255', '255, 225, 200'];

  const puff = (x, y, r, rgb, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.45})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let i = 0; i < 150; i++) {
    // Bias angles toward the clumps, so the shell is uneven
    const clump = clumps[Math.floor(rand() * clumps.length)];
    const angle = rand() < 0.65 ? clump + (rand() - 0.5) * 1.4 : rand() * Math.PI * 2;
    const dist = shell * (0.55 + rand() * 0.6);
    const rgb = palette[Math.floor(rand() * palette.length)];
    puff(c + Math.cos(angle) * dist, c + Math.sin(angle) * dist, 8 + rand() * 22, rgb, 0.05 + rand() * 0.09);
  }

  // Wispy streamers: chains of tiny puffs reaching outward
  for (let w = 0; w < 9; w++) {
    const angle = clumps[w % clumps.length] + (rand() - 0.5) * 0.8;
    const rgb = palette[Math.floor(rand() * palette.length)];
    for (let k = 0; k < 10; k++) {
      const dist = shell * (0.9 + k * 0.06);
      const bend = Math.sin(k * 0.6 + w) * 0.08;
      puff(c + Math.cos(angle + bend) * dist, c + Math.sin(angle + bend) * dist, 5 - k * 0.3, rgb, 0.07 * (1 - k / 10));
    }
  }

  // Faint fill toward the center
  puff(c, c, shell * 0.9, color, 0.06);
  return canvas;
};

/** Start the supernova sequence for this element. */
export function triggerSupernova(element, supporter, x, y, now = performance.now()) {
  if (event && event.element === element && !event.endingAt) return; // already running
  const seed = [...String(supporter.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  event = {
    element, x, y,
    color: hexToRgb(supporter.color),
    start: now,
    endingAt: null,
    gas: makeRemnantTexture(seed, hexToRgb(supporter.color)),
    glinted: new Set()
  };
  const thisEvent = event; // timers below only act if this is still the current event
  const isCurrent = () => event === thisEvent && !event.endingAt;
  const overlay = document.getElementById('supporters-overlay');

  if (!prefersReducedMotion) {
    element.classList.add('supernova-swell');
    overlay.classList.add('sky-dimmed');
  }
  const explodeAt = prefersReducedMotion ? 0 : TIMING.SWELL;
  setTimeout(() => {
    element.classList.remove('supernova-swell');
    if (isCurrent()) playSprite(element); // the explosion itself
  }, explodeAt);
  // Once the explosion has played, fade its debris so the remnant takes over
  const { totalFrames, frameDuration } = element._sprite;
  setTimeout(() => {
    if (isCurrent()) element.classList.add('supernova-spent');
  }, explodeAt + totalFrames * frameDuration);
  setTimeout(() => { if (event === thisEvent) overlay.classList.remove('sky-dimmed'); }, TIMING.SWELL + TIMING.SHOCK * 0.6);
}

/** The tooltip closed: let the remnant fade out. */
export function endSupernova(element, now = performance.now()) {
  element.classList.remove('supernova-spent', 'supernova-swell');
  document.getElementById('supporters-overlay').classList.remove('sky-dimmed');
  if (event && event.element === element && !event.endingAt) event.endingAt = now;
}

/**
 * The shock front in screen coordinates, for the background-star glint.
 * Returns null when no shockwave is running.
 */
export function getShockwave(now, scrollX, scrollY) {
  if (!event || prefersReducedMotion) return null;
  const t = (now - event.start - TIMING.SWELL) / TIMING.SHOCK;
  if (t <= 0 || t >= 1) return null;
  return { x: event.x - scrollX, y: event.y - scrollY, radius: event.maxRadius * easeOutCubic(t), band: GLINT_BAND };
}

const drawDim = (ctx, view, alpha) => {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
  ctx.fillRect(view.x, view.y, view.w, view.h);
};

const drawFlash = (ctx, e, t) => {
  const fade = 1 - t;
  const radius = 80 + easeOutCubic(t) * 900;
  const bloom = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, radius);
  bloom.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
  bloom.addColorStop(0.15, `rgba(255, 250, 240, ${0.7 * fade})`);
  bloom.addColorStop(0.5, `rgba(${e.color}, ${0.25 * fade})`);
  bloom.addColorStop(1, `rgba(${e.color}, 0)`);
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
  ctx.fill();
};

// A soft ring: three strokes from wide/faint to narrow/bright
const drawShock = (ctx, e, t) => {
  const radius = e.maxRadius * easeOutCubic(t);
  const fade = Math.pow(1 - t, 1.5);
  ctx.save();
  for (const [width, alpha, color] of [
    [34, 0.10, e.color],
    [14, 0.25, e.color],
    [3, 0.85, '255, 255, 255']
  ]) {
    ctx.strokeStyle = `rgba(${color}, ${alpha * fade})`;
    ctx.lineWidth = width * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
};

// Supporters glint once as the front passes them
const glintSupporters = (e, now) => {
  const radius = e.maxRadius * easeOutCubic(clamp01((now - e.start - TIMING.SWELL) / TIMING.SHOCK));
  document.querySelectorAll('#supporters-overlay .supporter-dot').forEach((dot) => {
    if (dot === e.element || e.glinted.has(dot)) return;
    const dx = parseFloat(dot.style.left) - e.x;
    const dy = parseFloat(dot.style.top) - e.y;
    if (Math.abs(Math.hypot(dx, dy) - radius) < GLINT_BAND) {
      e.glinted.add(dot);
      dot.classList.add('shock-glint'); // CSS transition brightens it...
      setTimeout(() => dot.classList.remove('shock-glint'), 250); // ...and eases it back
    }
  });
};

const drawRemnant = (ctx, e, now, opacity) => {
  const age = now - e.start - TIMING.SWELL;
  const grow = easeOutCubic(clamp01(age / TIMING.REMNANT_GROW));
  const radius = REMNANT_RADIUS * (0.35 + 0.65 * grow) + (prefersReducedMotion ? 0 : age * 0.0015); // keeps expanding slowly
  const alpha = opacity * grow;
  if (alpha <= 0) return;

  // Two copies of the gas, turning slowly in opposite directions, so it churns
  const spin = prefersReducedMotion ? 0 : now * 0.00003;
  const size = (radius / REMNANT_RADIUS) * TEXTURE_SIZE * 1.1;
  ctx.save();
  ctx.translate(e.x, e.y);
  for (const [direction, layerAlpha, stretch] of [[1, 0.9, 1], [-0.7, 0.55, 1.08]]) {
    ctx.save();
    ctx.rotate(spin * direction);
    ctx.globalAlpha = alpha * layerAlpha;
    ctx.drawImage(e.gas, -size * stretch / 2, -size * stretch / 2, size * stretch, size * stretch);
    ctx.restore();
  }
  ctx.restore();
};

// Pulsar: a spinning neutron star whose beams come from its magnetic poles.
// Like a lighthouse, the beams sweep an almost flat plane that we see nearly
// edge-on: they swing across the center, longest when pointing sideways and
// shortest (and brightest) when pointing at us. The projected tip moves along
// a sine curve, so it naturally races through the center and slows at the ends.
const PULSAR = {
  PERIOD: 900,                      // ms per rotation
  TRAIL: 2,                         // ghost beams in each motion trail (a hint of motion blur)
  TRAIL_SPAN: 0.3,                  // rad of rotation the trail covers
  MAGNETIC_TILT: 1.5,               // rad between the beam and the spin axis (~86°: a nearly flat sweep)
  AXIS_TILT: 0.3,                   // rad the spin axis leans toward the viewer
  AXIS_ROLL: 0.35,                  // rad the spin axis is rotated on screen
  BEAM_LENGTH: 85,                  // px when a beam lies flat across the screen
  BEAM_SPREAD: 16                   // px half-width at the beam's far end
};

// Beam direction in 3D (x right, y down, z toward the viewer)
const beamVector = (spinAngle) => {
  const a = PULSAR.MAGNETIC_TILT;
  // In the spin frame the spin axis is "up" (-y); the beam circles it
  let x = Math.sin(a) * Math.cos(spinAngle);
  let y = -Math.cos(a);
  let z = Math.sin(a) * Math.sin(spinAngle);
  // Lean the spin axis toward the viewer (rotate about x)...
  const t = PULSAR.AXIS_TILT;
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  // ...and turn it on screen (rotate about z)
  const r = PULSAR.AXIS_ROLL;
  [x, y] = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
  return { x, y, z };
};

// A beam that starts narrow and flares out, soft outer layer plus a brighter core
const drawBeam = (ctx, e, dir, alpha) => {
  const len = PULSAR.BEAM_LENGTH;
  const ex = e.x + dir.x * len;
  const ey = e.y + dir.y * len;
  const onScreen = Math.hypot(dir.x, dir.y); // foreshortening: 0 = pointing at us
  if (onScreen < 0.05) return;
  const nx = -dir.y / onScreen;
  const ny = dir.x / onScreen;

  // Perspective: the far end of a beam swinging toward us looks wider
  const perspective = 1 + 1.4 * Math.max(0, dir.z);
  for (const [spread, layerAlpha] of [[1.8, 0.35], [0.7, 1]]) {
    const endHalf = PULSAR.BEAM_SPREAD * spread * (0.4 + 0.6 * onScreen) * perspective;
    const baseHalf = 1.2 * spread;
    const grad = ctx.createLinearGradient(e.x, e.y, ex, ey);
    grad.addColorStop(0, `rgba(215, 238, 255, ${alpha * layerAlpha})`);
    grad.addColorStop(0.6, `rgba(170, 215, 255, ${alpha * layerAlpha * 0.35})`);
    grad.addColorStop(1, 'rgba(150, 200, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(e.x + nx * baseHalf, e.y + ny * baseHalf);
    ctx.lineTo(ex + nx * endHalf, ey + ny * endHalf);
    ctx.quadraticCurveTo(ex + dir.x * endHalf * 0.6, ey + dir.y * endHalf * 0.6, ex - nx * endHalf, ey - ny * endHalf); // rounded far end
    ctx.lineTo(e.x - nx * baseHalf, e.y - ny * baseHalf);
    ctx.closePath();
    ctx.fill();
  }
};

const flip = (v) => ({ x: -v.x, y: -v.y, z: -v.z });

const drawPulsar = (ctx, e, now, opacity) => {
  const spinAngle = prefersReducedMotion ? 2.2 : (now / PULSAR.PERIOD) * Math.PI * 2;
  const front = beamVector(spinAngle);
  const nearIsFront = front.z >= 0;


  // Motion trails: fainter copies of each beam at earlier angles, oldest first
  const steps = prefersReducedMotion ? 0 : PULSAR.TRAIL;
  for (let i = steps; i >= 0; i--) {
    const v = beamVector(spinAngle - (i / Math.max(1, steps)) * PULSAR.TRAIL_SPAN);
    const fade = i === 0 ? 1 : 0.22 * (1 - i / (steps + 1));
    const near = nearIsFront ? v : flip(v);
    const far = nearIsFront ? flip(v) : v;
    drawBeam(ctx, e, far, 0.3 * opacity * fade);
    drawBeam(ctx, e, near, (0.45 + 0.35 * Math.max(0, near.z)) * opacity * fade);
  }
  const near = nearIsFront ? front : flip(front);

  // Lighthouse pulse: brightest when a beam points most nearly at us
  const toward = Math.max(0, near.z);
  const pulse = prefersReducedMotion ? 0.3 : Math.pow(toward, 3);
  const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 6 + pulse * 14);
  glow.addColorStop(0, `rgba(235, 247, 255, ${opacity})`);
  glow.addColorStop(0.3, `rgba(200, 230, 255, ${(0.35 + 0.5 * pulse) * opacity})`);
  glow.addColorStop(1, 'rgba(200, 230, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 6 + pulse * 14, 0, Math.PI * 2);
  ctx.fill();
};

/**
 * Called every frame from the main loop, before the novae and desert.
 * @param {object} view - visible world rectangle { x, y, w, h }
 */
export function drawSupernova(ctx, now, view) {
  if (!event) return;
  const e = event;
  // The shock must reach past the farthest visible corner
  e.maxRadius = Math.max(
    Math.hypot(e.x - view.x, e.y - view.y),
    Math.hypot(e.x - view.x - view.w, e.y - view.y),
    Math.hypot(e.x - view.x, e.y - view.y - view.h),
    Math.hypot(e.x - view.x - view.w, e.y - view.y - view.h)
  ) + 60;

  const elapsed = now - e.start;
  let opacity = 1;
  if (e.endingAt) {
    opacity = 1 - (now - e.endingAt) / TIMING.REMNANT_FADE;
    if (opacity <= 0) { event = null; return; }
  }

  if (!prefersReducedMotion) {
    // Dim: rises during the swell, eases off as the shockwave spreads
    const dimIn = clamp01(elapsed / TIMING.SWELL);
    const dimOut = clamp01((elapsed - TIMING.SWELL) / (TIMING.SHOCK * 0.6));
    drawDim(ctx, view, DIM_MAX * dimIn * (1 - dimOut));

    const sinceFlash = elapsed - TIMING.SWELL;
    if (sinceFlash > 0 && sinceFlash < TIMING.FLASH) drawFlash(ctx, e, sinceFlash / TIMING.FLASH);
    if (sinceFlash > 0 && sinceFlash < TIMING.SHOCK) {
      drawShock(ctx, e, sinceFlash / TIMING.SHOCK);
      glintSupporters(e, now);
    }
  }

  drawRemnant(ctx, e, now, opacity);
  if (elapsed > TIMING.SWELL + 600) drawPulsar(ctx, e, now, opacity * clamp01((elapsed - TIMING.SWELL - 600) / 800));
}
