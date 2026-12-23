// UFO tier supporter configuration with abduction capability
import { CONFIG } from '../config/constants.js';
import { appContext } from '../config/appContext.js';
import { log } from '../utils/logger.js';
import Tooltip from '../ui/Tooltip.js';
import { reducedMotion } from '../utils/motion.js';

// UFO Movement System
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
export const updateUFOPositions = (supporterElements, pinnedSupporter) => {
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

// UFO movement interface
export const ufoMovement = {
  initialize: initializeUFOMovement,
  update: updateUFOPositions
};

export const ufoTier = {
  name: 'ufo',
  displayName: 'UFO',
  getColor: (supporter) => {
    return supporter?.color || '#2ecc71';
  },
  getSize: () => 45, // Larger to show SVG detail
  render: (element, supporter) => {
    const color = ufoTier.getColor(supporter);
    const size = ufoTier.getSize();

    log(`🛸 Rendering UFO supporter: ${supporter.id} at (${supporter.x}, ${supporter.y}) with color ${color}`);

    // UFO appearance — clean render of ufo.svg (see assets/images/ufo/)
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    element.style.background = 'transparent';
    element.style.border = 'none';
    element.style.borderRadius = '0';
    element.style.cursor = 'pointer';
    element.style.overflow = 'visible';

    // Subtle ambient glow behind the UFO (supporter's color)
    element.style.filter = `drop-shadow(0 0 8px ${color})`;

    // Insert the SVG image
    element.innerHTML = `
      <img src="./assets/images/ufo/ufo-small.webp"
           class="ufo-image"
           alt="UFO"
           draggable="false" />
    `;

    // Shared abduction trigger — used by both click and touch tap
    const triggerAbduction = async () => {
      // Hide any existing tooltip to keep the UFO mysterious
      const tooltip = document.getElementById('tooltip');
      if (tooltip) {
        tooltip.style.display = 'none';
      }

      // Opened from the keyboard? Then focus goes to its tooltip at the end
      const startedByKeyboard = element.matches(':focus-visible');

      // First, trigger the canvas UFO abduction
      if (appContext.canvasUFO && appContext.vanInstance && !appContext.canvasUFO.isAbducting) {
        log('🛸 DOM UFO activated, starting canvas abduction sequence');

        // Hide the DOM UFO to make it look like it's doing the abduction
        element.style.display = 'none';
        log('🛸 DOM UFO disappeared for abduction');

        // Start the abduction and wait for it to complete
        await appContext.canvasUFO.startAbduction(appContext.vanInstance);

        // After abduction completes, show the takeover (5 s display + 0.5 s fade = 5.5 s)
        if (appContext.supporterTakeover && !appContext.supporterTakeover.isCurrentlyActive()) {
          const displayName = supporter.backer?.name || supporter.id || 'Anonymous UFO';
          log(`🛸 Abduction complete, showing takeover for: ${displayName}`);

          // After the takeover fades out, freeze the UFO in place and show its
          // pinned tooltip so the visitor can click through to the supporter's link.
          const freezeAndPin = () => {
            log(`🛸 Takeover ended — freezing UFO and pinning tooltip for ${displayName}`);
            // Bring the DOM UFO back immediately (overriding the longer setTimeout below)
            element.style.display = 'block';
            // Pin the supporter so ufoMovement skips it (existing logic in updateUFOPositions)
            appContext.updatePinnedSupporterState?.(supporter);
            element.classList.add('pinned');
            if (element.activateGlow) element.activateGlow();
            // Compute current adjusted Y from the element (it may have moved during hover)
            const adjustedY = parseFloat(element.dataset.adjustedY) || supporter.y;
            // Show the pinned tooltip with the supporter's social/link info
            Tooltip.showPinnedTooltip(supporter, adjustedY);
            if (startedByKeyboard) Tooltip.focusTooltip(element);
          };

          appContext.supporterTakeover.show({
            name: displayName,
            color: color,
            transmission: supporter.backer?.transmission || '',
            onHide: freezeAndPin
          });
        }

        // Restore van only after the takeover has finished (5 s takeover + 1 s buffer)
        setTimeout(() => {
          if (appContext.canvasUFO) {
            appContext.canvasUFO.restoreVan();
          }
        }, 6000);

        // Safety net: if the freeze-and-pin callback didn't run for some reason,
        // bring the DOM UFO back 2 s after the van reappears.
        setTimeout(() => {
          if (element.style.display === 'none') {
            element.style.display = 'block';
            log('🛸 DOM UFO reappeared in original position (fallback)');
          }
        }, 8000);

      } else if (appContext.canvasUFO && appContext.canvasUFO.isAbducting) {
        log('🛸 Abduction already in progress');
      }
    };

    // Click handler (desktop)
    element.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerAbduction();
    });

    // Touch tap handler (mobile) — touch-action: none prevents synthetic click
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (isTouchDevice) {
      let ufoTouchStartTime = 0;
      let ufoTouchStartX = 0;
      let ufoTouchStartY = 0;

      element.addEventListener('touchstart', (e) => {
        ufoTouchStartTime = performance.now();
        ufoTouchStartX = e.touches[0].clientX;
        ufoTouchStartY = e.touches[0].clientY;
      }, { passive: true });

      element.addEventListener('touchend', (e) => {
        const dt = performance.now() - ufoTouchStartTime;
        const dx = Math.abs(e.changedTouches[0].clientX - ufoTouchStartX);
        const dy = Math.abs(e.changedTouches[0].clientY - ufoTouchStartY);

        // Quick tap with minimal movement = intentional tap
        if (dt < 300 && dx < 15 && dy < 15) {
          e.preventDefault();
          e.stopPropagation();
          triggerAbduction();
        }
      });
    }

    // Glow uses drop-shadow on the element (more natural for SVG than boxShadow)
    element.activateGlow = () => {
      element.style.filter = `drop-shadow(0 0 15px ${color}) drop-shadow(0 0 30px ${color})`;
    };
    element.deactivateGlow = () => {
      element.style.filter = `drop-shadow(0 0 8px ${color})`;
    };
  }
};
