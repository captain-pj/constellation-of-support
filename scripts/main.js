// Entry point: sets up the canvases, scene objects and supporters, then runs the
// animation loop. esbuild bundles this and everything it imports into dist/app.js.
import { CONFIG } from './config/constants.js';
import { appContext } from './config/appContext.js';
import { log, warn, error } from './utils/logger.js';
import Tooltip from './ui/Tooltip.js';
import Search from './ui/Search.js';
import { supporterTakeover } from './ui/SupporterTakeover.js';
import {
  generateBackgroundStars,
  backgroundStarLayers,
} from './scene/BackgroundStars.js';
import { TouchHandler } from './utils/TouchHandler.js';
import { MouseDragHandler } from './utils/MouseDragHandler.js';
import {
  drawDesert,
  updateDesertScroll,
} from './scene/DesertScene.js';
import { Van } from './objects/van.js';
import { CanvasUFO } from './objects/CanvasUFO.js';
import { drawNovaSystems } from './scene/NovaSystems.js';
import { drawSupernova, getShockwave } from './scene/SupernovaEvent.js';
import {
  loadSupporters,
  renderSupportersAsHTML,
  updateCometPositions,
  updateUFOPositions,
  getSupporterElements,
} from './supporters.js';
import { reducedMotion } from './utils/motion.js';
import { initIntroModal } from './ui/IntroModal.js';

log('🚀 Starting script execution...');

// The intro box doesn't depend on the scene, so wire it up right away
initIntroModal();

// Canvas setup
const canvas = document.getElementById('starCanvas');
const ctx = canvas.getContext('2d');
const topCanvas = document.getElementById('topCanvas');
const topCtx = topCanvas.getContext('2d');
const wrapper = document.getElementById('canvas-wrapper');

// World dimensions from config (single source of truth). The world is the
// full 5000x2000 sky; the canvases are only as big as the visible viewport.
const CANVAS_WIDTH = CONFIG.CANVAS.WIDTH;
const CANVAS_HEIGHT = CONFIG.CANVAS.HEIGHT;

// The supporters overlay defines the scrollable world size (the canvases are
// fixed to the viewport, so they no longer give the wrapper its scroll extent).
const overlay = document.getElementById('supporters-overlay');
overlay.style.width = CANVAS_WIDTH + 'px';
overlay.style.height = CANVAS_HEIGHT + 'px';

// Offscreen canvas for background stars (redrawn at a reduced rate)
const bgStarCanvas = document.createElement('canvas');
const bgStarCtx = bgStarCanvas.getContext('2d');

// Size every canvas to the visible area of the wrapper. clientWidth/Height
// exclude scrollbars, so the canvas never covers them.
let viewW = 0;
let viewH = 0;
function resizeCanvases() {
  viewW = wrapper.clientWidth;
  viewH = wrapper.clientHeight;
  for (const c of [canvas, topCanvas, bgStarCanvas]) {
    c.width = viewW;
    c.height = viewH;
    c.style.width = viewW + 'px';
    c.style.height = viewH + 'px';
  }
  lastBgStarDraw = 0; // force a star redraw at the new size
}

// Adjust canvas wrapper for iframe embedding
const isInIframe = window.self !== window.top;
if (isInIframe) {
  document.body.classList.add('iframe-embed');
  wrapper.style.height = '100vh';
  wrapper.style.overflow = 'auto';
  // Center the canvas in the iframe
  const centerX = Math.max(0, (CANVAS_WIDTH - window.innerWidth) / 2);
  const centerY = Math.max(0, (CANVAS_HEIGHT - window.innerHeight) / 2);
  wrapper.scrollLeft = centerX;
  wrapper.scrollTop = centerY;
}

// Safari mobile detection
const isSafari = /^((?!chrome|android).)*safari/i.test(
  navigator.userAgent
);
const isMobile = window.innerWidth < 768;
const isSafariMobile = isSafari && isMobile;

// Safari mobile shifts the main canvas scene up by a fixed offset
const SAFARI_MOBILE_OFFSET_Y = isSafariMobile ? -70 : 0;

let lastBgStarDraw = 0;
resizeCanvases();

// Initialize van (positions are in world coordinates)
const van = new Van(canvas, ctx, CANVAS_WIDTH, CANVAS_HEIGHT);
van.start(); // Start the van

// Initialize canvas UFO on the top canvas (above supporters)
const canvasUFO = new CanvasUFO(topCanvas, topCtx, CANVAS_WIDTH, CANVAS_HEIGHT);

