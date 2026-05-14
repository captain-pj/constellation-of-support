// supernova.js — Sprite-based supernova tier (parallels nova but bigger/brighter)
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { appContext } from '../config/appContext.js';
import { log } from '../utils/logger.js';
import { calculateBackgroundSize, calculateSpritePosition, SUPERNOVA_SPRITE } from '../utils/SpriteAnimation.js';
import {
  createBreathingMap,
  initializeBreathing,
  startBreathingLoop,
  createSpriteGlowFunctions
} from './nova.js';

// ── Supernova breathing data (registered in shared loop with nova) ───
const supernovaBlinkingData = createBreathingMap();

// Expose for supporters.js resetSpriteAnimation
appContext.supernovaBlinkingData = supernovaBlinkingData;

export const supernovaTier = {
  name: 'supernova',
  displayName: 'Supernova',
  getColor: (supporter) => supporter?.color || '#ffffff',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 4, // 120px — larger than nova (90px)
  render: (element, supporter) => {
    const size = supernovaTier.getSize();
    const color = supernovaTier.getColor(supporter);

    log(`🌟 Rendering supernova supporter: ${supporter.id} with color ${color}`);

    // Supernova appears as circular window showing sprite animation
    // (uses nova_plum.png as placeholder until supernova artwork is provided)
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.backgroundColor = 'transparent';
    element.style.backgroundImage = `url('./assets/images/novae/nova_plum.png')`;

    // Scale sprite sheet using shared utility
    const bgSize = calculateBackgroundSize(size, SUPERNOVA_SPRITE);
    element.style.backgroundSize = `${bgSize.width}px ${bgSize.height}px`;

    // Center the zoomed frame in the circular window
    const pos = calculateSpritePosition(size, 0, SUPERNOVA_SPRITE);
    element.style.backgroundPosition = `${pos.x}px ${pos.y}px`;

    element.style.transformOrigin = 'center center';
    element.style.backgroundRepeat = 'no-repeat';
    element.style.imageRendering = 'crisp-edges';
    element.style.borderRadius = '50%';
    element.style.border = 'none';
    element.style.boxShadow = 'none';
    element.style.overflow = 'hidden';

    // Initialize organic breathing (shared loop with nova)
    element.style.animation = 'none';
    initializeBreathing(supernovaBlinkingData, element, supporter);

    // Store sprite animation state
    element.dataset.currentFrame = '0';
    element.dataset.isAnimating = 'false';
    element.dataset.spriteTier = 'supernova'; // Tag for generic handlers

    // Create glow functions — brighter than nova
    createSpriteGlowFunctions(element, color, supernovaBlinkingData);

    // Override glow for extra intensity (supernova is more dramatic)
    const baseActivate = element.activateGlow;
    element.activateGlow = () => {
      baseActivate();
      element.style.boxShadow = `0 0 30px ${color}, 0 0 60px ${color}80, 0 0 90px ${color}40`;
    };

    // Click triggers sprite animation + full-screen takeover
    element.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Play sprite animation if not already playing
      if (element.dataset.isAnimating !== 'true' && appContext.playSpriteAnimation) {
        appContext.playSpriteAnimation(element, SUPERNOVA_SPRITE);
      }

      // Trigger full-screen takeover
      if (appContext.supporterTakeover && !appContext.supporterTakeover.isCurrentlyActive()) {
        const displayName = supporter.backer?.name || supporter.id || 'Anonymous Supporter';
        log(`🌟 Supernova clicked: ${displayName}`);
        appContext.supporterTakeover.show({
          name: displayName,
          color: color,
          transmission: supporter.backer?.transmission || ''
        });
      }
    });
  }
};
