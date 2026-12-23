// CanvasUFO.js — The UFO that abducts the van, drawn on the top canvas.
//
// Sequence (all timing in ms, so it plays the same at any frame rate):
//   enter    the saucer glides down above the van, banking slightly
//   charge   it settles into a hover while its thrusters power up
//   fire     the tractor beam shoots down and flashes where it hits the ground
//   lift     the van rises through the beam, lit by it, rings travelling upward
//   absorb   the van is pulled in with a flash
//   retract  the beam pulls back up into the ship
//   exit     the saucer tilts and shoots off into the sky
// With reduced motion the same story plays as fades: the saucer fades in
// above the van, the beam fades on, the van fades away in it, the saucer fades out.
// Positions are world coordinates; main.js applies the scroll transform.
import { log } from '../utils/logger.js';
import { reducedMotion } from '../utils/motion.js';

const PHASES = [
  ['enter', 2200],
  ['charge', 1200],
  ['fire', 450],
  ['lift', 2800],
  ['absorb', 350],
  ['retract', 400],
  ['exit', 1100]
];

// Image geometry (assets/images/ufo/ufo-large.webp): where the ring of lights
// on the underside sits,
// as fractions of the drawn width/height measured from the top-left
const EMITTER = { y: 0.84, halfWidth: 0.15 };
const BEAM_COLOR = '140, 225, 255'; // cool cyan
const HOVER_HEIGHT = 520;           // px above the van
const SPECKS = 70;                  // dust drifting up the beam

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const lerp = (a, b, t) => a + (b - a) * t;

export class CanvasUFO {
  constructor(canvas, ctx, worldWidth, worldHeight) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.worldHeight = worldHeight;

    this.width = 700;
    this.height = Math.round(this.width * (388 / 1237)); // match the image's aspect
    this.x = worldWidth / 2;
    this.y = -this.height;
    this.tilt = 0;
    this.alpha = 1; // saucer opacity (used for the reduced-motion fades)

    this.isVisible = false;
    this.isAbducting = false;
    this.phase = 'hidden';

    this.image = new Image();
    this.imageLoaded = false;
    this.image.onload = () => {
      this.imageLoaded = true;
      this.height = Math.round(this.width * this.image.naturalHeight / this.image.naturalWidth);
    };
    this.image.src = './assets/images/ufo/ufo-large.webp';

