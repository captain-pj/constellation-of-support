// Star tier supporter configuration
import { createGlowFunctions } from '../utils/glowUtils.js';

export const starTier = {
  name: 'star',
  displayName: 'Star',
  getColor: (supporter) => {
    return supporter?.color || '#ffffff';
  },
  getSize: () => 20, // Increased size for better visibility
  render: (element, supporter) => {
    const size = starTier.getSize();
    const color = starTier.getColor(supporter);
    
    // Clear any existing styles and ensure transparency
    element.style.backgroundColor = 'transparent';
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.borderRadius = '0';
    element.style.overflow = 'visible';
    element.style.border = 'none';
    element.style.boxShadow = 'none';
    
    // Shared styles for common properties
    const sharedSpikeStyles = {
      position: 'absolute',
      width: `${size * 0.6}px`,
      height: `${size * 0.6}px`,
      background: color,
      filter: 'saturate(0.2) brightness(1.2)',
      boxShadow: `0 0 ${size * 0.4}px ${color}`
    };
    
    const centerTransform = 'translate(-50%, -50%)';
    
    // Create the four-pointed star using CSS
    element.innerHTML = `
      <!-- Glow element that appears on hover -->
      <div class="star-glow" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: 1px;
        height: 1px;
        background: transparent;
        border-radius: 50%;
        transform: ${centerTransform};
        transition: all 0.3s ease;
        z-index: -1;
      "></div>
      
      <!-- Star core (bright center) -->
      <div class="star-core" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: ${size * 0.3}px;
        height: ${size * 0.3}px;
        background: ${color};
        border-radius: 50%;
        filter: saturate(0.5) brightness(1.1);
        transform: translate(-50%, -50%);
        box-shadow: 0 0 ${size * 0.4}px ${color};
      "></div>
      
      <!-- Top spike -->
      <div class="star-spike spike-top" style="
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        clip-path: polygon(50% 0%, 60% 100%, 40% 100%);
        ${Object.entries(sharedSpikeStyles).map(([key, value]) => `${key}: ${value}`).join('; ')}
      "></div>
      
      <!-- Bottom spike -->
      <div class="star-spike spike-bottom" style="
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        clip-path: polygon(50% 100%, 60% 0%, 40% 0%);
        ${Object.entries(sharedSpikeStyles).map(([key, value]) => `${key}: ${value}`).join('; ')}
      "></div>
      
      <!-- Left spike -->
      <div class="star-spike spike-left" style="
        top: 50%;
        left: 0;
        transform: translateY(-50%);
        clip-path: polygon(0% 50%, 100% 60%, 100% 40%);
        ${Object.entries(sharedSpikeStyles).map(([key, value]) => `${key}: ${value}`).join('; ')}
      "></div>
      
      <!-- Right spike -->
      <div class="star-spike spike-right" style="
        top: 50%;
        right: 0;
        transform: translateY(-50%);
        clip-path: polygon(100% 50%, 0% 60%, 0% 40%);
        ${Object.entries(sharedSpikeStyles).map(([key, value]) => `${key}: ${value}`).join('; ')}
      "></div>
    `;
    
    // Store the color and glow element for later use
    element.dataset.starColor = color;
    const glowElement = element.querySelector('.star-glow');
    
    // Use shared glow utility functions
    createGlowFunctions(element, color, 30, glowElement); // 30 is the star size
  }
}; 