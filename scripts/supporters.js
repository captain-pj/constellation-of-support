// supporters.js — Loads the supporters and turns each one into an object in the sky.
//
// Everything that's the same for every tier lives here: sizing and placing the
// element, keyboard access and labels, hover, click/tap/Enter to pin, the
// tooltip, and the frame-by-frame movement. What makes each tier different
// (its look, glow, tooltip extras, movement, click effects) comes from its
// tier object in scripts/tiers/ (see tiers/index.js for the shape).
import { CONFIG, SUPPORTER_COLORS } from './config/constants.js';
import { appContext } from './config/appContext.js';
import { TIERS, tierFor } from './tiers/index.js';
import { loadCatalogs, catalogEntryFor } from './data/catalogs.js';
import Tooltip from './ui/Tooltip.js';
import { log, error } from './utils/logger.js';
import { reducedMotion } from './utils/motion.js';
import { supporterLabel } from './utils/labels.js';

let supporters = [];
let pinnedSupporter = null;
const supporterElements = new Map(); // supporter id → element
const supportersById = new Map();

// Expose via appContext for Tooltip and other modules
appContext.supporterElements = supporterElements;

const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

// ── Supporter data ──────────────────────────────────────────────────────

// A number from the supporter's id, so random-looking choices are the same on every visit
const seedFor = (supporter) =>
  supporter?.id
    ? supporter.id.toString().split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
    : (supporter?.x || 0) + (supporter?.y || 0) * 1000;

// Color must be a plain #rrggbb hex. It ends up inside style attributes, so
// anything else (missing, or a hand-edited value that could break out of the
// attribute) is replaced with one of the supporter colors.
const validColor = (supporter) =>
  /^#[0-9a-f]{6}$/i.test(supporter.color || '')
    ? supporter.color
    : SUPPORTER_COLORS[seedFor(supporter) % SUPPORTER_COLORS.length];

// Supporters placed in the desert get moved up into the sky (same spot every visit)
const skyY = (supporter) => {
  if (supporter.y < CONFIG.CANVAS.DESERT_START_Y) return supporter.y;
  const { SKY_AREA_HEIGHT, SKY_UPPER_BOUND, SKY_LOWER_BOUND } = CONFIG.CANVAS;
  return (seedFor(supporter) % (SKY_AREA_HEIGHT * SKY_UPPER_BOUND)) + SKY_AREA_HEIGHT * SKY_LOWER_BOUND;
};

// Load supporters.json and the catalogs at the same time, then build the sky
export const loadSupporters = async () => {
  try {
    const [response] = await Promise.all([fetch('./supporters.json'), loadCatalogs()]);
    const data = await response.json();

    supporters = data.map((supporter) => {
      const catalog = catalogEntryFor(supporter);
      return { ...supporter, color: validColor(supporter), ...(catalog && { catalog }) };
    });
    log(`✅ Loaded ${supporters.length} supporters`);

    createSupporterElements();
    return supporters;
  } catch (err) {
    error('❌ Failed to load supporters:', err);
    supporters = [];
    return supporters;
  }
};

// ── Building the elements ───────────────────────────────────────────────

const createSupporterElement = (supporter) => {
  const tier = tierFor(supporter);
  const element = document.createElement('div');
  const y = skyY(supporter);

  element.className = `supporter-dot ${tier.name}`;
  element.dataset.supporterId = supporter.id;
  element.dataset.supporterColor = supporter.color;
  element.dataset.adjustedY = y;
  element.style.left = `${supporter.x}px`;
  element.style.top = `${y}px`;
  element.style.width = `${tier.size}px`;
  element.style.height = `${tier.size}px`;
  element.style.transform = 'translate(-50%, -50%)';

  // Reachable and understandable without a mouse or sight: Tab focuses it, and a
  // screen reader reads e.g. "Jane Doe, Galaxy: Andromeda Galaxy, button". (A
  // button's label replaces what's inside it, so the catalog name has to be here.)
  element.tabIndex = 0;
  element.setAttribute('role', 'button');
  element.setAttribute('aria-label', supporterLabel(supporter));

  tier.render(element, supporter);
  tier.movement?.initialize(supporter, element, y);
  addEventListeners(element, supporter, tier);
  return element;
};

// Build every element once, left to right so Tab moves across the sky in reading order
const createSupporterElements = () => {
  const overlay = document.getElementById('supporters-overlay');
  if (!overlay || supporterElements.size > 0) return;

  [...supporters]
    .sort((a, b) => a.x - b.x)
    .forEach((supporter) => {
      const element = createSupporterElement(supporter);
      overlay.appendChild(element);
      supporterElements.set(supporter.id, element);
      supportersById.set(supporter.id, supporter);
    });
};

