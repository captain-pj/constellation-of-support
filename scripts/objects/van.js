import { log } from '../utils/logger.js';
import { reducedMotion } from '../utils/motion.js';

export class Van {
  constructor(canvas, ctx, worldWidth, worldHeight) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.worldWidth = worldWidth;
    this.x = worldWidth / 2; // Center of the world
    // Road surface — sits at canvas bottom by default.
    // index.html adjusts this after layout to subtract the measured
    // horizontal scrollbar height (0 on Mac, ~17px on Windows desktop).
    this.y = worldHeight;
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
    this.isBeingAbducted = false; // Suppress bounce during abduction
    this.opacity = 1; // Fades out during a reduced-motion abduction
    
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
    if (!this.isVisible || this.isBeingAbducted) return;
    if (reducedMotion()) {
      this.bounceOffset = 0; // parked: no road bumps
      return;
    }
    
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
    this.ctx.globalAlpha = this.opacity;

    // Hard-clip the canvas at this.y before any rotation so that no SVG
    // content — including the empty lower 33% of the van's viewBox — can
    // render below the road surface.  This also produces a clean lift
    // during abduction as the clip boundary rises with this.y.
    this.ctx.beginPath();
    this.ctx.rect(0, 0, this.worldWidth, this.y);
    this.ctx.clip();

    // Apply rotation if set (for UFO abduction)
    if (this.rotation !== 0) {
      this.ctx.translate(this.x, this.y);
      this.ctx.rotate(this.rotation);
      this.ctx.translate(-this.x, -this.y);
    }

    if (this.svgLoaded && this.svgImage) {
      // Scale van proportional to the visible viewport.
      // Don't rely on svgImage.width — SVGs without explicit dimensions return 0.
      const isMobile = window.innerWidth <= 768;
      const targetWidth = isMobile
        ? Math.min(320, Math.max(180, window.innerWidth * 0.55))
        : Math.min(350, Math.max(120, window.innerWidth * 0.25));

      // Preserve aspect ratio using naturalWidth/naturalHeight (works for SVGs with viewBox).
      // van.svg viewBox is "0 0 2510 1794", so fallback ratio is 1794/2510 ≈ 0.715.
      const intrinsicW = this.svgImage.naturalWidth || this.svgImage.width;
      const intrinsicH = this.svgImage.naturalHeight || this.svgImage.height;
      const aspectRatio = (intrinsicW > 0 && intrinsicH > 0)
        ? intrinsicH / intrinsicW
        : 1794 / 2510; // fallback: actual SVG viewBox ratio
      const scaledWidth = targetWidth;
      const scaledHeight = targetWidth * aspectRatio;

      // The van SVG artwork (body + wheels) fills the top ~74.8% of the viewBox
      // (max content Y = 1341 / 1794).  Positioning drawY at this.y - CONTENT_FILL*h
      // aligns the van content bottom with this.y (the road surface).  The ctx.clip()
      // above ensures the remaining ~25% of empty viewBox never renders.
      // When this.y = canvas.height the van sits on the road; during abduction
      // this.y rises and the van visually lifts off the road.
      const CONTENT_FILL = 0.75; // slightly above 74.8% for a safe pixel margin
      const drawX = this.x - scaledWidth / 2;
      const drawY = this.y - scaledHeight * CONTENT_FILL + this.bounceOffset;
      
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