// Shared instances for the UFO abduction and supporter takeover
appContext.vanInstance = van;
appContext.canvasUFO = canvasUFO;
appContext.supporterTakeover = supporterTakeover;

// ── Background stars: drawn to the offscreen canvas at ~10fps for twinkle,
// and immediately whenever the view scrolls so they never lag behind. ──
const BG_STAR_INTERVAL = isMobile ? 200 : 100; // ms between twinkle redraws
const STAR_MARGIN = 4; // px: draw stars just outside the edge so none pop in

function drawBackgroundStarsToOffscreen(scrollX, scrollY, now, shock) {
  bgStarCtx.clearRect(0, 0, viewW, viewH);
  const still = reducedMotion(); // reduced motion: steady stars, no twinkle
  // Parallax: farther star layers slide at a different speed as you scroll,
  // which gives depth but is a classic motion-sickness trigger. With reduced
  // motion all layers move together with the sky, like one flat backdrop.
  const parallaxStrength = still ? 0 : 0.8;

  backgroundStarLayers.forEach(({ backgroundStars, depth }) => {
    // Screen position = world position - parallax offset - scroll
    const offsetX = scrollX * depth * parallaxStrength + scrollX;
    const offsetY = scrollY * depth * parallaxStrength + scrollY;

    backgroundStars.forEach((backgroundStar) => {
      const x = backgroundStar.x - offsetX;
      const y = backgroundStar.y - offsetY + SAFARI_MOBILE_OFFSET_Y;

      // Cull: skip stars outside the visible area
      if (x < -STAR_MARGIN || x > viewW + STAR_MARGIN ||
          y < -STAR_MARGIN || y > viewH + STAR_MARGIN) return;

      // Twinkling effect for background stars
      const twinkle = still
        ? 0.85
        : 0.7 + 0.3 * Math.sin(now * 0.001 + backgroundStar.twinkle);
      let radius = backgroundStar.radius * twinkle;
      let color = backgroundStar.color;

      // A passing supernova shockwave makes stars glint
      if (shock) {
        const off = Math.abs(Math.hypot(x - shock.x, y - shock.y) - shock.radius);
        if (off < shock.band) {
          radius *= 1 + 2.5 * (1 - off / shock.band);
          color = '#ffffff';
        }
      }

      bgStarCtx.fillStyle = color;
      bgStarCtx.beginPath();
      bgStarCtx.arc(x, y, radius, 0, Math.PI * 2);
      bgStarCtx.fill();
    });
  });
}

// Animation loop
let lastScrollX = -1;
let lastScrollY = -1;
let frameCount = 0;
let lastTime = performance.now();
let fps = 60;