// ── Pinning (click, tap or Enter) ───────────────────────────────────────

// Pin a supporter: light it up, run its tier's effect, open its tooltip
const pin = (element, supporter, { keyboard = false } = {}) => {
  pinnedSupporter = supporter;

  // Close whichever supporter was open before
  supporterElements.forEach((other, id) => {
    if (id === supporter.id) return;
    other.classList.remove('pinned');
    other.deactivateGlow?.();
    tierFor(supportersById.get(id)).onUnpin?.(other);
  });

  element.classList.add('pinned');
  element.activateGlow?.();
  tierFor(supporter).onPin?.(element, supporter);

  Tooltip.showPinnedTooltip(supporter, parseFloat(element.dataset.adjustedY));
  // From the keyboard, move focus into the tooltip so its links and close button come next
  if (keyboard) Tooltip.focusTooltip(element);
};

const activate = (element, supporter, tier, { keyboard = false } = {}) => {
  // Some tiers do their own thing first (the UFO's abduction), then pin
  if (tier.onActivate) {
    tier.onActivate(element, supporter, { keyboard, pin: () => pin(element, supporter, { keyboard }) });
    return;
  }
  if (pinnedSupporter === supporter) {
    appContext.closeTooltip?.(); // clicking the open one again closes it
  } else {
    pin(element, supporter, { keyboard });
  }
};

// Scroll the sky so the element sits in the middle of the screen
const centerInView = (element) => {
  const wrapper = document.getElementById('canvas-wrapper');
  if (!wrapper) return;
  wrapper.scrollTo({
    left: (parseFloat(element.style.left) || 0) - wrapper.clientWidth / 2,
    top: (parseFloat(element.style.top) || 0) - wrapper.clientHeight / 2,
    behavior: reducedMotion() ? 'auto' : 'smooth'
  });
};

const addEventListeners = (element, supporter, tier) => {
  element.addEventListener('click', (e) => {
    e.stopPropagation();
    activate(element, supporter, tier);
  });

  // Keyboard: Enter or Space, like a button
  element.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); // Space would otherwise scroll the page
    e.stopPropagation();
    activate(element, supporter, tier, { keyboard: true });
  });

  // Bring a keyboard-focused supporter to the middle of the screen
  element.addEventListener('focus', () => {
    if (element.matches(':focus-visible')) centerInView(element); // not on mouse clicks
  });

  if (isTouchDevice) {
    // A quick tap with almost no finger movement opens it; drags pan the sky instead
    let start = null;
    element.addEventListener('touchstart', (e) => {
      start = { time: performance.now(), x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    element.addEventListener('touchend', (e) => {
      if (!start) return;
      const quick = performance.now() - start.time < 300;
      const still = Math.abs(e.changedTouches[0].clientX - start.x) < 10 &&
                    Math.abs(e.changedTouches[0].clientY - start.y) < 10;
      if (quick && still) {
        e.preventDefault(); // no delayed click / ghost tap afterwards
        e.stopPropagation();
        activate(element, supporter, tier);
      }
    });
    return; // touch devices use tap-to-open only, no hover preview
  }

  // Desktop hover: glow, and a tooltip preview while nothing is pinned
  let hoverTimeout = null;
  element.addEventListener('mouseenter', () => {
    if (!element.classList.contains('pinned')) element.activateGlow?.();
    if (!pinnedSupporter) {
      clearTimeout(hoverTimeout);
      hoverTimeout = setTimeout(
        () => Tooltip.showHoverTooltip(supporter, parseFloat(element.dataset.adjustedY), element),
        50
      );
    }
  });
  element.addEventListener('mouseleave', () => {
    clearTimeout(hoverTimeout);
    if (!element.classList.contains('pinned')) element.deactivateGlow?.();
    if (!pinnedSupporter) Tooltip.hideTooltip();
  });
};

// ── Every frame ─────────────────────────────────────────────────────────

// Move the tiers that move (comets, UFOs), and keep a pinned tooltip next to its supporter
export const updateSupporters = () => {
  TIERS.forEach((tier) => tier.movement?.update(supporterElements, pinnedSupporter));
  if (pinnedSupporter) {
    const element = supporterElements.get(pinnedSupporter.id);
    if (element) Tooltip.updateTooltipPosition(element);
  }
};

// Called by Tooltip when it closes or pins
export const updatePinnedSupporterState = (supporter) => {
  pinnedSupporter = supporter;
};
appContext.updatePinnedSupporterState = updatePinnedSupporterState;

// For search
export const getSupporterElements = () => supporterElements;
