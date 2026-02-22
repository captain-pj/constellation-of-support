// Background star layers for parallax effect
import { log } from '../utils/logger.js';

export const backgroundStarLayers = [
  { backgroundStars: [], depth: 0.1, name: 'far' },
  { backgroundStars: [], depth: 0.3, name: 'mid' },
  { backgroundStars: [], depth: 0.6, name: 'near' }
];

// Seeded random number generator for consistent star positions
const seededRandom = (seed) => {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
};

/**
 * @param {number} width
 * @param {number} height
 * @param {object} [opts]
 * @param {number} [opts.starsPerLayer=1000] — reduce on mobile for performance
 */
export const generateBackgroundStars = (width, height, opts = {}) => {
  if (backgroundStarLayers[0].backgroundStars.length > 0) {
    return;
  }

  const backgroundStarColors = [
    '#fff4ea', // Yellow (like the Sun)
    '#cad7ff', // White
    '#aabfff', // Blue-white
    '#9bb0ff', // Blue
    '#ffaaaa', // Red
    '#ffd2a1', // Orange
    '#f8f7ff', // Yellow-white
  ];

  backgroundStarLayers.forEach((layer, layerIndex) => {
    layer.backgroundStars = [];

    const starsPerLayer = opts.starsPerLayer ?? 1000;
    const random = seededRandom(42 + layerIndex); // Different seed per layer
    
    for (let i = 0; i < starsPerLayer; i++) {
      let x, y;
      
      if (i < starsPerLayer * 0.3) {
        // 30% of stars in left third, 40% in middle, 30% right
        x = random() * (width / 3);
      } else if (i < starsPerLayer * 0.7) {
        x = (width / 3) + random() * (width / 3);
      } else {
        x = (2 * width / 3) + random() * (width / 3);
      }
      
      y = random() * height;
      
      const backgroundStar = {
        x: x,
        y: y,
        radius: 0.3 + random() * 1.2,
        color: backgroundStarColors[Math.floor(random() * backgroundStarColors.length)],
        twinkle: random() * Math.PI * 2, // Random twinkle phase
      };
      layer.backgroundStars.push(backgroundStar);
    }
  });
  
  log('⭐ Generated', backgroundStarLayers.reduce((total, layer) => total + layer.backgroundStars.length, 0), 'background stars');
};