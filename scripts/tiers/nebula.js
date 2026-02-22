// Nebula tier supporter configuration
import { createGlowFunctions } from '../utils/glowUtils.js';
import { SUPPORTER_CONFIG } from '../config/constants.js';
import { log, warn } from '../utils/logger.js';

export const nebulaTier = {
  name: 'nebula',
  displayName: 'Nebula',
  getColor: (supporter) => {
    // Use the supporter's assigned color, same as stars
    if (supporter && supporter.color) {
      return supporter.color;
    }
    
    // Fallback color (shouldn't be needed anymore)
    return '#4a90e2';
  },
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 1.0, // Medium size for nebula effect (40px)

  // Get unique nebula image for this supporter
  getNebulaImage: (supporter) => {
    // Use enhanced nebula data from database
    if (supporter.nebulaData && supporter.nebulaData.thumbnail_filename) {
      log(`🌟 Nebula ${supporter.id}: Using database image - ${supporter.nebulaData.name}`);
      return supporter.nebulaData.thumbnail_filename;
    }
    
    // Fallback to a default image if something goes wrong
    warn(`⚠️ Nebula ${supporter.id}: No database image found, using fallback`);
    return './assets/images/thumbnails/Cosmic_cloudscape.webp';
  },

  render: (element, supporter) => {
    const color = nebulaTier.getColor(supporter);
    const size = nebulaTier.getSize();
    const nebulaImage = nebulaTier.getNebulaImage(supporter);

    // Create a beautiful nebula effect using CSS
    element.innerHTML = `
      <!-- Nebula glow background (only visible on hover/pinned) -->
      <div class="nebula-glow" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: 1px;
        height: 1px;
        background: transparent;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        transition: all 0.3s ease;
        z-index: -1;
      "></div>

      <!-- Nebula core with image mask -->
      <div class="nebula-core" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        overflow: hidden;
      ">
        <!-- Nebula image as mask -->
        <div class="nebula-image" style="
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: url('${nebulaImage}') center/cover;
          mask: radial-gradient(circle, black 0%, black 60%, transparent 100%);
          -webkit-mask: radial-gradient(circle, black 0%, black 60%, transparent 100%);
          opacity: 0.8;
        "></div>
      </div>
    `;

    // Add the nebula animations if they don't exist
    if (!document.getElementById('nebula-animations')) {
      const style = document.createElement('style');
      style.id = 'nebula-animations';
      style.textContent = `
        @keyframes nebula-pulse {
          0%, 100% {
            opacity: 0.3;
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            opacity: 0.6;
            transform: translate(-50%, -50%) scale(1.1);
          }
        }
      `;
      document.head.appendChild(style);
    }

    // Store the color and glow element for later use
    element.dataset.nebulaColor = color;
    const glowElement = element.querySelector('.nebula-glow');
    
    
    
        // Use shared glow utility functions
    createGlowFunctions(element, color, size, glowElement);
  }
}; 