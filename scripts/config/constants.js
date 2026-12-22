// Configuration constants shared across modules (single source of truth)

export const CONFIG = {
  // Tier hierarchy: Seed & Spark donation levels, low → high.
  // Each tier should be slightly more enticing (more interactivity, animation, complexity).
  TIERS: {
    ORDER: ['star', 'nebula', 'galaxy', 'comet', 'nova', 'supernova', 'ufo'],
    star: { level: 1, displayName: 'Star' },
    nebula: { level: 2, displayName: 'Nebula' },
    galaxy: { level: 3, displayName: 'Galaxy' },
    comet: { level: 4, displayName: 'Comet' },
    nova: { level: 5, displayName: 'Nova' },
    supernova: { level: 6, displayName: 'Supernova' },
    ufo: { level: 7, displayName: 'UFO' }
  },

  // World (scrollable sky) size and layout
  CANVAS: {
    WIDTH: 5000,
    HEIGHT: 2000,
    DESERT_START_Y: 1800,
    SKY_AREA_HEIGHT: 2000,
    SKY_UPPER_BOUND: 0.8,
    SKY_LOWER_BOUND: 0.1
  },

  // Tooltip placement
  TOOLTIP: {
    OFFSET_X: 75,         // horizontal offset from supporter
    OFFSET_Y: 70,         // vertical offset from supporter
    MAX_WIDTH: 250        // tooltip width
  },

  // Supporter sizing
  SUPPORTER: {
    DEFAULT_SIZE: 30      // default size in pixels
  }
};

// Derived from CONFIG.TIERS — single source of truth for tier names/displayNames.
// Use for lookups that need { name, displayName } (e.g. CSS class name).
export const tierConfigs = Object.fromEntries(
  CONFIG.TIERS.ORDER.map((k) => [k, { name: k, displayName: CONFIG.TIERS[k].displayName }])
);

// Shortcuts for modules that only need one section
export const CANVAS_CONFIG = CONFIG.CANVAS;
export const TOOLTIP_CONFIG = CONFIG.TOOLTIP;
export const SUPPORTER_CONFIG = CONFIG.SUPPORTER;

// Supporter color name mapping (moved here to break circular import comet↔supporters)
const SUPPORTER_COLOR_NAMES = {
  '#ffffff': 'white',
  '#87ceeb': 'skyblue',
  '#ffd700': 'gold',
  '#ffa500': 'orange',
  '#ff6347': 'tomato',
  '#98fb98': 'palegreen',
  '#dda0dd': 'plum',
  '#f0e68c': 'khaki',
  '#ff69b4': 'hotpink',
  '#00ced1': 'darkturquoise',
  '#ff1493': 'deeppink',
  '#00ff7f': 'springgreen',
  '#ff4500': 'orangered',
  '#9370db': 'mediumpurple',
  '#20b2aa': 'lightseagreen'
};

export const getColorName = (hexColor) => {
  return SUPPORTER_COLOR_NAMES[hexColor?.toLowerCase()] || 'white';
};
