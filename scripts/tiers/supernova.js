// supernova.js — Supernova tier: bigger, brighter sprite plus a full-screen takeover.
// Rendering, breathing, glow and the click animation live in SpriteAnimation.js.
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { appContext } from '../config/appContext.js';
import { log } from '../utils/logger.js';
import { renderSpriteTier, SUPERNOVA_SPRITE } from '../utils/SpriteAnimation.js';
import { TIMING } from '../scene/SupernovaEvent.js';

export const supernovaTier = {
  name: 'supernova',
  displayName: 'Supernova',
  getColor: (supporter) => supporter?.color || '#ffffff',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 4, // 120px — larger than nova (90px)
  render: (element, supporter) => {
    const color = supernovaTier.getColor(supporter);
    renderSpriteTier(element, supporter, {
      sprite: SUPERNOVA_SPRITE,
      size: supernovaTier.getSize(),
      glowShadow: 'none' // the remnant nebula provides the glow (see SupernovaEvent.js)
    });

    // Click also brings up the full-screen takeover, after the explosion has
    // had time to play (the event itself and the tooltip are handled by the
    // shared supporter click handler and scene/SupernovaEvent.js)
    element.addEventListener('click', (e) => {
      e.preventDefault();

      setTimeout(() => {
        // Skip if the supernova was unpinned meanwhile (this click closed it,
        // or the visitor clicked elsewhere during the explosion)
        if (!element.classList.contains('pinned')) return;
        if (appContext.supporterTakeover && !appContext.supporterTakeover.isCurrentlyActive()) {
          const displayName = supporter.backer?.name || supporter.id || 'Anonymous Supporter';
          log(`🌟 Supernova takeover: ${displayName}`);
          appContext.supporterTakeover.show({
            name: displayName,
            color: color,
            transmission: supporter.backer?.transmission || ''
          });
        }
      }, TIMING.TAKEOVER_AT);
    });
  }
};
