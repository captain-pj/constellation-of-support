// cometMovement.js — Comets drift slowly in straight lines across the sky,
// head first, wrapping around at the edges. Paused while a comet is pinned.
// Used by the comet tier (tiers/comet.js) as its `movement`.
import { CONFIG } from '../config/constants.js';

const comets = new Map(); // supporter id → { x, y, velocityX, velocityY, rotation }
let lastUpdateTime = Date.now();

// Keep comets in the sky: below the navbar, above the desert
const Y_MIN = 170;
const Y_MAX = CONFIG.CANVAS.DESERT_START_Y - 200;
const EDGE = 50;   // keep this far from the edges so the tail never pokes out
const SPEED = 15;  // px per second, before each comet's own speed factor

// Seed from the id, so each comet's path is the same on every visit
const seedFor = (supporter) =>
  supporter.id.toString().split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Point the comet's head along its path (the head is on the left in the PNG)
const pointAlongPath = (element, comet) => {
  const image = element.querySelector('.comet-image');
  if (image) image.style.transform = `translate(-50%, -50%) rotate(${comet.rotation}deg)`;
};

const place = (element, x, y) => {
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
  element.dataset.adjustedY = y;
};

export function initialize(supporter, element, startY) {
  const seed1 = seedFor(supporter);
  const seed2 = supporter.x * 37 + startY * 73;
  const seed3 = (seed1 * 17 + seed2 * 23) % 10000;

  // Any direction, mostly sideways (vertical speed is scaled down)
  const angle = ((seed3 % 360) * Math.PI) / 180;
  const speedFactor = 0.5 + ((seed1 % 100) / 100) * 0.8; // 0.5x to 1.3x
  const velocityX = Math.cos(angle) * speedFactor;
  const velocityY = Math.sin(angle) * speedFactor * 0.3;

  // Start near the supporter's own position, nudged a little
  const x = clamp(supporter.x + ((seed2 % 200) - 100), EDGE, CONFIG.CANVAS.WIDTH - EDGE);
  const y = clamp(startY + ((seed3 % 100) - 50), Y_MIN + EDGE, Y_MAX - EDGE);

  const rotation = (Math.atan2(velocityY, velocityX) * 180) / Math.PI + 180;
  const comet = { x, y, velocityX, velocityY, rotation };
  comets.set(supporter.id, comet);

  place(element, x, y);
  pointAlongPath(element, comet);
}

// Called every frame from main.js (via supporters.js)
export function update(supporterElements, pinnedSupporter) {
  const now = Date.now();
  const deltaTime = now - lastUpdateTime;
  if (deltaTime < 16) return; // ~60 updates a second at most
  lastUpdateTime = now;

  const step = SPEED * (deltaTime / 1000);

  comets.forEach((comet, id) => {
    const element = supporterElements.get(id);
    if (!element) return;

    if (pinnedSupporter?.id === id) return; // a pinned comet holds still

    comet.x += comet.velocityX * step;
    comet.y += comet.velocityY * step;

    // Wrap around at the edges of the sky
    if (comet.x > CONFIG.CANVAS.WIDTH - EDGE) comet.x = EDGE;
    else if (comet.x < EDGE) comet.x = CONFIG.CANVAS.WIDTH - EDGE;
    if (comet.y > Y_MAX - EDGE) comet.y = Y_MIN + EDGE;
    else if (comet.y < Y_MIN + EDGE) comet.y = Y_MAX - EDGE;

    // No transition while moving, so the position updates instantly
    element.style.transition = 'none';
    place(element, comet.x, comet.y);
    requestAnimationFrame(() => { element.style.transition = ''; });
  });
}

export const cometMovement = { initialize, update };
