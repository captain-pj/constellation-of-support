// announce.js — Tell screen-reader users about changes they can't see.
// Writes to one visually hidden live region (#sr-announcer in index.html);
// screen readers read out whatever text is placed there.

let clearTimer = null;

export function announce(message) {
  const region = document.getElementById('sr-announcer');
  if (!region) return;
  // Clear first so the same message twice in a row is still read out
  region.textContent = '';
  clearTimeout(clearTimer);
  requestAnimationFrame(() => {
    region.textContent = message;
    clearTimer = setTimeout(() => { region.textContent = ''; }, 5000);
  });
}
