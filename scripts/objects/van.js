export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = canvas.width / 2; // Center of screen
    this.y = canvas.height + 30; // Near bottom
    this.width = 60;
    this.height = 30;
    this.bounceOffset = 0;
    this.bounceSpeed = 0.005; // Much slower bouncing
    this.bounceAmount = 3;
    this.isVisible = false;
    this.entranceDelay = 0; // 2 seconds delay before van appears
    this.svgImage = null;
    this.svgLoaded = false;
    this.bumpTime = 0;
    this.lastBump = 0;
    
    // Load the SVG
    this.loadSVG();
  }

  loadSVG() {
    this.svgImage = new Image();
    this.svgImage.onload = () => {
      this.svgLoaded = true;
      console.log('Van SVG loaded successfully', this.svgImage.width, 'x', this.svgImage.height);
    };
    this.svgImage.onerror = (error) => {
      console.error('Failed to load van SVG:', error);
      this.svgLoaded = false;
    };
    // Try the assets folder path first
    this.svgImage.src = './assets/images/van.svg';
    
    // If that fails, try the original path
    setTimeout(() => {
      if (!this.svgLoaded) {
        this.svgImage.src = './scripts/objects/SVG/Artboard 109.svg';
      }
    }, 1000);
  }

  start() {
    setTimeout(() => {
      this.isVisible = true;
    }, this.entranceDelay);
  }

  update() {
    if (!this.isVisible) return;

    // Bumpy animation instead of smooth sine wave
    this.bumpTime += 0.02;
    
    // Create random bumps at irregular intervals
    if (Math.random() < 0.1) { // 10% chance each frame
      this.lastBump = Math.random() * 8 - 4; // Random bump between -4 and +4
    }
    
    // Smoothly return to center with some randomness
    this.bounceOffset = this.lastBump * Math.exp(-this.bumpTime * 0.1) + 
                       (Math.random() - 0.5) * 2; // Add small random jitter
    
    // Reset bump time occasionally
    if (this.bumpTime > 50) {
      this.bumpTime = 0;
    }
  }

  draw() {
    if (!this.isVisible) return;

    this.ctx.save();
    
    // Set global composite operation to ensure van is on top
    this.ctx.globalCompositeOperation = 'source-over';
    
    if (this.svgLoaded && this.svgImage) {
      // Draw the SVG van
      const scale = 1.2; // Much larger scale (was 0.08)
      const scaledWidth = this.svgImage.width * scale;
      const scaledHeight = this.svgImage.height * scale;
      
      // Calculate position with bounce
      const drawX = this.x - scaledWidth / 2; // Center the van
      const drawY = this.y - scaledHeight + this.bounceOffset;
      
      // Use darker blend mode for night scene
      this.ctx.globalCompositeOperation = 'multiply';
      this.ctx.globalAlpha = 0.7; // Slightly darker
      
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
      
      // Reset blend mode
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.globalAlpha = 1.0;
      
      // Add headlight glow only at the front
      this.ctx.shadowColor = 'rgba(255, 255, 200, 0.4)';
      this.ctx.shadowBlur = 15;
      this.ctx.fillStyle = 'rgba(255, 255, 200, 0.2)';
      this.ctx.fillRect(drawX + scaledWidth - 20, drawY + scaledHeight * 0.3, 25, scaledHeight * 0.4);
      this.ctx.shadowBlur = 0;
      
    } else {
      // Fallback to drawn van if SVG fails to load
      this.drawFallbackVan();
    }
    
    // Add exhaust effect
    if (Math.random() > 0.8) {
      this.ctx.fillStyle = 'rgba(100, 100, 100, 0.8)';
      this.ctx.fillRect(this.x - 15, this.y + 10, 12, 4);
    }
    
    this.ctx.restore();
  }

  drawFallbackVan() {
    // Calculate position with bounce
    const drawX = this.x - this.width / 2;
    const drawY = this.y - this.height + this.bounceOffset;
    
    // Make the fallback van much larger
    const scale = 8; // Much larger scale (was 2)
    const scaledWidth = this.width * scale;
    const scaledHeight = this.height * scale;
    const scaledDrawX = this.x - scaledWidth / 2;
    const scaledDrawY = this.y - scaledHeight + this.bounceOffset;
    
    // Van body (darker for night scene)
    this.ctx.fillStyle = '#2a4a6a'; // Darker blue
    this.ctx.fillRect(scaledDrawX, scaledDrawY, scaledWidth, scaledHeight);
    
    // Van roof (darker)
    this.ctx.fillStyle = '#1a3a5a'; // Darker blue
    this.ctx.fillRect(scaledDrawX + 10, scaledDrawY - 30, scaledWidth - 20, 30);
    
    // Windows (darker but still visible)
    this.ctx.fillStyle = '#4a6a8a'; // Darker but still blue
    this.ctx.fillRect(scaledDrawX + 16, scaledDrawY - 24, 24, 16);
    this.ctx.fillRect(scaledDrawX + 50, scaledDrawY - 24, 24, 16);
    
    // Headlights (brighter for contrast)
    this.ctx.fillStyle = '#ffffaa'; // Warmer yellow
    this.ctx.fillRect(scaledDrawX + scaledWidth - 10, scaledDrawY + 10, 6, 16);
    this.ctx.fillRect(scaledDrawX + scaledWidth - 10, scaledDrawY + 34, 6, 16);
    
    // Wheels
    this.drawWheel(scaledDrawX + 24, scaledDrawY + scaledHeight - 10);
    this.drawWheel(scaledDrawX + scaledWidth - 24, scaledDrawY + scaledHeight - 10);
    
    // Add headlight glow for fallback van
    this.ctx.shadowColor = 'rgba(255, 255, 200, 0.4)';
    this.ctx.shadowBlur = 15;
    this.ctx.fillStyle = 'rgba(255, 255, 200, 0.2)';
    this.ctx.fillRect(scaledDrawX + scaledWidth - 15, scaledDrawY + 5, 20, scaledHeight - 10);
    this.ctx.shadowBlur = 0;
  }

  drawWheel(x, y) {
    this.ctx.save();
    this.ctx.translate(x, y);
    
    // Wheel rim
    this.ctx.fillStyle = '#333';
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Wheel spokes
    this.ctx.strokeStyle = '#666';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      this.ctx.save();
      this.ctx.rotate((Math.PI / 2) * i);
      this.ctx.beginPath();
      this.ctx.moveTo(-6, 0);
      this.ctx.lineTo(6, 0);
      this.ctx.stroke();
      this.ctx.restore();
    }
    
    this.ctx.restore();
  }
}
