// Simple supporters module - just load and render as HTML elements
import { tierConfigs } from './config/constants.js';
import { starTier } from './tiers/star.js';
import { nebulaTier } from './tiers/nebula.js';
import { galaxyTier } from './tiers/galaxy.js';
import { novaTier } from './tiers/nova.js';
import { supernovaTier } from './tiers/supernova.js';
import { cometTier, cometMovement } from './tiers/comet.js';
import { ufoTier, ufoMovement } from './tiers/ufo.js';
import Tooltip from './ui/Tooltip.js';
import { CONFIG } from './config/constants.js';
import { appContext } from './config/appContext.js';
import { log, error } from './utils/logger.js';
import { resetSprite } from './utils/SpriteAnimation.js';
import { flareNova } from './scene/NovaSystems.js';
import { triggerSupernova, endSupernova } from './scene/SupernovaEvent.js';
import { reducedMotion } from './utils/motion.js';
import { supporterLabel } from './utils/labels.js';

// Database Manager - consolidates all database loading
const DatabaseManager = {
  nebulaDatabase: [],
  galaxyDatabase: [],
  cometDatabase: [],

  async loadNebulaDatabase() {
    try {
      const response = await fetch('./nebula_database.json');
      this.nebulaDatabase = await response.json();
      log(`✅ Loaded ${this.nebulaDatabase.length} nebula database entries`);
    } catch (err) {
      error('❌ Failed to load nebula database:', err);
      this.nebulaDatabase = [];
    }
  },

  async loadGalaxyDatabase() {
    try {
      const response = await fetch('./galaxy_database.json');
      this.galaxyDatabase = await response.json();
      log(`✅ Loaded ${this.galaxyDatabase.length} galaxy database entries`);
    } catch (err) {
      error('❌ Failed to load galaxy database:', err);
      this.galaxyDatabase = [];
    }
  },

  async loadCometDatabase() {
    try {
      const response = await fetch('./comet_database.json');
      this.cometDatabase = await response.json();
      log(`✅ Loaded ${this.cometDatabase.length} comet database entries`);
    } catch (err) {
      error('❌ Failed to load comet database:', err);
      this.cometDatabase = [];
    }
  },

  async loadAllDatabases() {
    await Promise.all([
      this.loadNebulaDatabase(),
      this.loadGalaxyDatabase(),
      this.loadCometDatabase()
    ]);
  }
};



// Enhanced supporter data structure
let enhancedSupporters = [];

// Merge supporter data with nebula database info
const enhanceSupporterData = (supporters) => {
  return supporters.map(supporter => {
    const enhanced = { ...supporter };
    
    // Add nebula data if this is a nebula supporter
    if (supporter.backer?.tier === 'nebula') {
      // Extract number from ID (e.g., "nebula-1" -> 1)
      const nebulaNumber = parseInt(supporter.id.split('-')[1]) || 1;
      const nebulaIndex = (nebulaNumber - 1) % DatabaseManager.nebulaDatabase.length;
      enhanced.nebulaData = DatabaseManager.nebulaDatabase[nebulaIndex];
      log(`🌟 Enhanced ${supporter.id} with nebula: ${enhanced.nebulaData.name}`);
    }
    
    // Add galaxy data if this is a galaxy supporter
    if (supporter.backer?.tier === 'galaxy') {
      // Extract number from ID (e.g., "galaxy-1" -> 1)
      const galaxyNumber = parseInt(supporter.id.split('-')[1]) || 1;
      const galaxyIndex = (galaxyNumber - 1) % DatabaseManager.galaxyDatabase.length;
      enhanced.galaxyData = DatabaseManager.galaxyDatabase[galaxyIndex];
      log(`🌌 Enhanced ${supporter.id} with galaxy: ${enhanced.galaxyData.name}`);
    }
    
    // Add comet data if this is a comet supporter (wish from donor, map_url from road-trip stops)
    if (supporter.backer?.tier === 'comet') {
      const cometNumber = parseInt(supporter.id.split('-')[1]) || 1;
      const cometIndex = (cometNumber - 1) % DatabaseManager.cometDatabase.length;
      const dbEntry = DatabaseManager.cometDatabase[cometIndex] || {};
      enhanced.cometData = {
        ...dbEntry,
        wish: supporter.backer?.wish ?? null,
        map_url: supporter.backer?.map_url ?? dbEntry.map_url ?? null
      };
      if (enhanced.cometData.name) {
        log(`☄️ Enhanced ${supporter.id} with comet: ${enhanced.cometData.name}`);
      }
    }
    
    return enhanced;
  });
};

