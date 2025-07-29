export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = canvas.width / 2; // Center of screen
    this.y = canvas.height + 40; // Near bottom
    this.width = 60;
    this.height = 30;
    this.bounceOffset = 0;
    this.bounceSpeed = 0.01; // Much slower bouncing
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
    
    this.bumpTime += 0.01; // Slower animation (was 0.02)
    
    // Random bumps - less frequent and less intense
    if (Math.random() < 0.05) { // Less frequent (was 0.1)
      this.lastBump = Math.random() * 4 - 2; // Smaller bumps (was 8 - 4)
    }
    
    // Bounce with exponential decay - reduce constant vibration
    this.bounceOffset = this.lastBump * Math.exp(-this.bumpTime * 0.1) + (Math.random() - 0.5) * 0.5; // Much less jitter (was 2)
    
    // Reset bump time periodically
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
      // Draw the SVG van with responsive scaling
      const baseScale = 1.2;
      const mobileScale = 0.4; // Much smaller for mobile
      const isMobile = window.innerWidth < 768; // Mobile breakpoint
      const scale = isMobile ? mobileScale : baseScale;
      
      const scaledWidth = this.svgImage.width * scale;
      const scaledHeight = this.svgImage.height * scale;
      
      // Calculate position with bounce
      const drawX = this.x - scaledWidth / 2; // Center the van
      const drawY = this.y - scaledHeight + this.bounceOffset;
      
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
    }
    // No fallback van - if SVG doesn't load, show nothing
    
    // Add exhaust effect
    if (Math.random() > 0.8) {
      this.ctx.fillStyle = 'rgba(100, 100, 100, 0.8)';
      this.ctx.fillRect(this.x - 15, this.y + 10, 12, 4);
    }
    
    this.ctx.restore();
  }
}
