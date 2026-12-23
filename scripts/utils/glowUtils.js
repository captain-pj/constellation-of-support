// glowUtils.js — Shared glow functionality for supporter tiers.
// Single module: use createGlowFunctions (optional 4th arg) or createCometGlowFunctions for comet.

/**
 * Create activateGlow / deactivateGlow on the element.
 * - 3 args (element, color, size): glow is applied on the element itself (boxShadow + border). Used by supernova, ufo.
 * - 4 args (element, color, size, glowElement): glow is applied on a separate glowElement (radial-gradient + boxShadow).
 *   Attaches mouseenter/mouseleave on element to drive glow. Used by star, nebula, galaxy.
 *   glowScale: how big the glow element grows, relative to size (default 1.2).
 */
export function createGlowFunctions(element, color, size, glowElement, { glowScale = 1.2 } = {}) {
  if (glowElement) {
    // Glow-element mode: radial gradient on a separate element, with hover listeners
    let isHovered = false;

    const activateGlow = () => {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      glowElement.style.width = `${size * glowScale}px`;
      glowElement.style.height = `${size * glowScale}px`;
      glowElement.style.background = `radial-gradient(circle, rgba(${r}, ${g}, ${b}, 0.3) 0%, transparent 70%)`;
      glowElement.style.boxShadow = `0 0 30px rgba(${r}, ${g}, ${b}, 0.6)`;
      if (glowElement.dataset.animation) {
        glowElement.style.animation = glowElement.dataset.animation;
      }
    };

    const deactivateGlow = () => {
      glowElement.style.width = '1px';
      glowElement.style.height = '1px';
      glowElement.style.background = 'transparent';
      glowElement.style.boxShadow = 'none';
      glowElement.style.animation = 'none';
    };

    element.activateGlow = activateGlow;
    element.deactivateGlow = deactivateGlow;

    element.addEventListener('mouseenter', () => {
      isHovered = true;
      if (!element.classList.contains('pinned')) activateGlow();
    });
    element.addEventListener('mouseleave', () => {
      isHovered = false;
      if (!element.classList.contains('pinned')) deactivateGlow();
    });

    return { activateGlow, deactivateGlow };
  }

  // Inline mode: glow on the element itself (boxShadow + border)
  const originalBoxShadow = element.style.boxShadow || 'none';
  const originalBorder = element.style.border || 'none';

  element.activateGlow = () => {
    element.style.boxShadow = `0 0 15px ${color}, 0 0 25px rgba(255, 255, 255, 0.3)`;
    element.style.border = `2px solid rgba(255, 255, 255, 0.6)`;
  };

  element.deactivateGlow = () => {
    element.style.boxShadow = originalBoxShadow;
    element.style.border = originalBorder;
  };
}

/**
 * Comet-specific glow: glowElement gets box-shadow only (no background).
 * Deactivate keeps glowElement at size×size so the comet image stays contained.
 */
export function createCometGlowFunctions(element, color, size, glowElement) {
  let isHovered = false;

  const activateGlow = () => {
    if (glowElement) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      glowElement.style.width = `${size * 1.2}px`;
      glowElement.style.height = `${size * 1.2}px`;
      glowElement.style.boxShadow = `0 0 30px rgba(${r}, ${g}, ${b}, 0.6)`;
      glowElement.style.background = 'transparent';
    }
  };

  const deactivateGlow = () => {
    if (glowElement) {
      glowElement.style.width = `${size}px`;
      glowElement.style.height = `${size}px`;
      glowElement.style.background = 'transparent';
      glowElement.style.boxShadow = 'none';
    }
  };

  element.activateGlow = activateGlow;
  element.deactivateGlow = deactivateGlow;

  if (glowElement) {
    element.addEventListener('mouseenter', () => {
      isHovered = true;
      if (!element.classList.contains('pinned')) activateGlow();
    });
    element.addEventListener('mouseleave', () => {
      isHovered = false;
      if (!element.classList.contains('pinned')) deactivateGlow();
    });
  }

  return { activateGlow, deactivateGlow };
}
