/**
 * App context — shared refs used across modules instead of window.*
 * Modules import this and read/write properties. No globals required.
 *
 * Set by index: vanInstance, canvasUFO, supporterTakeover, testAbduction
 * Set by supporters: supporterElements, updatePinnedSupporterState, resetNovaAnimation, playNovaAnimation, closeTooltip
 * Set by Tooltip: closeTooltip (and uses supporterElements, updatePinnedSupporterState, resetNovaAnimation)
 * Set by nova: novaBlinkingData, startNovaBlinking, initializeNovaBlinking
 * Set by Search: search (optional, for debugging)
 */
export const appContext = {};
