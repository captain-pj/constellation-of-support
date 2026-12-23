// ufoMovement.js — UFOs hover in slow, flattened circles around the middle of
// the sky, now and then swooping closer, speeding up or widening their orbit.
// With reduced motion, each one waits at its own spot instead.
// Used by the UFO tier (tiers/ufo.js) as its `movement`.
import { CONFIG } from '../config/constants.js';
import { log } from '../utils/logger.js';
import { reducedMotion } from '../utils/motion.js';

const ufoMovementData = new Map();
let lastUFOUpdateTime = Date.now();

// UFO boundaries
const UFO_Y_MIN = 170; // Below navbar so UFOs stay clickable/hoverable
const UFO_Y_MAX = CONFIG.CANVAS.DESERT_START_Y - 300; // Stay well above desert

// Initialize UFO movement - hovering around middle of scene
const initializeUFOMovement = (supporter, element) => {
  log(`🛸 Initializing UFO hovering for ${supporter.id}`);

  // Generate random movement parameters
  const seed = supporter.id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  // UFO hovers around the middle of the scene
  const centerX = CONFIG.CANVAS.WIDTH / 2;
  const centerY = CONFIG.CANVAS.DESERT_START_Y - 400; // Above desert, middle of sky

  // Random starting angle for circular motion
  const startAngle = (seed % 360) * (Math.PI / 180);

  // Hover parameters
  const hoverRadius = 100 + (seed % 150); // 100-250px radius from center
  const hoverSpeed = 0.002 + (seed % 100) / 50000; // Very slow rotation (0.002-0.004 rad/frame)

  // Calculate initial position
  const startX = centerX + Math.cos(startAngle) * hoverRadius;
  const startY = centerY + Math.sin(startAngle) * hoverRadius * 0.5; // Flatten the circle vertically

  // Where it waits when the visitor has asked for reduced motion: its own spot
  // in the sky (from supporters.json), rather than circling the shared center
  const parkedX = Math.max(100, Math.min(CONFIG.CANVAS.WIDTH - 100, supporter.x));
  const parkedY = Math.max(UFO_Y_MIN + 50, Math.min(UFO_Y_MAX, supporter.y));

  const movementData = {
    parkedX,
    parkedY,
    centerX: centerX,
    centerY: centerY,
    currentAngle: startAngle,
    hoverRadius: hoverRadius,
    hoverSpeed: hoverSpeed,
    currentX: startX,
    currentY: startY,
    // Rare event system - UFO occasionally comes closer or moves differently
    eventTimer: 5000 + (seed % 10000), // 5-15 seconds between events
    eventDuration: 0,
    isEventActive: false,
    eventType: seed % 3 // Different event types
  };

  ufoMovementData.set(supporter.id, movementData);

  // Set initial position
  const still = reducedMotion();
  element.style.left = `${still ? parkedX : startX}px`;
  element.style.top = `${still ? parkedY : startY}px`;
  element.dataset.adjustedY = still ? parkedY : startY;

  log(`🛸 UFO ${supporter.id} hovering around (${centerX}, ${centerY}) with radius ${hoverRadius}px`);
};

// Update UFO positions - hovering behavior
const updateUFOPositions = (supporterElements, pinnedSupporter) => {
  const currentTime = Date.now();
  const deltaTime = currentTime - lastUFOUpdateTime;

  // Update every 16ms (60fps) for smooth movement
  if (deltaTime < 16) return;
  lastUFOUpdateTime = currentTime;

  // Reduced motion: each UFO waits at its own spot instead of circling
  if (reducedMotion()) {
    ufoMovementData.forEach((movementData, supporterId) => {
      const element = supporterElements.get(supporterId);
      if (!element || (pinnedSupporter && pinnedSupporter.id === supporterId)) return;
      if (element.dataset.adjustedY === String(movementData.parkedY)) return; // already parked
      element.style.left = `${movementData.parkedX}px`;
      element.style.top = `${movementData.parkedY}px`;
      element.dataset.adjustedY = movementData.parkedY;
    });
    return;
  }

  ufoMovementData.forEach((movementData, supporterId) => {
    const element = supporterElements.get(supporterId);
    if (!element || !element.classList.contains('ufo')) return;

    // Don't move pinned UFOs
    if (pinnedSupporter && pinnedSupporter.id === supporterId) {
      return;
    }

    // Update hover angle for circular motion
    movementData.currentAngle += movementData.hoverSpeed * (deltaTime / 16); // Normalize for frame rate

    // Handle rare events
    movementData.eventTimer -= deltaTime;
    if (movementData.eventTimer <= 0 && !movementData.isEventActive) {
      // Start a rare event
      movementData.isEventActive = true;
      movementData.eventDuration = 2000 + Math.random() * 3000; // 2-5 second event
      movementData.eventTimer = 8000 + Math.random() * 12000; // Reset timer for next event
      log(`🛸 UFO ${supporterId} starting rare event type ${movementData.eventType}`);
    }

    let radiusMultiplier = 1;
    let speedMultiplier = 1;

    // Handle active events
    if (movementData.isEventActive) {
      movementData.eventDuration -= deltaTime;

      if (movementData.eventDuration <= 0) {
        movementData.isEventActive = false;
      } else {
        // Different event behaviors
        switch (movementData.eventType) {
          case 0: // Come closer
            radiusMultiplier = 0.3;
            speedMultiplier = 0.5;
            break;
          case 1: // Move faster
            speedMultiplier = 3;
            break;
          case 2: // Expand orbit
            radiusMultiplier = 1.8;
            speedMultiplier = 0.8;
            break;
        }
      }
    }

    // Calculate new position based on circular hover
    const effectiveRadius = movementData.hoverRadius * radiusMultiplier;

    const newX = movementData.centerX + Math.cos(movementData.currentAngle) * effectiveRadius;
    const newY = movementData.centerY + Math.sin(movementData.currentAngle) * effectiveRadius * 0.5; // Flattened ellipse

    // Smooth position updates
    element.style.left = `${newX}px`;
    element.style.top = `${newY}px`;
    element.dataset.adjustedY = newY;

    // Update tracking
    movementData.currentX = newX;
    movementData.currentY = newY;
  });
};

export const ufoMovement = {
  initialize: initializeUFOMovement,
  update: updateUFOPositions
};
