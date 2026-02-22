/**
 * Logger — gated by CONFIG.DEBUG so log/warn can be turned off for production.
 * Import and use instead of console.*; error() always forwards to console.error.
 */
import { CONFIG } from '../config/constants.js';

const debug = () => CONFIG.DEBUG === true;

export const log = (...args) => {
  if (debug()) console.log(...args);
};

export const warn = (...args) => {
  if (debug()) console.warn(...args);
};

export const error = (...args) => {
  console.error(...args);
};
