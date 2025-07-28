// Tooltip.js - Modular tooltip logic for canvas-based starfield

// Platform URL generation
function getPlatformUrl(handle, platform) {
  // Handle missing or invalid data
  if (
    !handle ||
    !platform ||
    typeof handle !== 'string' ||
    typeof platform !== 'string'
  ) {
    return null;
  }

  const cleanHandle = handle.replace('@', '');

  switch (platform.toLowerCase()) {
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'x':
    case 'twitter':
      return `https://x.com/${cleanHandle}`;
    case 'tiktok':
      return `https://tiktok.com/@${cleanHandle}`;
    case 'youtube':
      return `https://youtube.com/@${cleanHandle}`;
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
      return null; // No link for unknown platforms
  }
}

// Get platform icon
function getPlatformIcon(platform) {
  if (!platform || typeof platform !== 'string') {
    return '<i class="social-icon fas fa-link"></i>';
  }

  const platformLower = platform.toLowerCase();

  switch (platformLower) {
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
}

// Preload social media icons - no longer needed with Unicode symbols
function preloadIcons() {
  console.log('Icons are now Unicode symbols - no preloading needed');
}

// State
let pinnedStar = null;
let justClosed = false;
let currentTooltipStar = null;
let currentTooltipPinned = false;

// DOM
const tooltip = document.getElementById('tooltip');

function showTooltip(star, isPinned, canvas, wrapper, movingObjects, getPlatformIcon) {
  const rect = canvas.getBoundingClientRect();
  const scrollX = wrapper.scrollLeft;
  const scrollY = wrapper.scrollTop;
  const parallaxStrength = 0.8;

  // Calculate star position on screen
  const offsetX = scrollX * 0.9 * parallaxStrength;
  const offsetY = scrollY * 0.9 * parallaxStrength;
  let x = star.x - offsetX;
  let y = star.y - offsetY;

  // For moving objects, use their current position
  if (star.backer.tier === 'comet' || star.backer.tier === 'ufo') {
    const movingObject = movingObjects.find((obj) => obj.star === star);
    if (movingObject) {
      x = movingObject.currentX - offsetX;
      y = movingObject.currentY - offsetY;
    }
  }

  // Position tooltip near the star (tier-specific positioning)
  let tooltipOffsetX = 35; // Default for stars
  if (star.backer.tier === 'nebula' || star.backer.tier === 'galaxy') {
    tooltipOffsetX = 100;
  } else if (star.backer.tier === 'nova') {
    tooltipOffsetX = 50;
  } else if (star.backer.tier === 'supernova') {
    tooltipOffsetX = 60;
  } else if (star.backer.tier === 'comet') {
    tooltipOffsetX = 45;
  } else if (star.backer.tier === 'ufo') {
    tooltipOffsetX = 70;
  }

  const tooltipX = rect.left + x + tooltipOffsetX;
  const tooltipY =
    rect.top +
    y -
    (star.backer.tier === 'nebula' || star.backer.tier === 'galaxy'
      ? 50
      : star.backer.tier === 'nova' || star.backer.tier === 'supernova'
      ? 45
      : star.backer.tier === 'comet' || star.backer.tier === 'ufo'
      ? 40
      : 70);

  tooltip.style.display = 'none';

  const socialIcon = getPlatformIcon(star.backer.socialplatform);
  const socialText =
    star.backer.socialhandle && star.platformUrl
      ? `<em class="social-link" data-url="${star.platformUrl}">${socialIcon}${star.backer.socialhandle}</em>`
      : star.backer.socialhandle
      ? `<em>${star.backer.socialhandle}</em>`
      : '';

  // Add nebula attribution for nebula tier supporters
  let nebulaText = '';
  if (star.backer.tier === 'nebula' && star.nebulaData) {
    nebulaText = `<div class="nebula-info"><em class="nebula-link" data-url="${
      star.nebulaData.fullImage || star.nebulaData.image
    }">📷 ${star.nebulaData.name}</em></div>`;
  }

  // Add galaxy attribution for galaxy tier supporters
  let galaxyText = '';
  if (star.backer.tier === 'galaxy' && star.galaxyData) {
    galaxyText = `<div class="nebula-info"><em class="nebula-link" data-url="${
      star.galaxyData.fullImage || star.galaxyData.image
    }">📷 ${star.galaxyData.name}</em></div>`;
  }

  tooltip.innerHTML = `
    <div class="close-btn" style="display: none;">&times;</div>
    <strong>${star.backer.name}</strong>
    ${socialText}
    ${nebulaText}
    ${galaxyText}
    <div class="tier">${star.backer.tier}</div>
  `;

  tooltip.style.left = tooltipX + 'px';
  tooltip.style.top = tooltipY + 'px';
  tooltip.style.display = 'block';

  // Show/hide close button without replacing content
  const closeBtnElement = tooltip.querySelector('.close-btn');
  if (closeBtnElement) {
    closeBtnElement.style.display = isPinned ? 'flex' : 'none';
  }

  // Add event listeners for social links
  const socialLinks = tooltip.querySelectorAll('.social-link');
  socialLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.stopPropagation();
      window.open(link.dataset.url, '_blank');
    });
  });

  // Add event listeners for nebula links
  const nebulaLinks = tooltip.querySelectorAll('.nebula-link');
  nebulaLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.stopPropagation();
      window.open(link.dataset.url, '_blank');
    });
  });

  // Add event listener for close button
  const closeButton = tooltip.querySelector('.close-btn');
  if (closeButton) {
    closeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      pinnedStar = null;
      tooltip.style.display = 'none';
      tooltip.classList.remove('pinned');
      currentTooltipStar = null;
      currentTooltipPinned = false;
      justClosed = true;
      setTimeout(() => {
        justClosed = false;
      }, 300);
    });
    closeButton.addEventListener('touchend', (e) => {
      e.stopPropagation();
      pinnedStar = null;
      tooltip.style.display = 'none';
      tooltip.classList.remove('pinned');
      currentTooltipStar = null;
      currentTooltipPinned = false;
      justClosed = true;
      setTimeout(() => {
        justClosed = false;
      }, 300);
    });
  }
}

