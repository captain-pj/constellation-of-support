// SpriteAnimation.js — Shared sprite geometry and animation utilities.
// Used by nova, supernova, and any future sprite-based tiers.

/**
 * Sprite configuration object.
 * Each sprite-based tier defines one of these in constants.js.
 */
export const NOVA_SPRITE = {
  frameWidth: 462,
  frameHeight: 299,
  framesPerRow: 4,
  totalFrames: 24,
  zoomFactor: 1.5,
  frameDuration: 50, // ms per frame
  sheetWidth: 1851,
  sheetHeight: 1794
};

// Placeholder — dimensions TBD when artwork is provided.
// Uses nova sheet as fallback until then.
export const SUPERNOVA_SPRITE = {
  frameWidth: 462,
  frameHeight: 299,
  framesPerRow: 4,
  totalFrames: 24,
  zoomFactor: 2.0,       // More zoomed in for dramatic effect
  frameDuration: 60,     // Slightly slower for weight
  sheetWidth: 1851,
  sheetHeight: 1794
};

/**
 * Calculate background-position for a given frame index within a sprite sheet.
 * Returns { x, y } pixel offsets for CSS backgroundPosition.
 *
 * @param {number} elementSize - Width/height of the circular display element (px)
 * @param {number} frameIndex - 0-based frame number
 * @param {object} config     - Sprite config (NOVA_SPRITE, SUPERNOVA_SPRITE, etc.)
 * @returns {{ x: number, y: number }}
 */
export function calculateSpritePosition(elementSize, frameIndex, config) {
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

/**
 * Calculate the CSS backgroundSize for a sprite sheet at the given element size.
 *
 * @param {number} elementSize - Width/height of the circular display element (px)
 * @param {object} config      - Sprite config
 * @returns {{ width: number, height: number }}
 */
export function calculateBackgroundSize(elementSize, config) {
  const scale = (elementSize / config.frameWidth) * config.zoomFactor;
  return {
    width: config.sheetWidth * scale,
    height: config.sheetHeight * scale
  };
}
