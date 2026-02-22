// Tooltip.js - Consolidated tooltip logic for all supporter types
import { TOOLTIP_CONFIG, CANVAS_CONFIG, CONFIG } from '../config/constants.js';
import { appContext } from '../config/appContext.js';

// State
let pinnedSupporter = null;
// DOM
const tooltip = document.getElementById('tooltip');

const escapeHtml = (str) => {
  if (str == null || str === '') return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

// Social media utility functions
const getSocialUrl = (handle, platform) => {
  if (!handle || !platform) return null;

  const cleanHandle = handle.replace('@', '');

  switch (platform.toLowerCase()) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'x':
    case 'twitter':
      return `https://x.com/${cleanHandle}`;
    case 'tiktok':
      return `https://tiktok.com/${cleanHandle}`;
    case 'youtube':
      return `https://youtube.com/${cleanHandle}`;
    case 'facebook':
      return `https://facebook.com/${cleanHandle}`;
    case 'bluesky':
      return `https://bsky.app/profile/${cleanHandle}`;
    case 'snapchat':
      return `https://snapchat.com/add/${cleanHandle}`;
    case 'linkedin':
      return `https://linkedin.com/in/${cleanHandle}`;
    case 'twitch':
      return `https://twitch.tv/${cleanHandle}`;
    case 'discord':
      return `https://discord.com/users/${cleanHandle}`;
    default:
      return null;
  }
};


const getSocialIcon = (platform) => {
  if (!platform) return '<i class="social-icon fas fa-link"></i>';

  switch (platform.toLowerCase()) {
    case 'instagram':
      return '<i class="social-icon fab fa-instagram"></i>';
    case 'x':
    case 'twitter':
      return '<i class="social-icon fab fa-x-twitter"></i>';
    case 'tiktok':
      return '<i class="social-icon fab fa-tiktok"></i>';
    case 'youtube':
      return '<i class="social-icon fab fa-youtube"></i>';
    case 'facebook':
      return '<i class="social-icon fab fa-facebook-f"></i>';
    case 'bluesky':
      return '<i class="social-icon fas fa-cloud"></i>';
    case 'snapchat':
      return '<i class="social-icon fab fa-snapchat-ghost"></i>';
    case 'linkedin':
      return '<i class="social-icon fab fa-linkedin-in"></i>';
    case 'twitch':
      return '<i class="social-icon fab fa-twitch"></i>';
    case 'discord':
      return '<i class="social-icon fab fa-discord"></i>';
    default:
      return '<i class="social-icon fas fa-link"></i>';
  }
};

// Create tooltip content based on supporter type
const createTooltipContent = (supporter, includeCloseButton = false) => {
  let tooltipContent = `
    <strong class="supporter-name">${supporter.backer.tier === 'comet' ? 'Comet' : ''} ${supporter.backer?.name || 'Unknown'}</strong>
    <p class="supporter-tier">${supporter.backer.tier || 'star'}</p>
  `;

  // Add social media link with icon
  if (supporter.backer?.socialhandle && supporter.backer?.socialplatform) {
    const socialIcon = getSocialIcon(supporter.backer.socialplatform);
    tooltipContent += `
      <br><br>
      ${socialIcon} <a href="${getSocialUrl(supporter.backer.socialhandle, supporter.backer.socialplatform)}" target="_blank" rel="noopener noreferrer" class="social-link">${supporter.backer.socialhandle}</a>
    `;
  }

  // Add nebula-specific information
  if (supporter.nebulaData) {
    tooltipContent += `
      <br><br>
      <strong class="object-name">${supporter.nebulaData.name}</strong><br>
      <p class="object-description">${supporter.nebulaData.description.substring(0, 200)}...</p><br>
      <a href="${supporter.nebulaData.page_url}" target="_blank" rel="noopener noreferrer" class="nebula-link">View on NASA/ESA →</a>
    `;
  }

  // Add galaxy-specific information
  if (supporter.galaxyData) {
    const description = supporter.galaxyData.description || 'A beautiful galaxy in the cosmos.';
    const pageUrl = supporter.galaxyData.link || 'https://www.nasa.gov';
    tooltipContent += `
      <br><br>
      <strong class="object-name">${supporter.galaxyData.name}</strong><br>
      <p class="object-description">${description.substring(0, 200)}...</p><br>
      <a href="${pageUrl}" target="_blank" rel="noopener noreferrer" class="galaxy-link">View on NASA/ESA →</a>
    `;
  }

  // Add comet-specific information: donor's wish (galaxy-style) + road-trip map link
  if (supporter.cometData) {
    const maxLen = (CONFIG.COMET && CONFIG.COMET.WISH_MAX_LENGTH != null) ? CONFIG.COMET.WISH_MAX_LENGTH : 140;
    const raw = supporter.cometData.wish != null ? supporter.cometData.wish : '';
    const defaultWish = (CONFIG.COMET && CONFIG.COMET.DEFAULT_WISH) || 'A wish for the journey.';
    const wish = (raw || defaultWish).slice(0, maxLen);
    const mapUrl = supporter.cometData.map_url;
    tooltipContent += `
      <br><br>
      <strong class="object-name">Wish</strong><br>
      <p class="object-description">A comet is a traveler on a road trip through the cosmos. Here is what ${supporter.backer?.name} wishes for them on their journey:</p><br>
      <p class="object-description wish"><em class="wish">${escapeHtml(wish)}</em></p><br>
      ${mapUrl ? `<a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="comet-link">See this stop on the road trip →</a>` : ''}
    `;
  }

  // Add close button if requested (handler attached via delegation)
  if (includeCloseButton) {
    tooltipContent += `<div class="close-btn" role="button" tabindex="0">×</div>`;
  }

  return tooltipContent;
};

