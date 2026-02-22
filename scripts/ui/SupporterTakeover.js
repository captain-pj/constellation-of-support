// Full-screen supporter takeover for premium tiers
import { log } from '../utils/logger.js';

export class SupporterTakeover {
  constructor() {
    this.takeover = document.getElementById('supporter-takeover');
    this.title = document.getElementById('takeover-title');
    this.subtitle = document.getElementById('takeover-subtitle');
    this.isActive = false;
  }

  /**
   * Show the full-screen takeover for a supporter
   * @param {Object} supporter - The supporter data
   * @param {string} supporter.name - Supporter's name
   * @param {string} supporter.color - Supporter's color
   */
  show(supporter) {
    if (this.isActive) return; // Prevent multiple takeovers

    log(`🌟 Starting takeover for ${supporter.name} with color ${supporter.color}`);
    
    this.isActive = true;

    // Set the background color to supporter's color
    this.takeover.style.backgroundColor = supporter.color;

    // Update the text with supporter's name
    this.title.textContent = `Thank you, ${supporter.name}!`;
    this.subtitle.textContent = 'Your support takes us to the stars!';

    // Show the takeover
    this.takeover.classList.remove('hidden');

    // Hide after 5 seconds
    setTimeout(() => {
      this.hide();
    }, 5000);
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
