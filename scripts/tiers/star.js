// Star tier: a small four-pointed star in the supporter's color.
// Its look is in styles/main.css (.star-core, .star-spike); the color is passed
// in as the --star-color custom property.
import { attachGlow } from '../utils/glow.js';

export const starTier = {
  name: 'star',
  displayName: 'Star',
  level: 1,
  size: 20,

  render(element, supporter) {
    element.style.setProperty('--star-color', supporter.color);
    element.innerHTML = `
      <div class="glow-layer"></div>
      <div class="star-core"></div>
      <div class="star-spike spike-top"></div>
      <div class="star-spike spike-bottom"></div>
      <div class="star-spike spike-left"></div>
      <div class="star-spike spike-right"></div>
    `;
    // The glow is a bit wider than the star's 20px box, to reach past its points
    attachGlow(element, element.querySelector('.glow-layer'), supporter.color, { size: 30 });
  }
};