    // Fixed random seeds for the dust specks (x position in the beam, speed, size)
    this.specks = Array.from({ length: SPECKS }, () => ({
      x: Math.random() * 2 - 1,
      speed: 0.08 + Math.random() * 0.14, // px per ms
      offset: Math.random(),
      size: 0.6 + Math.random() * 1.6
    }));
  }

  // Start the abduction; the Promise resolves once the UFO has left
  startAbduction(van) {
    return new Promise((resolve) => {
      log('🛸 Starting UFO abduction');
      this.van = van;
      this.resolve = resolve;
      this.isVisible = true;
      this.isAbducting = true;
      this.start = performance.now();

      this._vanOriginalY = van.y;
      van.isBeingAbducted = true; // freezes road bounce
      van.bounceOffset = 0;

      this.x = van.x;
      this.groundY = van.y;
      this.hoverY = van.y - HOVER_HEIGHT;
      this.canvas.style.display = 'block'; // top canvas, above the supporters
    });
  }

  // Which phase are we in, and how far through it (0..1)?
  _phaseAt(elapsed) {
    let t0 = 0;
    for (const [name, duration] of PHASES) {
      if (elapsed < t0 + duration) return { name, t: (elapsed - t0) / duration };
      t0 += duration;
    }
    return { name: 'done', t: 1 };
  }

  get emitterY() {
    return this.y - this.height / 2 + this.height * EMITTER.y;
  }

  update() {
    if (!this.isVisible) return;
    const now = performance.now();
    const { name, t } = this._phaseAt(now - this.start);
    this.phase = name;
    this.phaseT = t;
    this.now = now;

    if (reducedMotion()) {
      this._updateStill(name, t);
      return;
    }

    const bob = Math.sin(now / 700) * 5;
    const sway = Math.sin(now / 1300) * 0.015;
    const van = this.van;
    this.alpha = 1;

    switch (name) {
      case 'enter':
        this.y = lerp(-this.height, this.hoverY, easeOutCubic(t)) + bob * t;
        this.tilt = (1 - easeOutCubic(t)) * -0.08 + sway; // banks in, levels out
        break;
      case 'charge':
      case 'fire':
        this.y = this.hoverY + bob;
        this.tilt = sway;
        break;
      case 'lift': {
        this.y = this.hoverY + bob;
        this.tilt = sway;
        const lift = easeInOutSine(t);
        van.y = lerp(this._vanOriginalY, this.emitterY + 20, lift);
        van.rotation = Math.sin(t * Math.PI * 2) * 0.05 + lift * 0.12; // sways as it rises
        break;
      }
      case 'absorb':
        this.y = this.hoverY + bob;
        van.y = this.emitterY + 20 - t * 30;
        if (t > 0.5) van.isVisible = false;
        break;
      case 'retract':
        van.isVisible = false;
        this.y = this.hoverY + bob;
        break;
      case 'exit':
        this.y = this.hoverY - easeInCubic(t) * 1400;
        this.x = this.van.x + easeInCubic(t) * 500;
        this.tilt = -0.12 * easeOutCubic(t);
        break;
      case 'done':
        this._finish();
        break;
    }
  }

  // Reduced motion: nothing travels; things fade in and out where they are
  _updateStill(name, t) {
    const van = this.van;
    this.y = this.hoverY;
    this.tilt = 0;
    switch (name) {
      case 'enter': this.alpha = easeOutCubic(t); break;
      case 'lift': this.alpha = 1; van.opacity = 1 - easeInOutSine(t); break;
      case 'absorb':
      case 'retract': this.alpha = 1; van.isVisible = false; break;
      case 'exit': this.alpha = 1 - t; break;
      case 'done': this._finish(); break;
      default: this.alpha = 1;
    }
  }

  _finish() {
    log('🛸 Abduction sequence complete');
    this.isVisible = false;
    this.isAbducting = false;
    this.phase = 'hidden';
    if (this.van) this.van.isBeingAbducted = false;
    this.canvas.style.display = 'none'; // restore clicks on the supporters
    if (this.resolve) {
      this.resolve();
      this.resolve = null;
    }
  }

  // Called by ufo.js after the takeover screen has finished
  restoreVan() {
    const van = this.van;
    if (!van) return;
    van.y = this._vanOriginalY ?? this.worldHeight;
    van.rotation = 0;
    van.opacity = 1;
    van.bounceOffset = 0;
    van.bumpTime = 0;
    van.lastBump = 0;
    van.isBeingAbducted = false;
    van.isVisible = true;
    log('🚐 Van reappeared at the bottom');
  }

  // How much of the beam exists (0..1 of the way to the ground) and its brightness
  _beamState() {
    const { phase, phaseT: t } = this;
    if (reducedMotion()) {
      // The beam fades on and off instead of shooting down and pulling back
      switch (phase) {
        case 'fire': return { reach: 1, power: t };
        case 'lift':
        case 'absorb': return { reach: 1, power: 1 };
        case 'retract': return { reach: 1, power: 1 - t };
        default: return null;
      }
    }
    switch (phase) {
      case 'fire': return { reach: easeOutCubic(t), power: 1 };
      case 'lift': return { reach: 1, power: 1 };
      case 'absorb': return { reach: 1, power: 1 + (1 - t) * 0.6 };
      case 'retract': return { reach: 1 - easeInCubic(t), power: 1 - t * 0.5, retracting: true };
      default: return null;
    }
  }

  draw() {
    if (!this.isVisible) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.globalCompositeOperation = 'lighter'; // light adds up
    const beam = this._beamState();
    if (beam) this._drawBeam(ctx, beam);
    this._drawThrusterGlow(ctx);
    ctx.restore();
    this._drawSaucer(ctx);
  }

  _beamGeometry(reach, retracting) {
    const top = this.emitterY;
    const ground = this.groundY;
    const fullLength = ground - top;
    // A retracting beam shrinks upward from the ground
    const start = retracting ? top : top;
    const end = retracting ? top + fullLength * reach : top + fullLength * reach;
    const topHalf = this.width * EMITTER.halfWidth;
    const groundHalf = topHalf * 1.9;
    const halfAt = (y) => lerp(topHalf, groundHalf, (y - top) / fullLength);
    return { top: start, bottom: end, fullLength, halfAt, topHalf, groundHalf };
  }

  _drawBeam(ctx, { reach, power, retracting }) {
    const g = this._beamGeometry(reach, retracting);
    if (g.bottom - g.top < 2) return;
    const x = this.x;
    const now = this.now;
    const flicker = reducedMotion() ? 1 : 0.92 + 0.08 * Math.sin(now / 37) * Math.sin(now / 91);

    // 1. Volumetric cone: three nested layers, wide and faint to narrow and bright
    for (const [widthScale, alpha] of [[1.25, 0.10], [1.0, 0.16], [0.55, 0.20]]) {
      const grad = ctx.createLinearGradient(0, g.top, 0, g.top + g.fullLength);
      grad.addColorStop(0, `rgba(${BEAM_COLOR}, ${alpha * 1.6 * power * flicker})`);
      grad.addColorStop(0.7, `rgba(${BEAM_COLOR}, ${alpha * power * flicker})`);
      grad.addColorStop(1, `rgba(${BEAM_COLOR}, ${alpha * 0.7 * power * flicker})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - g.halfAt(g.top) * widthScale, g.top);
      ctx.lineTo(x + g.halfAt(g.top) * widthScale, g.top);
      ctx.lineTo(x + g.halfAt(g.bottom) * widthScale, g.bottom);
      ctx.ellipse(x, g.bottom, g.halfAt(g.bottom) * widthScale, g.halfAt(g.bottom) * widthScale * 0.16, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Rings of light rippling along the beam (downward while it fires,
    //    upward while it lifts the van)
    if (!reducedMotion()) {
      const spacing = 90;
      const direction = this.phase === 'fire' ? 1 : -1;
      const shift = ((now * 0.12 * direction) % spacing + spacing) % spacing;
      ctx.lineWidth = 2;
      for (let y = g.top + shift; y < g.bottom; y += spacing) {
        const half = g.halfAt(y);
        const fade = Math.sin(((y - g.top) / g.fullLength) * Math.PI); // fade at both ends
        ctx.strokeStyle = `rgba(200, 245, 255, ${0.28 * fade * power})`;
        ctx.beginPath();
        ctx.ellipse(x, y, half * 0.95, half * 0.15, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Dust and specks drifting up toward the ship
    if (!reducedMotion()) {
      for (const s of this.specks) {
        const travel = ((now * s.speed) / g.fullLength + s.offset) % 1; // 0 = ground, 1 = ship
        const y = g.top + g.fullLength * (1 - travel);
        if (y < g.top || y > g.bottom) continue;
        const px = x + s.x * g.halfAt(y) * 0.85;
        const a = 0.55 * Math.sin(travel * Math.PI) * power;
        ctx.fillStyle = `rgba(225, 250, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(px, y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Leading edge while the beam shoots down, and a flash where it lands
    if (this.phase === 'fire') {
      const edge = ctx.createRadialGradient(x, g.bottom, 0, x, g.bottom, g.halfAt(g.bottom) * 1.2);
      edge.addColorStop(0, `rgba(235, 252, 255, ${0.7 * (1 - this.phaseT * 0.5)})`);
      edge.addColorStop(1, `rgba(${BEAM_COLOR}, 0)`);
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.ellipse(x, g.bottom, g.halfAt(g.bottom) * 1.2, g.halfAt(g.bottom) * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Pool of light on the ground (only once the beam reaches it)
    if (g.bottom >= this.groundY - 1) {
      const landed = this.phase === 'lift' ? 1 : this.phase === 'absorb' ? 1 : this.phaseT;
      const pulse = reducedMotion() ? 1 : 0.85 + 0.15 * Math.sin(now / 180);
      const rx = g.groundHalf * 1.6;
      const pool = ctx.createRadialGradient(x, this.groundY, 0, x, this.groundY, rx);
      pool.addColorStop(0, `rgba(${BEAM_COLOR}, ${0.45 * pulse * power * landed})`);
      pool.addColorStop(1, `rgba(${BEAM_COLOR}, 0)`);
      ctx.save();
      ctx.translate(x, this.groundY);
      ctx.scale(1, 0.22); // flatten into an ellipse on the ground
      ctx.translate(-x, -this.groundY);
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(x, this.groundY, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Thrusters: glow builds during the charge, flares when the van is absorbed
  _drawThrusterGlow(ctx) {
    const { phase, phaseT: t, now } = this;
    let level = 0.35;
    if (phase === 'enter') level = 0.35 * t;
    if (phase === 'charge') level = 0.35 + 0.65 * t * (reducedMotion() ? 1 : 0.8 + 0.2 * Math.sin(now / 60));
    if (phase === 'fire' || phase === 'lift') level = 1;
    if (phase === 'absorb') level = 1.6 - t * 0.6;
    if (phase === 'retract' || phase === 'exit') level = 1 - (phase === 'exit' ? t : 0.3 * t);
    const rx = this.width * 0.22;
    const ey = this.emitterY - 6;
    const glow = ctx.createRadialGradient(this.x, ey, 0, this.x, ey, rx);
    glow.addColorStop(0, `rgba(190, 240, 255, ${0.55 * level})`);
    glow.addColorStop(0.4, `rgba(${BEAM_COLOR}, ${0.25 * level})`);
    glow.addColorStop(1, `rgba(${BEAM_COLOR}, 0)`);
    ctx.save();
    ctx.translate(this.x, ey);
    ctx.scale(1, 0.35);
    ctx.translate(-this.x, -ey);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, ey, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSaucer(ctx) {
    if (!this.imageLoaded) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);
    ctx.drawImage(this.image, -this.width / 2, -this.height / 2, this.width, this.height);
    ctx.restore();
  }
}