function updateTooltipPosition(star, canvas, wrapper, movingObjects) {
  const rect = canvas.getBoundingClientRect();
  const scrollX = wrapper.scrollLeft;
  const scrollY = wrapper.scrollTop;
  const parallaxStrength = 0.8;
  const offsetX = scrollX * 0.9 * parallaxStrength;
  const offsetY = scrollY * 0.9 * parallaxStrength;
  let x = star.x - offsetX;
  let y = star.y - offsetY;
  if (star.backer.tier === 'comet' || star.backer.tier === 'ufo') {
    const movingObject = movingObjects.find((obj) => obj.star === star);
    if (movingObject) {
      x = movingObject.currentX - offsetX;
      y = movingObject.currentY - offsetY;
    }
  }
  let tooltipOffsetX = 35;
  if (star.backer.tier === 'nebula' || star.backer.tier === 'galaxy') {
    tooltipOffsetX = 100;
  } else if (star.backer.tier === 'nova') {
    tooltipOffsetX = 50;
  } else if (star.backer.tier === 'supernova') {
    tooltipOffsetX = 60;
  } else if (star.backer.tier === 'comet') {
    tooltipOffsetX = 45;
  } else if (star.backer.tier === 'ufo') {
    tooltipOffsetX = 70;
  }
  const tooltipX = rect.left + x + tooltipOffsetX;
  const tooltipY =
    rect.top +
    y -
    (star.backer.tier === 'nebula' || star.backer.tier === 'galaxy'
      ? 50
      : star.backer.tier === 'nova' || star.backer.tier === 'supernova'
      ? 45
      : star.backer.tier === 'comet' || star.backer.tier === 'ufo'
      ? 40
      : 70);
  tooltip.style.left = tooltipX + 'px';
  tooltip.style.top = tooltipY + 'px';
}

function hideTooltip() {
  tooltip.style.display = 'none';
  tooltip.classList.remove('pinned');
  currentTooltipStar = null;
  currentTooltipPinned = false;
}

function updateTooltip(star, canvas, wrapper, movingObjects, getPlatformIcon) {
  if (justClosed) {
    if (tooltip.style.display !== 'none') {
      hideTooltip();
    }
    return;
  }
  if (pinnedStar) {
    if (currentTooltipStar !== pinnedStar || !currentTooltipPinned) {
      showTooltip(pinnedStar, true, canvas, wrapper, movingObjects, getPlatformIcon);
      currentTooltipStar = pinnedStar;
      currentTooltipPinned = true;
    } else {
      updateTooltipPosition(pinnedStar, canvas, wrapper, movingObjects);
    }
  } else if (star && star.backer) {
    if (currentTooltipStar !== star || currentTooltipPinned) {
      showTooltip(star, false, canvas, wrapper, movingObjects, getPlatformIcon);
      currentTooltipStar = star;
      currentTooltipPinned = false;
    } else {
      updateTooltipPosition(star, canvas, wrapper, movingObjects);
    }
  } else {
    if (tooltip.style.display !== 'none') {
      hideTooltip();
    }
  }
}

export default {
  showTooltip,
  updateTooltip,
  updateTooltipPosition,
  hideTooltip,
  get pinnedStar() { return pinnedStar; },
  set pinnedStar(val) { pinnedStar = val; },
  get justClosed() { return justClosed; },
  set justClosed(val) { justClosed = val; },
  getPlatformUrl,
  getPlatformIcon,
  preloadIcons
}; 