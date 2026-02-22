// nova.js - Nova tier implementation with shared breathing system
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { appContext } from '../config/appContext.js';
import { calculateBackgroundSize, calculateSpritePosition, NOVA_SPRITE } from '../utils/SpriteAnimation.js';

// ── Shared organic breathing system (used by nova + supernova) ──────
// Each tier has its own data Map, but they share a single RAF loop.

const breathingMaps = []; // All registered breathing data Maps
let breathingLoop;

/**
 * Create a new breathing data Map for a tier and register it in the shared loop.
 * Returns the Map.
 */
export const createBreathingMap = () => {
  const map = new Map();
  breathingMaps.push(map);
  return map;
};

/**
 * Initialize breathing for a single element.
 * @param {Map} dataMap - The tier's breathing data Map
 * @param {HTMLElement} element
 * @param {object} supporter
 */
export const initializeBreathing = (dataMap, element, supporter) => {
  const seed = supporter.id
    ? supporter.id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    : Math.random() * 1000;
  let phaseOffset = ((Math.sin(seed) * 10000) % 1);
  if (phaseOffset < 0) phaseOffset += 1;

  dataMap.set(element, {
    phaseOffset: phaseOffset * Math.PI * 2,
    isHovered: false,
    originalAnimation: element.style.animation
  });
};

/**
 * Start the shared breathing RAF loop (idempotent — safe to call multiple times).
 */
export const startBreathingLoop = () => {
  if (breathingLoop) return;

  const animate = () => {
    const now = performance.now() / 1000;
    const breathPeriod = 2;
    const breathSpeed = (Math.PI * 2) / breathPeriod;

    breathingMaps.forEach((dataMap) => {
      dataMap.forEach((data, element) => {
        if (data.isHovered) return;

        const t = now * breathSpeed + data.phaseOffset;
        const breath = Math.sin(t);

        const scale = 1 + breath * 0.10;
        const opacity = 0.85 + breath * 0.15;

        element.style.transform = `translate(-50%, -50%) scale(${scale})`;
        element.style.opacity = opacity;
      });
    });

    breathingLoop = requestAnimationFrame(animate);
  };
  animate();
};

// ── Nova-specific blinking data ──────────────────────────────────────
const novaBlinkingData = createBreathingMap();

// ── Sprite-aware glow for nova/supernova ────────────────────────────
export const createSpriteGlowFunctions = (element, color, dataMap) => {
  element.activateGlow = () => {
    const data = dataMap.get(element);
    if (data) data.isHovered = true;
    element.style.transform = 'translate(-50%, -50%) scale(1.1)';
    element.style.opacity = '1';
    element.style.boxShadow = `0 0 20px ${color}, 0 0 40px ${color}80`;
  };

  element.deactivateGlow = () => {
    element.style.boxShadow = 'none';
    const data = dataMap.get(element);
    if (data) data.isHovered = false;
  };
};

// ── Nova tier ────────────────────────────────────────────────────────
export const novaTier = {
  name: 'nova',
  displayName: 'Nova',
  getColor: (supporter) => supporter?.color || '#ffffff',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 3,
  render: (element, supporter) => {
    const size = novaTier.getSize();
    const color = novaTier.getColor(supporter);

    // Nova appears as circular window showing sprite animation
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.backgroundColor = 'transparent';
    element.style.backgroundImage = `url('./assets/images/novae/nova_plum.png')`;

    // Scale sprite sheet using shared utility
    const bgSize = calculateBackgroundSize(size, NOVA_SPRITE);
    element.style.backgroundSize = `${bgSize.width}px ${bgSize.height}px`;

    // Center the zoomed frame in the circular window
    const pos = calculateSpritePosition(size, 0, NOVA_SPRITE);
    element.style.backgroundPosition = `${pos.x}px ${pos.y}px`;

    element.style.transformOrigin = 'center center';
    element.style.backgroundRepeat = 'no-repeat';
    element.style.imageRendering = 'crisp-edges';
    element.style.borderRadius = '50%';
    element.style.border = 'none';
    element.style.boxShadow = 'none';
    element.style.overflow = 'hidden';

    // Initialize organic breathing
    element.style.animation = 'none';
    initializeBreathing(novaBlinkingData, element, supporter);

    // Store sprite animation state
    element.dataset.currentFrame = '0';
    element.dataset.isAnimating = 'false';

    // Create glow functions that interact with breathing
    createSpriteGlowFunctions(element, color, novaBlinkingData);
  }
};

// ── Expose via appContext for supporters.js and Tooltip ──────────────
appContext.initializeNovaBlinking = (element, supporter) => initializeBreathing(novaBlinkingData, element, supporter);
appContext.startNovaBlinking = startBreathingLoop;
appContext.novaBlinkingData = novaBlinkingData;
