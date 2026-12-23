// Supernova tier: an exploding star (sprite sheet, utils/SpriteAnimation.js).
// Clicking it sets off a whole-sky event (scene/SupernovaEvent.js), then the
// full-screen thank-you takeover.
import { appContext } from '../config/appContext.js';
import { escapeHtml, safeUrl } from '../utils/sanitize.js';
import { renderSpriteTier, resetSprite, SUPERNOVA_SPRITE } from '../utils/SpriteAnimation.js';
import { triggerSupernova, endSupernova, TIMING } from '../scene/SupernovaEvent.js';

export const supernovaTier = {
  name: 'supernova',
  displayName: 'Supernova',
  level: 6,
  size: 120,

  render(element, supporter) {
    renderSpriteTier(element, supporter, {
      sprite: SUPERNOVA_SPRITE,
      size: supernovaTier.size,
      glowShadow: 'none' // the remnant nebula provides the glow (see SupernovaEvent.js)
    });
  },

  onPin(element, supporter) {
    triggerSupernova(element, supporter, supporter.x, parseFloat(element.dataset.adjustedY));

    // Thank-you takeover once the explosion has had time to play, unless the
    // visitor closed it or clicked elsewhere in the meantime
    setTimeout(() => {
      const takeover = appContext.supporterTakeover;
      if (!element.classList.contains('pinned') || !takeover || takeover.isCurrentlyActive()) return;
      takeover.show({
        name: supporter.backer?.name || 'Anonymous Supporter',
        color: supporter.color,
        transmission: supporter.backer?.transmission || ''
      });
    }, TIMING.TAKEOVER_AT);
  },

  // Back to the first frame, and let the remnant fade out
  onUnpin(element) {
    resetSprite(element);
    endSupernova(element);
  },

  // The supporter's uploaded art: shown inline if it's an image, linked otherwise
  tooltip(supporter) {
    const artUrl = safeUrl(supporter.backer?.art_url);
    if (!artUrl) return '';
    const isImage = /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(artUrl);
    return `
        <br><br>
        <strong class="object-name">A seed for the universe</strong><br>
        ${isImage
          ? `<a href="${artUrl}" target="_blank" rel="noopener noreferrer"><img src="${artUrl}" alt="Artwork by ${escapeHtml(supporter.backer?.name || 'this supporter')}" class="supernova-art" /></a>`
          : `<a href="${artUrl}" target="_blank" rel="noopener noreferrer" class="supernova-link">Open the work →</a>`}
      `;
  }
};
