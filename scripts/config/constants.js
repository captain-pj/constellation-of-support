// Configuration constants for the constellation-of-support project
// This file centralizes all configuration values that might be used across multiple modules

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

  // Canvas and rendering configuration
  CANVAS: {
    WIDTH: 5000,
    HEIGHT: 2000,
    DESERT_START_Y: 1800,
    SKY_AREA_HEIGHT: 2000,
    SKY_UPPER_BOUND: 0.8,
    SKY_LOWER_BOUND: 0.1
  },
  
  // Comet movement configuration
  COMET: {
    UPDATE_INTERVAL: 16, // ms (60fps)
    MOVE_AMOUNT: 2.0,    // pixels per frame (increased for faster movement)
    WRAP_OFFSET: 50,      // pixels from edge for wrapping
    VELOCITY_X_RANGE: { MIN: 0.6, MAX: 2.4 },
    VELOCITY_Y_RANGE: { MIN: -0.3, MAX: 0.3 },
    WISH_MAX_LENGTH: 140,
    DEFAULT_WISH: 'A wish for the journey.'
  },
  
  // Tooltip configuration
  TOOLTIP: {
    OFFSET_X: 75,         // horizontal offset from supporter
    OFFSET_Y: 70,         // vertical offset from supporter
    MAX_WIDTH: 250,       // maximum tooltip width
    MIN_WIDTH: 250        // minimum tooltip width
  },
  
  // Supporter positioning and sizing
  SUPPORTER: {
    DEFAULT_SIZE: 30,     // default size in pixels
    GLOW_INTENSITY: 0.4,  // glow opacity (0.0 to 1.0)
    HOVER_SCALE: 5      // scale factor on hover
  },
  
  // Animation timing
  ANIMATION: {
    FADE_DURATION: 300,   // ms for fade transitions
    GLOW_DURATION: 200,   // ms for glow transitions
    ROTATION_DURATION: 20000 // ms for full rotation cycle
  },
  
  // Database configuration
  DATABASE: {
    CACHE_DURATION: 300000, // 5 minutes in ms
    RETRY_ATTEMPTS: 3,
    TIMEOUT: 10000          // 10 seconds
  },
  
  // Performance settings
  PERFORMANCE: {
    MAX_FPS: 60,
    BATCH_SIZE: 100,       // number of elements to process per frame
    DEBOUNCE_DELAY: 16     // ms for input debouncing
  },

  // Debug: set false for production to quiet log/warn (errors still fire)
  DEBUG: true
};

// Individual exports for specific use cases
export const TIERS_CONFIG = CONFIG.TIERS;

// Derived from CONFIG.TIERS — single source of truth for tier names/displayNames.
// Use for lookups that need { name, displayName } (e.g. CSS class name).
export const tierConfigs = Object.fromEntries(
  CONFIG.TIERS.ORDER.map((k) => [k, { name: k, displayName: CONFIG.TIERS[k].displayName }])
);

export const CANVAS_CONFIG = CONFIG.CANVAS;
export const COMET_CONFIG = CONFIG.COMET;
export const TOOLTIP_CONFIG = CONFIG.TOOLTIP;
export const SUPPORTER_CONFIG = CONFIG.SUPPORTER;
export const ANIMATION_CONFIG = CONFIG.ANIMATION;
export const DATABASE_CONFIG = CONFIG.DATABASE;
export const PERFORMANCE_CONFIG = CONFIG.PERFORMANCE;

// Supporter color name mapping (moved here to break circular import comet↔supporters)
export const SUPPORTER_COLOR_NAMES = {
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

// Legacy support - export the main object as default
export default CONFIG; 