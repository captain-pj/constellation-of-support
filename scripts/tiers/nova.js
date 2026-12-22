// nova.js — Nova tier: a round window onto the explosion sprite sheet.
// Rendering, breathing, glow and the click animation live in SpriteAnimation.js.
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { renderSpriteTier, NOVA_SPRITE } from '../utils/SpriteAnimation.js';

export const novaTier = {
  name: 'nova',
  displayName: 'Nova',
  getColor: (supporter) => supporter?.color || '#ffffff',
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 3, // 90px
  render: (element, supporter) => {
    const color = novaTier.getColor(supporter);
    renderSpriteTier(element, supporter, {
      sprite: NOVA_SPRITE,
      size: novaTier.getSize(),
      glowShadow: `0 0 20px ${color}, 0 0 40px ${color}80`
    });
  }
};
