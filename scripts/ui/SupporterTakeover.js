// Full-screen supporter takeover for premium tiers
import { log } from '../utils/logger.js';
import { announce } from './announce.js';

export class SupporterTakeover {
  constructor() {
    this.takeover = document.getElementById('supporter-takeover');
    this.title = document.getElementById('takeover-title');
    this.subtitle = document.getElementById('takeover-subtitle');
    this.transmission = document.getElementById('takeover-transmission');
    this.transmissionFrom = document.getElementById('takeover-transmission-from');
    this.transmissionBlock = document.getElementById('takeover-transmission-block');
    this.isActive = false;
    this.onHideCallback = null;
  }

  /**
   * Show the full-screen takeover for a supporter.
   * Layout depends on whether the supporter has a transmission:
   *   With transmission:
   *     "Incoming transmission from {name}:"
   *     "{transmission}"
   *     "Thank you!"
   *     "Your support takes us to the stars!"
   *   Without transmission:
   *     "Thank you, {name}!"
   *     "Your support takes us to the stars!"
   *
   * @param {Object} supporter - The supporter data
   * @param {string} supporter.name - Supporter's name
   * @param {string} supporter.color - Supporter's color
   * @param {string} [supporter.transmission] - Optional message from the supporter
   * @param {Function} [supporter.onHide] - Optional callback invoked when the takeover finishes hiding
   */
  show(supporter) {
    if (this.isActive) return; // Prevent multiple takeovers

    log(`🌟 Starting takeover for ${supporter.name} with color ${supporter.color}`);

    this.isActive = true;
    this.onHideCallback = typeof supporter.onHide === 'function' ? supporter.onHide : null;

    // Set the background color to supporter's color
    this.takeover.style.backgroundColor = supporter.color;

    const msg = (supporter.transmission || '').trim();

    if (msg) {
      // Transmission layout: header at top, generic thanks at bottom
      if (this.transmissionFrom) this.transmissionFrom.textContent = `Incoming transmission from ${supporter.name}:`;
      if (this.transmission) this.transmission.textContent = `“${msg}”`;
      if (this.transmissionBlock) this.transmissionBlock.classList.remove('hidden');
      this.title.textContent = `Thank you!`;
      this.subtitle.textContent = 'Your support takes us to the stars!';
    } else {
      // No-transmission fallback: original layout
      if (this.transmissionBlock) this.transmissionBlock.classList.add('hidden');
      if (this.transmissionFrom) this.transmissionFrom.textContent = '';
      if (this.transmission) this.transmission.textContent = '';
      this.title.textContent = `Thank you, ${supporter.name}!`;
      this.subtitle.textContent = 'Your support takes us to the stars!';
    }

    // Show the takeover, and read it out for screen-reader users
    this.takeover.classList.remove('hidden');
    announce(msg
      ? `Incoming transmission from ${supporter.name}: ${msg}. Thank you!`
      : `Thank you, ${supporter.name}! Your support takes us to the stars!`);

    // Hide after 5 seconds (or longer if there's a transmission to read)
    const displayMs = (msg && msg.length > 80) ? 7000 : 5000;
    setTimeout(() => {
      this.hide();
    }, displayMs);
  }

  /**
   * Hide the takeover
   */
  hide() {
    log('🌟 Hiding supporter takeover');

    this.takeover.classList.add('hidden');

    // Reset state after transition completes
    setTimeout(() => {
      this.isActive = false;
      this.takeover.style.backgroundColor = '';
      // Fire the on-hide callback (used e.g. to freeze a UFO and pin its tooltip)
      if (typeof this.onHideCallback === 'function') {
        try { this.onHideCallback(); } catch (e) { /* swallow */ }
        this.onHideCallback = null;
      }
    }, 500); // Match CSS transition duration
  }

  /**
   * Check if takeover is currently active
   * @returns {boolean}
   */
  isCurrentlyActive() {
    return this.isActive;
  }
}

// Create and export a global instance
export const supporterTakeover = new SupporterTakeover();
