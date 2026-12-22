/**
 * App context — shared references between modules that would otherwise import
 * each other in a circle. Modules import this object and read/write properties.
 *
 * Set in main.js:       vanInstance, canvasUFO, supporterTakeover
 * Set in supporters.js: supporterElements, updatePinnedSupporterState
 * Set in Tooltip.js:    closeTooltip
 */
export const appContext = {};
