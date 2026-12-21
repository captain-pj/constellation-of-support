/**
 * Logger — log/warn only print on a local dev server, so visitors to the live
 * site don't pay for debug output. error() always reaches the console.
 */
const isLocalDev = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

export const log = (...args) => {
  if (isLocalDev) console.log(...args);
};

export const warn = (...args) => {
  if (isLocalDev) console.warn(...args);
};

export const error = (...args) => {
  console.error(...args);
};