// ── Shared positioning helper (single source of truth) ────────────────
// Calculates tooltip { x, y } given a supporter/element canvas position.
// On mobile (viewport-aware), clamps tooltip to remain within the visible area.
const isMobileViewport = () => window.innerWidth < 768;

const calculateTooltipPosition = (x, y) => {
  const canvasWidth = CANVAS_CONFIG.WIDTH;

  // On mobile, compute tooltip position relative to the visible viewport
  // so it doesn't disappear off-screen when the canvas is scrolled.
  if (isMobileViewport()) {
    const wrapper = document.getElementById('canvas-wrapper');
    if (wrapper) {
      const viewLeft = wrapper.scrollLeft;
      const viewTop = wrapper.scrollTop;
      const viewWidth = wrapper.clientWidth;
      const viewHeight = wrapper.clientHeight;
      const tooltipW = TOOLTIP_CONFIG.MAX_WIDTH;

      // Determine horizontal position within visible area
      let tooltipX;
      const relX = x - viewLeft;
      if (relX + TOOLTIP_CONFIG.OFFSET_X + tooltipW < viewWidth) {
        tooltipX = x + TOOLTIP_CONFIG.OFFSET_X;
      } else if (relX - tooltipW - TOOLTIP_CONFIG.OFFSET_X > 0) {
        tooltipX = x - tooltipW - TOOLTIP_CONFIG.OFFSET_X;
      } else {
        // Center horizontally in viewport
        tooltipX = viewLeft + Math.max(8, (viewWidth - tooltipW) / 2);
      }

      // Clamp to visible viewport bounds
      tooltipX = Math.max(viewLeft + 8, Math.min(tooltipX, viewLeft + viewWidth - tooltipW - 8));

      // Vertical: show above the element, but clamp to viewport
      let tooltipY = y - TOOLTIP_CONFIG.OFFSET_Y;
      tooltipY = Math.max(viewTop + 8, tooltipY);
      // Don't let tooltip extend below viewport bottom
      tooltipY = Math.min(tooltipY, viewTop + viewHeight - 120);

      return { x: tooltipX, y: tooltipY };
    }
  }

  // Desktop: original logic
  const spaceOnRight = canvasWidth - x;
  const spaceOnLeft = x;

  let tooltipX;
  if (spaceOnRight >= (TOOLTIP_CONFIG.OFFSET_X + TOOLTIP_CONFIG.MAX_WIDTH)) {
    tooltipX = x + TOOLTIP_CONFIG.OFFSET_X;
  } else if (spaceOnLeft >= TOOLTIP_CONFIG.MAX_WIDTH) {
    tooltipX = x - TOOLTIP_CONFIG.MAX_WIDTH - TOOLTIP_CONFIG.OFFSET_X;
  } else {
    tooltipX = Math.max(10, x - (TOOLTIP_CONFIG.MAX_WIDTH / 2));
  }

  tooltipX = Math.max(10, Math.min(tooltipX, canvasWidth - TOOLTIP_CONFIG.MAX_WIDTH - 10));
  const tooltipY = Math.max(y - TOOLTIP_CONFIG.OFFSET_Y, 10);

  return { x: tooltipX, y: tooltipY };
};