let supporters = [];
let pinnedSupporter = null;
let supporterElements = new Map(); // Store created elements

// Expose via appContext for Tooltip and other modules
appContext.supporterElements = supporterElements;

// Tier mapping for rendering
const tierRenderers = {
  star: starTier,
  nebula: nebulaTier,
  galaxy: galaxyTier,
  nova: novaTier,
  supernova: supernovaTier,
  comet: cometTier,
  ufo: ufoTier
};

// Utility functions
const Utils = {
  // Generate consistent color for a supporter based on ID or position
  generateSupporterColor(supporter) {
    const colors = [
      '#ffffff', // White
      '#87ceeb', // Sky blue
      '#ffd700', // Gold
      '#ffa500', // Orange
      '#ff6347', // Tomato red
      '#98fb98', // Pale green
      '#dda0dd', // Plum
      '#f0e68c', // Khaki
      '#ff69b4', // Hot pink
      '#00ced1', // Dark turquoise
      '#ff1493', // Deep pink
      '#00ff7f', // Spring green
      '#ff4500', // Orange red
      '#9370db', // Medium purple
      '#20b2aa'  // Light sea green
    ];
    
    // Use supporter ID or position to generate consistent color
    let seed = 0;
    if (supporter && supporter.id) {
      // Use supporter ID if available
      seed = supporter.id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    } else if (supporter && (supporter.x !== undefined || supporter.y !== undefined)) {
      // Use position as fallback
      seed = (supporter.x || 0) + (supporter.y || 0) * 1000;
    } else {
      // Fallback to a default
      seed = 42;
    }
    
    return colors[seed % colors.length];
  },

  // Get tier configuration for a supporter
  getTierConfig(tierName) {
    const tier = tierName?.toLowerCase() || 'star';
    return tierConfigs[tier] || tierConfigs.star;
  },

  // Get tier renderer for a supporter
  getTierRenderer(tierName) {
    const tier = tierName?.toLowerCase() || 'star';
    return tierRenderers[tier] || tierRenderers.star;
  },

  // Generate seed from supporter data
  generateSeed(supporter) {
    if (supporter && supporter.id) {
      return supporter.id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    } else if (supporter && (supporter.x !== undefined || supporter.y !== undefined)) {
      return (supporter.x || 0) + (supporter.y || 0) * 1000;
    }
    return 42;
  }
};

// Load supporters from JSON
export const loadSupporters = async () => {
  try {
    // Load supporters, nebula database, and galaxy database
    const [supportersResponse] = await Promise.all([
      fetch('./supporters.json'),
      DatabaseManager.loadAllDatabases()
    ]);
    
    const data = await supportersResponse.json();
    supporters = data;
    log(`✅ Loaded ${supporters.length} supporters`);
    
    // Enhance supporter data with nebula database info
    enhancedSupporters = enhanceSupporterData(supporters);
    
    // Create HTML elements once when supporters are loaded
    createSupporterElements();
    
    return enhancedSupporters;
  } catch (err) {
    error('❌ Failed to load supporters:', err);
    supporters = [];
    enhancedSupporters = [];
    return enhancedSupporters;
  }
};

// Detect touch-capable devices
const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

