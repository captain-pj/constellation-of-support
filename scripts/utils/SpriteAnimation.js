// SpriteAnimation.js — Everything sprite-based tiers (nova, supernova) share:
// frame math, rendering, the click animation, reset, glow, and the "breathing"
// pulse. Tiers call renderSpriteTier() once; supporters.js and Tooltip.js call
// playSprite() / resetSprite() without needing to know which tier it is.

export const NOVA_SPRITE = {
  image: './assets/images/novae/nova_plum.png',
  frameWidth: 462,
  frameHeight: 299,
  framesPerRow: 4,
  totalFrames: 24,
  zoomFactor: 1.5,
  frameDuration: 50, // ms per frame
  sheetWidth: 1851,
  sheetHeight: 1794
};

// Uses the nova sheet until dedicated supernova artwork exists
export const SUPERNOVA_SPRITE = {
  ...NOVA_SPRITE,
  zoomFactor: 2.0,   // more zoomed in for dramatic effect
  frameDuration: 60  // slightly slower for weight
};

/**
 * background-position for a frame, centering the zoomed frame in a round window.
 * @returns {{ x: number, y: number }} pixel offsets
 */
function calculateSpritePosition(elementSize, frameIndex, config) {
  const scale = (elementSize / config.frameWidth) * config.zoomFactor;
  const scaledFrameWidth = config.frameWidth * scale;
  const scaledFrameHeight = config.frameHeight * scale;
  const centerOffsetX = (elementSize - scaledFrameWidth) / 2;
  const centerOffsetY = (elementSize - scaledFrameHeight) / 2;
  const row = Math.floor(frameIndex / config.framesPerRow);
  const col = frameIndex % config.framesPerRow;

  return {
    x: centerOffsetX - (col * scaledFrameWidth),
    y: centerOffsetY - (row * scaledFrameHeight)
  };
}

/** background-size for the whole sheet at the given element size. */
function calculateBackgroundSize(elementSize, config) {
  const scale = (elementSize / config.frameWidth) * config.zoomFactor;
  return {
    width: config.sheetWidth * scale,
    height: config.sheetHeight * scale
  };
}

const showFrame = (element, frameIndex) => {
  const pos = calculateSpritePosition(element._spriteSize, frameIndex, element._sprite);
  element.style.backgroundPosition = `${pos.x}px ${pos.y}px`;
  element.dataset.currentFrame = String(frameIndex);
};

// ── Breathing: a slow organic pulse, one shared loop for all sprite elements ──
const breathing = new Map(); // element -> { phaseOffset, paused }
let breathingLoopId = null;

const startBreathingLoop = () => {
  if (breathingLoopId) return;
  const BREATH_SPEED = (Math.PI * 2) / 2; // one breath every 2 seconds

  const animate = () => {
    const now = performance.now() / 1000;
    breathing.forEach((data, element) => {
      if (data.paused) return;
      const breath = Math.sin(now * BREATH_SPEED + data.phaseOffset);
      element.style.transform = `translate(-50%, -50%) scale(${1 + breath * 0.10})`;
      element.style.opacity = 0.85 + breath * 0.15;
    });
    breathingLoopId = requestAnimationFrame(animate);
  };
  animate();
};

// Stable per-supporter phase so neighbours don't pulse in sync
const phaseFor = (supporter) => {
  const seed = supporter.id
    ? supporter.id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    : Math.random() * 1000;
  let phase = (Math.sin(seed) * 10000) % 1;
  if (phase < 0) phase += 1;
  return phase * Math.PI * 2;
};

/**
 * Style an element as a round window onto a sprite sheet, register it for
 * breathing, and give it activateGlow/deactivateGlow.
 * @param {object} opts.sprite     - sprite config (NOVA_SPRITE, SUPERNOVA_SPRITE)
 * @param {number} opts.size       - element width/height in px
 * @param {string} opts.glowShadow - box-shadow used while hovered/pinned
 */
export function renderSpriteTier(element, supporter, { sprite, size, glowShadow }) {
  element._sprite = sprite;
  element._spriteSize = size;

  const bgSize = calculateBackgroundSize(size, sprite);
  Object.assign(element.style, {
    width: `${size}px`,
    height: `${size}px`,
    backgroundColor: 'transparent',
    backgroundImage: `url('${sprite.image}')`,
    backgroundSize: `${bgSize.width}px ${bgSize.height}px`,
    backgroundRepeat: 'no-repeat',
    imageRendering: 'crisp-edges',
    transformOrigin: 'center center',
    borderRadius: '50%',
    border: 'none',
    boxShadow: 'none',
    overflow: 'hidden',
    animation: 'none'
  });
  showFrame(element, 0);
  element.dataset.isAnimating = 'false';

  breathing.set(element, { phaseOffset: phaseFor(supporter), paused: false });
  startBreathingLoop();

  element.activateGlow = () => {
    breathing.get(element).paused = true;
    element.style.transform = 'translate(-50%, -50%) scale(1.1)';
    element.style.opacity = '1';
    element.style.boxShadow = glowShadow;
  };
  element.deactivateGlow = () => {
    element.style.boxShadow = 'none';
    breathing.get(element).paused = false;
  };
}

/** Is this a sprite-based supporter element? */
export const isSpriteElement = (element) => Boolean(element?._sprite);

/**
 * Play the sprite from frame 1 to the end, then hold the last frame.
 * Can be played again once finished (or after resetSprite).
 */
export function playSprite(element) {
  if (!isSpriteElement(element) || element.dataset.isAnimating === 'true') return;
  clearTimeout(element._spriteTimeoutId);
  element.dataset.isAnimating = 'true';

  const { totalFrames, frameDuration } = element._sprite;
  let frame = 1; // frame 0 is already showing
  const step = () => {
    showFrame(element, frame);
    if (frame >= totalFrames - 1) {
      element.dataset.isAnimating = 'false'; // finished: hold last frame, allow replay
      element._spriteTimeoutId = null;
      return;
    }
    frame++;
    element._spriteTimeoutId = setTimeout(step, frameDuration);
  };
  step();
}

/** Stop any animation and return to frame 0 (called when the tooltip closes). */
export function resetSprite(element) {
  if (!isSpriteElement(element)) return;
  clearTimeout(element._spriteTimeoutId);
  element._spriteTimeoutId = null;
  element.dataset.isAnimating = 'false';
  showFrame(element, 0);
}