function animate() {
  const currentTime = performance.now();
  frameCount++;

  // Calculate FPS every second
  if (currentTime - lastTime >= 1000) {
    fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
    frameCount = 0;
    lastTime = currentTime;

    // Log performance if FPS drops significantly
    if (fps < 30) {
      warn(`⚠️ Performance warning: FPS dropped to ${fps}`);
    }
  }

  // Read scroll once per frame; everything below draws in world
  // coordinates shifted by this amount.
  const scrollX = wrapper.scrollLeft;
  const scrollY = wrapper.scrollTop;
  const scrolled = scrollX !== lastScrollX || scrollY !== lastScrollY;
  lastScrollX = scrollX;
  lastScrollY = scrollY;

  // Clear main canvas (screen space)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);

  // Only clear top canvas if it's visible (during UFO abduction)
  const topVisible = topCanvas.style.display === 'block';
  if (topVisible) {
    topCtx.setTransform(1, 0, 0, 1, 0, 0);
    topCtx.clearRect(0, 0, viewW, viewH);
  }

  // Redraw stars on the twinkle interval, right away if the view moved, and
  // every frame while a supernova shockwave passes (screen coordinates)
  const shock = getShockwave(currentTime, scrollX, scrollY - SAFARI_MOBILE_OFFSET_Y);
  // (With reduced motion the stars don't twinkle, so the interval redraw is skipped.)
  const twinkleDue = !reducedMotion() && currentTime - lastBgStarDraw > BG_STAR_INTERVAL;
  if (scrolled || shock || twinkleDue || lastBgStarDraw === 0) {
    drawBackgroundStarsToOffscreen(scrollX, scrollY, currentTime, shock);
    lastBgStarDraw = currentTime;
  }
  // Blit offscreen canvas to main canvas (both are screen space)
  ctx.drawImage(bgStarCanvas, 0, 0);

  // Shift into world coordinates for the desert, van and UFO
  ctx.setTransform(1, 0, 0, 1, -scrollX, -scrollY + SAFARI_MOBILE_OFFSET_Y);
  if (topVisible) topCtx.setTransform(1, 0, 0, 1, -scrollX, -scrollY);

  // Supernova event (dim, flash, shockwave, remnant), then nova binary systems
  const view = { x: scrollX, y: scrollY, w: viewW, h: viewH };
  drawSupernova(ctx, currentTime, view);
  drawNovaSystems(ctx, currentTime, view);

  // Update comet positions (throttled internally; uses internal state)
  updateCometPositions();

  // Update UFO positions
  updateUFOPositions();

  // Only update supporters if needed (for pinned tooltips)
  renderSupportersAsHTML();

  // Draw desert
  drawDesert(ctx, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Update desert scroll (automatic animation; parked with reduced motion)
  if (!reducedMotion()) updateDesertScroll();

  // Update and draw van
  van.update();
  van.draw();

  // Update and draw canvas UFO (for abduction sequences)
  canvasUFO.update();
  canvasUFO.draw();

  requestAnimationFrame(animate);
}

// Initialize the scene
async function init() {
  log('🚀 Initializing Constellation of Support...');

  try {
    // Generate background stars — fewer on mobile for performance
    const starOpts = isMobile ? { starsPerLayer: 500 } : {};
    generateBackgroundStars(CANVAS_WIDTH, CANVAS_HEIGHT, starOpts);
    log(
      '✅ Background stars generated:',
      backgroundStarLayers.map((layer) => ({
        name: layer.name,
        count: layer.backgroundStars.length,
      }))
    );

    // Load supporters
    const supporters = await loadSupporters();
    log('✅ Supporters loaded');

    // Update supporter count
    const countText = document.getElementById('supporter-count-text');
    if (countText) {
      const n = supporters.length;
      countText.textContent = `${n} celestial object${n === 1 ? '' : 's'}!`;
    }

    // Start animation
    animate();
    log('✅ Animation started');

    // Initialize search with supporter data
    const supporterElements = getSupporterElements();
    Search.setSupporters(supporters, supporterElements);
    log('🔍 Search initialized');

    // Initialize touch handling on mobile/touch devices
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      new TouchHandler(wrapper);
      log('📱 Touch handler initialized');
    }

    // Click-and-drag panning for mouse users (filters to pointerType 'mouse')
    new MouseDragHandler(wrapper);

    log('✅ Scene initialized successfully!');
    return Promise.resolve();
  } catch (err) {
    error('❌ Failed to initialize scene:', err);
    return Promise.reject(err);
  }
}

// Handle window resize — resize canvases now, debounced re-center
let resizeTimeout;
window.addEventListener('resize', () => {
  resizeCanvases();
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    const viewportWidth = window.innerWidth;
    const scrollLeft = Math.max(0, (CANVAS_WIDTH - viewportWidth) / 2);
    wrapper.scrollLeft = scrollLeft;
    // Also restore vertical scroll so the van/desert stay in view
    wrapper.scrollTop = wrapper.scrollHeight;
    log('🔄 Re-centered canvas after resize');
  }, 250);
});

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  log('📄 DOM loaded, starting initialization...');

  // Start initialization first
  init().then(() => {
    // After initialization is complete, set the scroll position
    const viewportWidth = window.innerWidth;
    const scrollLeft = Math.max(0, (CANVAS_WIDTH - viewportWidth) / 2);

    // Use requestAnimationFrame to ensure the canvas is fully rendered
    requestAnimationFrame(() => {
      wrapper.scrollLeft = scrollLeft;
      wrapper.scrollTop = wrapper.scrollHeight;

      // The horizontal scrollbar (5000px canvas wider than viewport) sits at
      // the bottom of the wrapper and consumes vertical space on Windows/Linux
      // (~17px).  Mac uses overlay scrollbars so offsetHeight === clientHeight.
      // Subtract the measured height so the van content bottom sits just above
      // the scrollbar rather than hiding behind it.
      const scrollbarH = wrapper.offsetHeight - wrapper.clientHeight;
      if (scrollbarH > 0 && appContext.vanInstance) {
        appContext.vanInstance.y = CANVAS_HEIGHT - scrollbarH;
        log('🚐 Adjusted van Y for scrollbar height:', scrollbarH);
      }

      log('🎯 Centered canvas at scroll position:', scrollLeft);
    });
  });
});
