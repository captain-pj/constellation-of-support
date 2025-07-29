export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = canvas.width / 2; // Center of screen
    this.y = canvas.height - 20; // Near bottom but within canvas bounds
    this.width = 100;
    this.height = 60;
    this.bounceOffset = 0;
    this.bounceSpeed = 0.01; // Much slower bouncing
    this.bounceAmount = 3;
    this.isVisible = false;
    this.entranceDelay = 0; // 2 seconds delay before van appears
    this.bumpTime = 0;
    this.lastBump = 0;
    
    // Load SVG
    this.svgImage = new Image();
    this.svgLoaded = false;
    this.svgImage.onload = () => {
      this.svgLoaded = true;
      console.log('Van SVG loaded successfully!');
    };
    this.svgImage.onerror = () => {
      console.log('Failed to load van SVG, will show nothing');
    };
    this.svgImage.src = './assets/images/van.svg';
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
    if (!this.isVisible) {
      console.log('Van not visible yet');
      return;
    }

    console.log('Van is visible, attempting to draw...');
    console.log('SVG loaded:', this.svgLoaded);
    console.log('SVG image exists:', !!this.svgImage);

    this.ctx.save();
    
    // Set global composite operation to ensure van is on top
    this.ctx.globalCompositeOperation = 'source-over';
    
    if (this.svgLoaded && this.svgImage) {
      // Draw the SVG van with responsive scaling based on window size
      const baseScale = 1.2;
      const mobileScale = 0.8; // Bigger for mobile Chrome/Firefox (was 0.3)
      const safariScale = 0.15; // Much smaller for Safari
      const isMobile = window.innerWidth < 768; // Use window width for mobile detection
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      
      // Determine scale based on browser and device
      let scale = baseScale;
      if (isSafari) {
        scale = safariScale; // Safari gets smaller scale on all devices
      } else if (isMobile) {
        scale = mobileScale; // Other mobile browsers get bigger scale
      }
      
      const scaledWidth = this.svgImage.width * scale;
      const scaledHeight = this.svgImage.height * scale;
      
      // Calculate position with bounce - ensure it's at the bottom and on screen
      const drawX = this.x - scaledWidth / 2; // Center the van horizontally
      const drawY = this.y - scaledHeight + this.bounceOffset; // At bottom with bounce
      
      // Debug logging
      console.log('Van Debug:', {
        windowWidth: window.innerWidth,
        canvasWidth: this.canvas.width,
        canvasHeight: this.canvas.height,
        isMobile: isMobile,
        isSafari: isSafari,
        userAgent: navigator.userAgent,
        scale: scale,
        svgWidth: this.svgImage.width,
        svgHeight: this.svgImage.height,
        scaledWidth: scaledWidth,
        scaledHeight: scaledHeight,
        x: this.x,
        y: this.y,
        drawX: drawX,
        drawY: drawY,
        bounceOffset: this.bounceOffset,
        isOnScreen: drawX >= 0 && drawY >= 0 && drawX + scaledWidth <= this.canvas.width && drawY + scaledHeight <= this.canvas.height
      });
      
      // Draw a red rectangle to show where the van should be
      this.ctx.fillStyle = 'red';
      this.ctx.fillRect(drawX, drawY, scaledWidth, scaledHeight);
      
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
    } else {
      console.log('SVG not loaded or image missing');
    }
    
    // Add exhaust effect
    if (Math.random() > 0.8) {
      this.ctx.fillStyle = 'rgba(100, 100, 100, 0.8)';
      this.ctx.fillRect(this.x - 15, this.y + 10, 12, 4);
    }
    
    this.ctx.restore();
  }
}
