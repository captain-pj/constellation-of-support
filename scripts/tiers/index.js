// Tier renderers — each exports { name, displayName, getColor?, getSize?, render }.
// Tier names and displayNames are defined in config/constants.js (CONFIG.TIERS).
// Import tierConfigs from '../config/constants.js' when you need { name, displayName }.
export { starTier } from './star.js';
export { nebulaTier } from './nebula.js';
export { galaxyTier } from './galaxy.js';
export { novaTier } from './nova.js';
export { supernovaTier } from './supernova.js';
export { cometTier } from './comet.js';
export { ufoTier } from './ufo.js'; 