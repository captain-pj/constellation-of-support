// Simple comet movement - just a dot moving from 0 to 5000 at 2px per second
import { SUPPORTER_CONFIG, CONFIG, getColorName } from '../config/constants.js';
import { createCometGlowFunctions } from '../utils/glowUtils.js';
import { log } from '../utils/logger.js';

// Individual comet movement data
let cometMovementData = new Map(); // Store movement data for each comet
let lastUpdateTime = Date.now(); // Initialize to current time

// Comet Y boundaries - constrain to sky area only
const COMET_Y_MIN = 170; // Below navbar so comets stay clickable/hoverable
const COMET_Y_MAX = CONFIG.CANVAS.DESERT_START_Y - 200; // 200px above desert floor (1600px)

// Helper function to convert hex color to hue rotation for CSS filters
function getHueRotationFromColor(hexColor) {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  
  // Convert hex to RGB
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;
  
  // Convert RGB to HSL to get hue
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  
  if (max !== min) {
    const d = max - min;
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  
  // Convert to degrees
  return Math.round(h * 360);
}

// Update individual comet positions
export const updateCometPositions = (supporterElements, pinnedSupporter, updateTooltipPosition) => {
  const currentTime = Date.now();
  const deltaTime = currentTime - lastUpdateTime;
  
  // Update at 60fps (matches rAF and UFO movement rate)
  if (deltaTime < 16) return;
  
  lastUpdateTime = currentTime;
  
  // Update each comet individually
  cometMovementData.forEach((movementData, supporterId) => {
    const element = supporterElements.get(supporterId);
    if (!element || !element.classList.contains('comet')) return;
    
    // Don't move pinned comets
    if (pinnedSupporter && pinnedSupporter.id === supporterId) {
      // Only update tooltip position for pinned comets
      updateTooltipPosition(element);
      return;
    }
    
    // Move comet at slow, relaxed speed in straight line
    const moveAmount = 15 * (deltaTime / 1000); // 15px per second (even slower)
    
    // Move in straight line using original velocities (no drift)
    movementData.currentX = (movementData.currentX || movementData.startX) + (movementData.velocityX * moveAmount);
    movementData.currentY = (movementData.currentY || movementData.startY) + (movementData.velocityY * moveAmount);
    
    let newX = movementData.currentX;
    let newY = movementData.currentY;
    
    // Small buffer to prevent comet edges from extending beyond canvas
    const buffer = 50; // Small buffer for comet edges
    
    // Wrap X coordinate when it reaches boundaries (with small buffer)
    if (newX > (CONFIG.CANVAS.WIDTH - buffer)) {
      newX = buffer;
      movementData.currentX = buffer;
    } else if (newX < buffer) {
      newX = CONFIG.CANVAS.WIDTH - buffer;
      movementData.currentX = CONFIG.CANVAS.WIDTH - buffer;
    }
    
    // Wrap Y coordinate when it reaches boundaries (with small buffer)
    if (newY > (COMET_Y_MAX - buffer)) {
      newY = COMET_Y_MIN + buffer;
      movementData.currentY = COMET_Y_MIN + buffer;
    } else if (newY < (COMET_Y_MIN + buffer)) {
      newY = COMET_Y_MAX - buffer;
      movementData.currentY = COMET_Y_MAX - buffer;
    }
    
    // Calculate rotation angle based on actual movement direction
    // Comet head points in the direction it's moving
    const angle = Math.atan2(movementData.velocityY, movementData.velocityX);
    const rotationDegrees = (angle * 180 / Math.PI) + 180; // +180 because head is on left in PNG
    
    // Disable transitions temporarily for instant movement
    element.style.transition = 'none';
    element.style.left = `${newX}px`;
    element.style.top = `${newY}px`;
    element.dataset.adjustedY = newY;
    
    // Apply rotation to the comet image container
    const cometImageContainer = element.querySelector('.comet-image');
    if (cometImageContainer) {
      cometImageContainer.style.transform = `translate(-50%, -50%) rotate(${rotationDegrees}deg)`;
    }
    
    // No trails to update - just clean comet images
    
    // Note: We're now using currentX/currentY for cumulative movement
    // No need to update startX/startY anymore
    
    // Re-enable transitions after a frame for other effects (hover, etc.)
    requestAnimationFrame(() => {
      element.style.transition = '';
    });
  });
};

// Initialize individual comet movement with more randomness
export const initializeCometMovement = (supporter, element, startY) => {
  // Generate multiple random seeds for more variation
  const seed1 = supporter.id.toString().split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  const seed2 = supporter.x * 37 + startY * 73; // Position-based seed
  const seed3 = (seed1 * 17 + seed2 * 23) % 10000; // Combined seed
  
  // Generate truly random direction (not just 8 fixed directions)
  const angleRange = seed3 % 360; // 0-360 degrees
  const angle = (angleRange * Math.PI) / 180; // Convert to radians
  
  // Base speed with individual multiplier
  const baseSpeed = 1.0; // Will be multiplied by moveAmount in movement function
  const speedMultiplier = 0.5 + ((seed1 % 100) / 100) * 0.8; // 0.5x to 1.3x speed (wider range)
  
  // Calculate velocity from angle and speed
  const velocityX = Math.cos(angle) * baseSpeed * speedMultiplier;
  const velocityY = Math.sin(angle) * baseSpeed * speedMultiplier * 0.3; // Reduce Y movement for more horizontal motion
  
  // Removed drift parameters - comets now move in straight lines
  
  // Small buffer for initial positioning to prevent edge overflow
  const buffer = 50; // Small buffer for comet edges
  
  // Randomize starting position slightly within bounds
  const startXOffset = ((seed2 % 200) - 100); // -100 to +100 pixel offset
  const startYOffset = ((seed3 % 100) - 50); // -50 to +50 pixel offset
  
  const adjustedStartX = Math.max(buffer, Math.min(CONFIG.CANVAS.WIDTH - buffer, supporter.x + startXOffset));
  const adjustedStartY = Math.max(COMET_Y_MIN + buffer, Math.min(COMET_Y_MAX - buffer, startY + startYOffset));
  
  const movementData = {
    startX: adjustedStartX,
    startY: adjustedStartY,
    currentX: adjustedStartX, // Track cumulative position
    currentY: adjustedStartY, // Track cumulative position
    velocityX: velocityX,
    velocityY: velocityY,
    speedMultiplier: speedMultiplier,
    angle: angle
  };
  
  cometMovementData.set(supporter.id, movementData);
  
  // Update element to the randomized starting position
  element.style.left = `${adjustedStartX}px`;
  element.style.top = `${adjustedStartY}px`;
  element.dataset.adjustedY = adjustedStartY;
  
  // Set initial rotation based on movement direction
  const initialAngle = Math.atan2(velocityY, velocityX);
  const initialRotationDegrees = (initialAngle * 180 / Math.PI) + 180; // +180 because head is on left in PNG
  
  // Apply initial rotation to the comet image container
  setTimeout(() => {
    const cometImageContainer = element.querySelector('.comet-image');
    if (cometImageContainer) {
      cometImageContainer.style.transform = `translate(-50%, -50%) rotate(${initialRotationDegrees}deg)`;
    }
  }, 0);
};

// Public interface
export const cometMovement = {
  initialize: initializeCometMovement,
  update: updateCometPositions,
  getMovementData: () => ({})
};

// Comet tier - using actual comet images like galaxies and nebulae
export const cometTier = {
  name: 'comet',
  displayName: 'Comet',
  getColor: (supporter) => {
    return supporter?.color || '#ffffff';
  },
  getSize: () => SUPPORTER_CONFIG.DEFAULT_SIZE * 1.8, // Much larger for top-tier supporters
  render: (element, supporter) => {
    const size = cometTier.getSize();
    const color = cometTier.getColor(supporter);
    
    // Use shared color mapping from supporters.js
    const colorName = getColorName(color);
    
    // Use the color name directly in filename
    const selectedVariation = `comet_${colorName}.png`;
    const imageUrl = `./assets/images/thumbnails/comets/${selectedVariation}`;
    const cometName = supporter.backer?.name || `Comet ${supporter.id}`;
    
    log(`☄️ Comet ${supporter.id}: Using ${selectedVariation} for color ${color} (${colorName})`);
    
    // Clear any existing styles - transparent container (clipping handled by image clip-path)
    element.style.backgroundColor = 'transparent';
    element.style.width = `${size * 5}px`;  // 5x size to accommodate 5x scaling
    element.style.height = `${size * 5}px`;
    element.style.borderRadius = '0';
    element.style.overflow = 'visible';
    element.style.border = 'none';
    element.style.boxShadow = 'none';
    element.style.pointerEvents = 'none'; // Disable pointer events on large container
    
    // Create comet with glow ring acting as the clipping container
    element.innerHTML = `
      <!-- Comet glow ring that contains and clips the image -->
      <div class="comet-glow" style="
        position: absolute;
        top: 50%;
        left: 50%;
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        overflow: hidden;
        transform: translate(-50%, -50%);
        transition: all 0.3s ease;
        z-index: 3;
        pointer-events: auto;
        cursor: pointer;
      ">
        <!-- Comet image with optimal transparent PNG settings -->
        <img src="${imageUrl}" 
             alt="${cometName}"
             class="comet-image"
             style="
               position: absolute;
               top: 50%;
               left: 50%;
               width: 100%;
               height: 100%;
               transform: translate(-50%, -50%);
               object-fit: contain;
               object-position: center;
               transition: none;
               image-rendering: -webkit-optimize-contrast;
               image-rendering: crisp-edges;
               backface-visibility: hidden;
               will-change: transform;
             "
             onerror="this.style.display='none';"
        />
      </div>
    `;
    
    // Add comet-specific glow functionality (no background, only box-shadow)
    const glowElement = element.querySelector('.comet-glow');
    createCometGlowFunctions(element, color, size, glowElement);
  }
};