// Apply a calculated position to the tooltip element
const applyTooltipPosition = (pos) => {
  if (!tooltip) return;
  tooltip.style.left = `${pos.x}px`;
  tooltip.style.top = `${pos.y}px`;
};

// Position tooltip relative to supporter (for static objects)
const positionTooltip = (supporter, adjustedY) => {
  applyTooltipPosition(calculateTooltipPosition(supporter.x, adjustedY));
};

// Update tooltip position for moving objects (comets, UFOs)
const updateTooltipPosition = (element) => {
  if (!tooltip || tooltip.style.display === 'none') return;
  if (!pinnedSupporter) return;

  const currentX = parseFloat(element.style.left) || pinnedSupporter.x;
  const currentY = parseFloat(element.style.top) || pinnedSupporter.y;
  applyTooltipPosition(calculateTooltipPosition(currentX, currentY));
};

// Apply supporter color styling to tooltip
const applyTooltipColor = (supporterColor) => {
  tooltip.style.borderColor = supporterColor;
  tooltip.style.setProperty('--tooltip-accent', supporterColor);
  tooltip.style.boxShadow = `0 4px 20px rgba(0, 0, 0, 0.8), 0 0 15px ${supporterColor}40`;
};

// Show tooltip for pinned supporter
const showPinnedTooltip = (supporter, adjustedY) => {
  if (!tooltip) return;

  pinnedSupporter = supporter;
  tooltip.style.display = 'block';
  applyTooltipColor(supporter.color || '#ffffff');
  positionTooltip(supporter, adjustedY);
  tooltip.innerHTML = createTooltipContent(supporter, true);
};

// Show tooltip for hover state
const showHoverTooltip = (supporter, adjustedY, element = null) => {
  if (!tooltip) return;

  tooltip.style.display = 'block';
  applyTooltipColor(supporter.color || '#ffffff');

  // For moving objects, use the element's current position if available
  if (element && (element.style.left || element.style.top)) {
    const currentX = parseFloat(element.style.left) || supporter.x;
    const currentY = parseFloat(element.style.top) || supporter.y;
    applyTooltipPosition(calculateTooltipPosition(currentX, currentY));
  } else {
    positionTooltip(supporter, adjustedY);
  }

  tooltip.innerHTML = createTooltipContent(supporter, false);
};

// Hide tooltip
const hideTooltip = () => {
  if (!tooltip) return;

  tooltip.style.display = 'none';
  tooltip.style.borderColor = '';
  tooltip.style.removeProperty('--tooltip-accent');
  tooltip.style.boxShadow = '';

  // Don't reset nova when hiding tooltip — nova stays frozen (last frame, zoomed, glow) until clicked again
};

// Close tooltip and unpin supporter (nova: freeze on last frame — zoomed, glow)
const closeTooltip = () => {
  if (pinnedSupporter) {
    const element = appContext.supporterElements?.get(pinnedSupporter.id);
    const isNova = pinnedSupporter.backer?.tier === 'nova';
    if (element && isNova && appContext.freezeNovaAnimation) {
      appContext.freezeNovaAnimation(element);
    }
    if (element && !isNova) {
      element.classList.remove('pinned');
      if (element.deactivateGlow) element.deactivateGlow();
    }
    hideTooltip();
    pinnedSupporter = null;
    appContext.updatePinnedSupporterState?.(null);
  }
};

// Expose for callers and for delegated close-button clicks
appContext.closeTooltip = closeTooltip;

// Delegate close-button clicks so we don't need inline onclick
if (tooltip) {
  tooltip.addEventListener('click', (e) => {
    if (e.target.closest('.close-btn')) {
      e.preventDefault();
      appContext.closeTooltip?.();
    }
  });
}

// Click anywhere outside tooltip and outside supporter dots closes the tooltip
document.addEventListener('click', (e) => {
  if (!pinnedSupporter) return;
  if (e.target.closest('#tooltip')) return;
  if (e.target.closest('[data-supporter-id]')) return;
  appContext.closeTooltip?.();
});

// Export functions for use in other modules
export default {
  showPinnedTooltip,
  showHoverTooltip,
  hideTooltip,
  updateTooltipPosition,
  closeTooltip,
  calculateTooltipPosition,
  get pinnedSupporter() { return pinnedSupporter; },
  set pinnedSupporter(val) { pinnedSupporter = val; },
  getSocialUrl,
  getSocialIcon
};
