// Configuration constants shared across modules (single source of truth)

export const CONFIG = {
  // (Tiers — their names, levels and sizes — live in scripts/tiers/.)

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
  }
};

// Shortcuts for modules that only need one section
export const CANVAS_CONFIG = CONFIG.CANVAS;
export const TOOLTIP_CONFIG = CONFIG.TOOLTIP;

// The 15 supporter colors, and their names (comet pictures are named after them:
// comet_skyblue.png, ...). Supporters without a valid color get one from this list.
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

export const SUPPORTER_COLORS = Object.keys(SUPPORTER_COLOR_NAMES);

export const getColorName = (hexColor) => {
  return SUPPORTER_COLOR_NAMES[hexColor?.toLowerCase()] || 'white';
};