// Add event listeners to a supporter element
const addSupporterEventListeners = (dot, supporter, adjustedY) => {
  // Shared handler for both click and tap
  const handleActivation = (e) => {
    // Skip default click behavior for UFOs - they have their own special handling
    if (supporter.backer?.tier === 'ufo') {
      return; // Let the UFO's own click handler take over
    }

    e.stopPropagation();

    if (pinnedSupporter === supporter) {
      // Clicking the pinned supporter again closes its tooltip
      appContext.closeTooltip?.();
    } else {
      // Pin the new supporter
      pinnedSupporter = supporter;

      // Unpin every other supporter (and return any sprite to its first frame)
      supporterElements.forEach((element, id) => {
        if (id !== supporter.id) {
          element.classList.remove('pinned');
          if (element.deactivateGlow) {
            element.deactivateGlow();
          }
          resetSprite(element);
          endSupernova(element);
        }
      });

      // Add pinned class and activate glow for the selected supporter
      dot.classList.add('pinned');
      if (dot.activateGlow) {
        dot.activateGlow();
      }

      // A supernova sets off its whole-sky event; a nova flares
      if (supporter.backer?.tier === 'supernova') triggerSupernova(dot, supporter, supporter.x, adjustedY);
      if (supporter.backer?.tier === 'nova') flareNova(dot);

      // Show pinned tooltip; from the keyboard, move focus into it so its
      // links and close button come next with Tab
      Tooltip.showPinnedTooltip(supporter, adjustedY);
      if (openedByKeyboard) Tooltip.focusTooltip(dot);
    }
  };

  // Click handler (works on both desktop and touch, but touch uses touchend below)
  dot.addEventListener('click', handleActivation);

  // Keyboard: Enter or Space opens it, like a button. Going through click()
  // means UFOs still get their own click handler.
  dot.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); // Space would otherwise scroll the page
    openedByKeyboard = true;
    dot.click();
    openedByKeyboard = false;
  });

  // Bring a keyboard-focused supporter to the middle of the screen
  dot.addEventListener('focus', () => {
    if (!dot.matches(':focus-visible')) return; // mouse clicks don't recenter
    centerInView(dot);
  });

  // ── Touch-specific handling ──
  // UFOs manage their own touch events in ufo.js, so skip them here.
  if (isTouchDevice && supporter.backer?.tier !== 'ufo') {
    let touchStartTime = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    const TAP_THRESHOLD = 10; // px — max movement for a "tap"

    dot.addEventListener('touchstart', (e) => {
      touchStartTime = performance.now();
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    dot.addEventListener('touchend', (e) => {
      const dt = performance.now() - touchStartTime;
      const dx = Math.abs(e.changedTouches[0].clientX - touchStartX);
      const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);

      // Only treat as tap if quick and no significant finger movement (ignore drags)
      if (dt < 300 && dx < TAP_THRESHOLD && dy < TAP_THRESHOLD) {
        e.preventDefault(); // Prevent delayed click/ghost tap
        handleActivation(e);
      }
    });
  }

  // Add mouseover events for desktop tooltip preview with debouncing
  // (skip on touch devices — they use tap-to-pin only)
  if (!isTouchDevice) {
    let hoverTimeout;

    dot.addEventListener('mouseenter', (e) => {
      if (hoverTimeout) clearTimeout(hoverTimeout);
      if (!pinnedSupporter) {
        if (dot.activateGlow) dot.activateGlow();
        hoverTimeout = setTimeout(() => Tooltip.showHoverTooltip(supporter, adjustedY, dot), 50);
      }
    });

    dot.addEventListener('mouseleave', (e) => {
      if (hoverTimeout) {
        clearTimeout(hoverTimeout);
        hoverTimeout = null;
      }
      if (!pinnedSupporter) {
        Tooltip.hideTooltip();
        if (dot.deactivateGlow) dot.deactivateGlow();
        dot.classList.remove('pinned');
      }
    });
  }
};

// Set while a keyboard press is opening a supporter (see keydown above)
let openedByKeyboard = false;


// Scroll the sky so the element sits in the middle of the screen
const centerInView = (element) => {
  const wrapper = document.getElementById('canvas-wrapper');
  if (!wrapper) return;
  const x = parseFloat(element.style.left) || 0;
  const y = parseFloat(element.style.top) || 0;
  wrapper.scrollTo({
    left: x - wrapper.clientWidth / 2,
    top: y - wrapper.clientHeight / 2,
    behavior: reducedMotion() ? 'auto' : 'smooth'
  });
};

