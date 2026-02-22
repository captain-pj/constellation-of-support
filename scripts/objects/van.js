import { log } from '../utils/logger.js';

export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = canvas.width / 2; // Center of screen
    this.y = canvas.height + 40; // Near the bottom of the canvas, not below it
    this.width = 100;
    this.height = 60;
    this.bounceOffset = 0;
    this.bounceSpeed = 0.01; // Much slower bouncing
    this.bounceAmount = 3;
    this.isVisible = false;
    this.entranceDelay = 0; // 2 seconds delay before van appears
    this.bumpTime = 0;
    this.lastBump = 0;
    this.rotation = 0; // For UFO abduction rotation effect
    
    // Load SVG
    this.svgImage = new Image();
    this.svgLoaded = false;
    this.svgImage.onload = () => {
      this.svgLoaded = true;
    };
    this.svgImage.onerror = () => {
      log('Failed to load van SVG, will show nothing');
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
    
    this.bumpTime += 0.01;

    // bumps
    if (Math.random() < 0.05) { 
      this.lastBump = Math.random() * 4 - 2; 
    }
    
    // Bounce with exponential decay - reduce constant vibration
    this.bounceOffset = this.lastBump * Math.exp(-this.bumpTime * 0.1) + (Math.random() - 0.5) * 0.5;
    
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
    
    // Apply rotation if set (for UFO abduction)
    if (this.rotation !== 0) {
      this.ctx.translate(this.x, this.y + this.bounceOffset);
      this.ctx.rotate(this.rotation);
      this.ctx.translate(-this.x, -(this.y + this.bounceOffset));
    }
    
    if (this.svgLoaded && this.svgImage) {
      // Scale van so it always looks proportional to the visible viewport.
      // Target: van should be roughly 20-25% of the viewport width.
      const viewportWidth = window.innerWidth;
      const targetWidth = Math.max(80, viewportWidth * 0.22); // 22% of viewport, min 80px
      const scale = targetWidth / this.svgImage.width;

      const scaledWidth = this.svgImage.width * scale;
      const scaledHeight = this.svgImage.height * scale;
      
      // Calculate position with bounce - ensure it's at the bottom and on screen
      const drawX = this.x - scaledWidth / 2; // Center the van horizontally
      const drawY = this.y - scaledHeight + this.bounceOffset; // At bottom with bounce
      
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
    }
    
    this.ctx.restore();
  }
}
