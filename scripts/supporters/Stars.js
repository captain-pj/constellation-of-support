 export const starSupporter = (ctx, x, y, radius, color, star, hoveredStar, pinnedStar) => {
 
    // Calculate target zoom factor based on hover/pin state
    let targetZoomFactor = 1;
    if (star === hoveredStar || star === pinnedStar) {
      targetZoomFactor = 2.0; // Zoom in when hovered or pinned
    }

    // Smooth zoom animation
    if (!star.currentZoomFactor) {
      star.currentZoomFactor = 1;
    }

    const zoomSpeed = 0.15; 
    star.currentZoomFactor +=
      (targetZoomFactor - star.currentZoomFactor) * zoomSpeed;

    const displayRadius = radius * star.currentZoomFactor;
    const outerRadius = displayRadius;
    const innerRadius = displayRadius * 0.5;

    // Draw glow effect when zoomed
    if (star.currentZoomFactor > 1.1) {
      const glowRadius = outerRadius * 4;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.5, color + '60');
      gradient.addColorStop(1, 'transparent');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw the star
    ctx.fillStyle = color;
    ctx.beginPath();

    // Start from the top point
    ctx.moveTo(x, y - outerRadius);

    // Draw the four points
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2; // 0, 90, 180, 270 degrees

      // Outer point
      const outerX = x + Math.cos(angle) * outerRadius;
      const outerY = y + Math.sin(angle) * outerRadius;

      // Inner point (between outer points)
      const innerAngle = angle + Math.PI / 4; // 45 degrees offset
      const innerX = x + Math.cos(innerAngle) * innerRadius;
      const innerY = y + Math.sin(innerAngle) * innerRadius;

      ctx.lineTo(outerX, outerY);
      ctx.lineTo(innerX, innerY);
    }

    ctx.closePath();
    ctx.fill();
  }