// Create a single supporter element
const createSupporterElement = (supporter) => {
  const dot = document.createElement('div');
  const tierConfig = Utils.getTierConfig(supporter.backer?.tier);
  const tierRenderer = Utils.getTierRenderer(supporter.backer?.tier);
  
    // Color: must be a plain #rrggbb hex. It ends up inside style attributes
    // in the tier templates, so anything else (missing, or a hand-edited value
    // that could break out of the attribute) is replaced with a generated color.
    if (!/^#[0-9a-f]{6}$/i.test(supporter.color || '')) {
      supporter.color = Utils.generateSupporterColor(supporter);
    }
    
    dot.className = `supporter-dot ${tierConfig.name}`;

    // Make it reachable and understandable without a mouse or sight:
    // Tab focuses it, and a screen reader reads e.g. "Jane Doe, Galaxy: Andromeda
    // Galaxy, button". (A button's label replaces what's inside it, so the photo's
    // alt text alone wouldn't be heard; the catalog name has to be in the label.)
    dot.tabIndex = 0;
    dot.setAttribute('role', 'button');
    dot.setAttribute('aria-label', supporterLabel(supporter));
    dot.style.transform = `translate(-50%, -50%)`;
    dot.style.left = `${supporter.x}px`;
    dot.dataset.supporterId = supporter.id; // Add data attribute for tooltip integration
    
    // Constrain supporter to sky area only
    let adjustedY = supporter.y;
    if (supporter.y >= CONFIG.CANVAS.DESERT_START_Y) {
      // If supporter is in desert area, move it up to the sky
      // Use deterministic positioning based on supporter ID or position
      const seed = Utils.generateSeed(supporter);
      
      // Generate consistent position in upper 80% of sky
      adjustedY = (seed % (CONFIG.CANVAS.SKY_AREA_HEIGHT * CONFIG.CANVAS.SKY_UPPER_BOUND)) + (CONFIG.CANVAS.SKY_AREA_HEIGHT * CONFIG.CANVAS.SKY_LOWER_BOUND);
    }
  
  dot.style.top = `${adjustedY}px`;
  
  // Store the adjusted Y position and color on the element for later use
  dot.dataset.adjustedY = adjustedY;
  dot.dataset.supporterColor = supporter.color;
  dot.dataset.supporterId = supporter.id;
  
  // Initialize comet movement if this is a comet
  if (supporter.backer?.tier === 'comet') {
    log(`☄️ Found comet supporter: ${supporter.id} at (${supporter.x}, ${adjustedY})`);
    cometMovement.initialize(supporter, dot, adjustedY);
  }
  
  // Initialize UFO movement if this is a UFO
  if (supporter.backer?.tier === 'ufo') {
    log(`🛸 Found UFO supporter: ${supporter.id} at (${supporter.x}, ${adjustedY})`);
    ufoMovement.initialize(supporter, dot);
  }
  
  // Use the tier's render function to style the element
  tierRenderer.render(dot, supporter);
  
  
  // Add event listeners
  addSupporterEventListeners(dot, supporter, adjustedY);
  
  return dot;
};

// Create HTML elements for all supporters (called once)
const createSupporterElements = () => {
  const overlay = document.getElementById('supporters-overlay');
  if (!overlay) return;
  
  // Don't recreate if elements already exist
  if (supporterElements.size > 0) return;
  
  // Clear existing elements
  overlay.innerHTML = '';
  supporterElements.clear();
  
  // Add them left to right, so Tab moves across the sky in reading order
  const leftToRight = [...enhancedSupporters].sort((a, b) => a.x - b.x);
  leftToRight.forEach(supporter => {
    const dot = createSupporterElement(supporter);
    if (dot) {
      overlay.appendChild(dot);
      supporterElements.set(supporter.id, dot);
    }
  });
};

// Supporters are fixed in the world; only a pinned tooltip needs to follow its supporter
export const renderSupportersAsHTML = () => {
  // Only update tooltip position if there's a pinned supporter
  if (pinnedSupporter) {
    const element = supporterElements.get(pinnedSupporter.id);
    if (element) {
      updateTooltipPosition(element);
    }
  }
};

// Update tooltip position for pinned supporter
const updateTooltipPosition = (element) => {
  Tooltip.updateTooltipPosition(element);
};

// Function to update pinned supporter state (called from Tooltip module)
export const updatePinnedSupporterState = (newPinnedSupporter) => {
  pinnedSupporter = newPinnedSupporter;
  log('🎯 Supporters: Pinned supporter state updated to:', newPinnedSupporter?.id || 'null');
};

// Expose via appContext for Tooltip
appContext.updatePinnedSupporterState = updatePinnedSupporterState;

// Called every frame: move comets and UFOs (logic lives in tiers/comet.js and tiers/ufo.js)
export const updateCometPositions = () => {
  cometMovement.update(supporterElements, pinnedSupporter, updateTooltipPosition);
};

export const updateUFOPositions = () => {
  ufoMovement.update(supporterElements, pinnedSupporter);
};

// Export supporter elements for search functionality
export const getSupporterElements = () => supporterElements; 