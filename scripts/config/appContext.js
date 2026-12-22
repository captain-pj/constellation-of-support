/**
 * App context — shared references between modules that would otherwise import
 * each other in a circle. Modules import this object and read/write properties.
 *
 * Set in main.js:       vanInstance, canvasUFO, supporterTakeover
 * Set in supporters.js: supporterElements, updatePinnedSupporterState,
 *                       resetNovaAnimation, freezeNovaAnimation, playSpriteAnimation
 * Set in Tooltip.js:    closeTooltip
 * Set in tiers/nova.js: novaBlinkingData, startNovaBlinking
 */
export const appContext = {};
