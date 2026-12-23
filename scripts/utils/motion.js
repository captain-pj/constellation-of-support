// motion.js — One place to ask "has this visitor asked for less motion?"
// Reads the operating system / browser "reduce motion" setting live, so
// flipping it while the page is open takes effect without a reload.

const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export const reducedMotion = () => query.matches;
