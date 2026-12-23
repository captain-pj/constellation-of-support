// Tooltip.js - Consolidated tooltip logic for all supporter types
import { TOOLTIP_CONFIG, CANVAS_CONFIG, tierConfigs } from '../config/constants.js';
import { appContext } from '../config/appContext.js';
import { icon } from './icons.js';
import { resetSprite } from '../utils/SpriteAnimation.js';
import { endSupernova } from '../scene/SupernovaEvent.js';

// State
let pinnedSupporter = null;
// DOM
const tooltip = document.getElementById('tooltip');

// Security: tooltip HTML is built from supporter-submitted form data, so every
// value inserted into it must be escaped (text) or validated (URLs).
const escapeHtml = (str) => {
  if (str == null || str === '') return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Only allow http(s) links (blocks javascript:, data:, etc.). Returns an
// attribute-safe string, or null if the URL isn't allowed.
const safeUrl = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(String(url).trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return escapeHtml(parsed.href);
  } catch {
    return null;
  }
};

// Social media utility functions
const getSocialUrl = (handle, platform) => {
  if (!handle || !platform) return null;

  const cleanHandle = encodeURIComponent(String(handle).replace('@', '').trim());

  switch (String(platform).toLowerCase()) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'x':
    case 'twitter':
      return `https://x.com/${cleanHandle}`;
    case 'tiktok':
      return `https://tiktok.com/@${cleanHandle}`; // TikTok profile URLs need the @
    case 'youtube':
      return `https://youtube.com/@${cleanHandle}`; // so do YouTube handle URLs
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


// Platform -> icon name in icons.js (Bluesky uses a cloud, unknown platforms a link)
const SOCIAL_ICONS = {
  instagram: 'instagram',
  x: 'x-twitter',
  twitter: 'x-twitter',
  tiktok: 'tiktok',
  youtube: 'youtube',
  facebook: 'facebook',
  bluesky: 'cloud',
  snapchat: 'snapchat',
  linkedin: 'linkedin',
  twitch: 'twitch',
  discord: 'discord',
};

const getSocialIcon = (platform) =>
  icon(SOCIAL_ICONS[String(platform).toLowerCase()] || 'link', 'social-icon');

// Create tooltip content based on supporter type
const createTooltipContent = (supporter, includeCloseButton = false) => {
  let tooltipContent = `
    <strong class="supporter-name">${supporter.backer.tier === 'comet' ? 'Comet' : ''} ${escapeHtml(supporter.backer?.name || 'Unknown')}</strong>
    <p class="supporter-tier">${escapeHtml(supporter.backer.tier || 'star')}</p>
  `;

  // Add social media link with icon — or, if the backer didn't share socials
  // but did share a website (link_url), fall back to showing that.
  const websiteUrl = safeUrl(supporter.backer?.link_url);
  if (supporter.backer?.socialhandle && supporter.backer?.socialplatform) {
    const socialIcon = getSocialIcon(supporter.backer.socialplatform);
    const socialUrl = safeUrl(getSocialUrl(supporter.backer.socialhandle, supporter.backer.socialplatform));
    const handle = escapeHtml(supporter.backer.socialhandle);
    tooltipContent += `
      <br><br>
      ${socialIcon} ${socialUrl
        ? `<a href="${socialUrl}" target="_blank" rel="noopener noreferrer" class="social-link">${handle}</a>`
        : `<span class="social-link">${handle}</span>`}
    `;
  } else if (websiteUrl) {
    const displayUrl = supporter.backer.link_url
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');
    tooltipContent += `
      <br><br>
      ${icon('link', 'social-icon')} <a href="${websiteUrl}" target="_blank" rel="noopener noreferrer" class="social-link">${escapeHtml(displayUrl)}</a>
    `;
  }

  // Add nebula-specific information
  if (supporter.nebulaData) {
    tooltipContent += `
      <br><br>
      <strong class="object-name">${escapeHtml(supporter.nebulaData.name)}</strong><br>
      <p class="object-description">${escapeHtml(supporter.nebulaData.description.substring(0, 200))}...</p><br>
      ${safeUrl(supporter.nebulaData.page_url) ? `<a href="${safeUrl(supporter.nebulaData.page_url)}" target="_blank" rel="noopener noreferrer" class="nebula-link">View on NASA/ESA →</a>` : ''}
    `;
  }

  // Add galaxy-specific information
  if (supporter.galaxyData) {
    const description = supporter.galaxyData.description || 'A beautiful galaxy in the cosmos.';
    const pageUrl = safeUrl(supporter.galaxyData.link) || 'https://www.nasa.gov';
    tooltipContent += `
      <br><br>
      <strong class="object-name">${escapeHtml(supporter.galaxyData.name)}</strong><br>
      <p class="object-description">${escapeHtml(description.substring(0, 200))}...</p><br>
      <a href="${pageUrl}" target="_blank" rel="noopener noreferrer" class="galaxy-link">View on NASA/ESA →</a>
    `;
  }

  // Add supernova-specific information: backer's uploaded art (image / audio / video)
  // and an optional legacy/dedication message. Persistent post-burst display is a
  // separate follow-up — for now we surface the upload here in the tooltip.
  if (supporter.backer?.tier === 'supernova') {
    const artUrl = safeUrl(supporter.backer.art_url);
    if (artUrl) {
      // Try to render images inline; for non-image media (audio/video) link out.
      const isImage = /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(artUrl);
      tooltipContent += `
        <br><br>
        <strong class="object-name">A seed for the universe</strong><br>
        ${isImage
          ? `<a href="${artUrl}" target="_blank" rel="noopener noreferrer"><img src="${artUrl}" alt="${escapeHtml(supporter.backer?.name || 'supernova art')}" class="supernova-art" /></a>`
          : `<a href="${artUrl}" target="_blank" rel="noopener noreferrer" class="supernova-link">Open the work →</a>`}
      `;
    }
  }

  // Add comet-specific information: road-trip map link with the current stop name
  if (supporter.cometData) {
    const mapUrl = safeUrl(supporter.cometData.map_url);
    const stopName = supporter.cometData.road_trip_stop || 'a stop on the road';
    tooltipContent += `
      <br><br>
      <p>Comets are travelers on a road trip through the cosmos. Here's where ${escapeHtml(supporter.backer?.name)} will meet Ash on her journey:</p>
      ${mapUrl ? `<a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="comet-link">Where Ash is now: ${escapeHtml(stopName)} →</a>` : `<p class="comet-link">Where Ash is now: ${escapeHtml(stopName)}</p>`}
    `;
  }

  // Nova message (the backer's "words of encouragement"). Rendered the same
  // way the placeholder used to read, but pulls the actual transmission
  // from the supporter's data.
  if (supporter.backer.tier === 'nova' && supporter.backer.transmission) {
    tooltipContent += `
    <br><br>
    <p class="object-description">A message from ${escapeHtml(supporter.backer?.name)}:</p><br>
    <p class="object-description"><em>${escapeHtml(supporter.backer.transmission)}</em></p>
    `;
  }

  // Add close button if requested (handler attached via delegation)
  if (includeCloseButton) {
    tooltipContent += `<button type="button" class="close-btn" aria-label="Close">×</button>`;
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
      // When pinch-zoomed, only part of the wrapper is on screen;
      // visualViewport describes that part (offset and size in CSS px).
      const vv = window.visualViewport;
      const viewLeft = wrapper.scrollLeft + (vv ? vv.offsetLeft : 0);
      const viewTop = wrapper.scrollTop + (vv ? vv.offsetTop : 0);
      const viewWidth = vv ? Math.min(vv.width, wrapper.clientWidth) : wrapper.clientWidth;
      const viewHeight = vv ? Math.min(vv.height, wrapper.clientHeight) : wrapper.clientHeight;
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
  tooltip.setAttribute('aria-label', `${supporter.backer?.name || 'Anonymous'}, ${tierConfigs[supporter.backer?.tier]?.displayName || 'Supporter'}`);
};

// The supporter that opened the tooltip from the keyboard; focus returns there on close
let returnFocusTo = null;

// Move keyboard focus into the open tooltip
const focusTooltip = (opener) => {
  if (!tooltip) return;
  returnFocusTo = opener;
  tooltip.focus({ preventScroll: true });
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

// Close tooltip and unpin supporter; sprite tiers return to their first frame
const closeTooltip = () => {
  if (pinnedSupporter) {
    const element = appContext.supporterElements?.get(pinnedSupporter.id);
    if (element) {
      element.classList.remove('pinned');
      if (element.deactivateGlow) element.deactivateGlow();
      resetSprite(element);
      endSupernova(element); // remnant fades out
    }
    hideTooltip();
    pinnedSupporter = null;
    appContext.updatePinnedSupporterState?.(null);

    // If focus was in the tooltip, send it back to the supporter that opened it
    if (tooltip?.contains(document.activeElement) && returnFocusTo) {
      returnFocusTo.focus({ preventScroll: true });
    }
    returnFocusTo = null;
  }
};

// Escape closes the open tooltip
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !pinnedSupporter) return;
  if (e.target.closest?.('#search-container')) return; // search has its own Escape
  appContext.closeTooltip?.();
});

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
  focusTooltip,
  calculateTooltipPosition,
  get pinnedSupporter() { return pinnedSupporter; },
  set pinnedSupporter(val) { pinnedSupporter = val; },
  getSocialUrl,
  getSocialIcon
};
