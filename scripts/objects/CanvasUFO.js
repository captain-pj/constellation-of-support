// Canvas-based UFO for abduction sequences
import { log } from '../utils/logger.js';

export class CanvasUFO {
  constructor(canvas, ctx, worldWidth, worldHeight) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.worldHeight = worldHeight;
    
    // UFO properties (world coordinates)
    this.x = worldWidth / 2;
    this.y = -200; // Start above screen
    this.targetY = 600; // Hover position above van
    // The source PNG is 400 x 220 (aspect ratio ~1.818). Match that aspect when
    // drawing so the UFO doesn't get stretched vertically (was 700x440 = 1.591).
    this.width = 700;
    this.height = Math.round(this.width * (220 / 400)); // = 385, preserves source aspect
    // The visible UFO occupies roughly the top 70% of the source image (the
    // remaining ~30% is transparent padding below the saucer). Use this fraction
    // when positioning the tractor beam so it appears to connect to the bottom
    // of the actual ship instead of the bottom of the transparent bounding box.
    this.visibleBottomFraction = 0.70;
    this.isVisible = false;
    this.isAbducting = false;
    
    // Animation states
    this.state = 'hidden'; // hidden, entering, hovering, abducting, exiting
    this.animationProgress = 0;
    this.animationSpeed = 0.02; // Slow, dramatic animations
    
    // Tractor beam properties
    this.beamVisible = false;
    this.beamOpacity = 0;
    this.beamPulse = 0;
    
    // Load custom UFO SVG
    this.svgImage = new Image();
    this.svgLoaded = false;
    this.svgImage.onload = () => {
      this.svgLoaded = true;
      log('🛸 Canvas UFO loaded custom UFO SVG');
    };
    this.svgImage.onerror = () => {
      log('❌ Failed to load UFO image, will draw simple shape');
    };
    this.svgImage.src = './assets/images/ufo_optimized.png';
  }
  
  // Start the abduction sequence - returns a Promise that resolves when complete
  startAbduction(vanInstance) {
    return new Promise((resolve) => {
      log('🛸 Starting canvas-based UFO abduction sequence');
      this.isVisible = true;
      this.isAbducting = true;
      this.state = 'entering';
      this.animationProgress = 0;
      this.targetVan = vanInstance;
      this.abductionResolve = resolve; // Store resolve function

      // Keep the van visible — it should appear to be lifted into the UFO.
      // Store the original Y so we can interpolate cleanly and restore later.
      this._vanOriginalY = vanInstance.y;

      // Freeze road bounce so the van sits perfectly still while the beam charges.
      vanInstance.isBeingAbducted = true;
      vanInstance.bounceOffset = 0;

      // Show the top canvas to render UFO above DOM supporters
      this.canvas.style.display = 'block';
      log('🎯 Top canvas shown for UFO abduction');

      // Position UFO above the van
      this.x = vanInstance.x;
      this.targetY = vanInstance.y - 500; // Hover 300px above van
    });
  }
  
  update() {
    if (!this.isVisible) return;
    
    switch (this.state) {
      case 'entering':
        this.updateEntering();
        break;
      case 'hovering':
        this.updateHovering();
        break;
      case 'abducting':
        this.updateAbducting();
        break;
      case 'exiting':
        this.updateExiting();
        break;
    }
    
    // Update beam pulse for animation
    this.beamPulse += 0.1;
  }
  
  updateEntering() {
    // UFO descends from above
    this.animationProgress += this.animationSpeed;
    
    // Smooth easing function
    const easeOut = 1 - Math.pow(1 - this.animationProgress, 3);
    this.y = -200 + (this.targetY + 200) * easeOut;
    
    if (this.animationProgress >= 1) {
      this.state = 'hovering';
      this.animationProgress = 0;
      log('🛸 UFO reached hover position, activating tractor beam in 2 seconds...');
      
      // Wait 2 seconds before activating beam
      setTimeout(() => {
        if (this.state === 'hovering') {
          this.beamVisible = true;
          this.state = 'abducting';
          this.animationProgress = 0;
          log('🔦 Tractor beam activated');
        }
      }, 2000);
    }
  }
  
  updateHovering() {
    // Gentle hovering motion
    const hoverOffset = Math.sin(Date.now() * 0.001) * 3;
    this.y = this.targetY + hoverOffset;
  }
  
  updateAbducting() {
    // Fade in tractor beam
    if (this.beamOpacity < 1) {
      this.beamOpacity += 0.02;
    }

    this.animationProgress += this.animationSpeed * 0.5; // Slower progression

    if (this.animationProgress >= 0.5 && this.targetVan) {
      const liftProgress = (this.animationProgress - 0.5) * 2; // 0 → 1
      const easeIn = liftProgress * liftProgress;

      // Use stored original Y as fixed start — never re-read targetVan.y or the
      // interpolation compounds incorrectly across frames.
      const startY = this._vanOriginalY;
      // End at the visible underside of the saucer (the same point the beam
      // attaches to), not the bottom of the transparent bounding box.
      const ufoTop = this.targetY - this.height / 2;
      const endY = ufoTop + this.height * this.visibleBottomFraction;

      this.targetVan.y = startY + (endY - startY) * easeIn;
      this.targetVan.rotation = easeIn * 0.15; // Gentle tilt

      // Hide van only once it reaches the UFO (looks like it's absorbed)
      if (liftProgress >= 0.95) {
        this.targetVan.isVisible = false;
      }
    }

    if (this.animationProgress >= 1) {
      this.targetVan.isVisible = false; // Ensure hidden before exit phase
      this.state = 'exiting';
      this.animationProgress = 0;
      log('🛸 Van captured, UFO exiting...');
    }
  }
  
  updateExiting() {
    this.animationProgress += this.animationSpeed;

    // UFO flies up and off screen — van is already hidden inside it
    const easeIn = this.animationProgress * this.animationProgress;
    this.y = this.targetY - 800 * easeIn;

    // Fade out beam
    this.beamOpacity = Math.max(0, this.beamOpacity - 0.04);

    if (this.animationProgress >= 1) {
      this.finishAbduction();
    }
  }
  
  finishAbduction() {
    log('🛸 Abduction sequence complete');
    this.isVisible = false;
    this.isAbducting = false;
    this.state = 'hidden';
    this.beamVisible = false;
    this.beamOpacity = 0;

    // Unfreeze bounce now that van is hidden (restoreVan will re-enable it)
    if (this.targetVan) {
      this.targetVan.isBeingAbducted = false;
    }

    // Hide the top canvas to restore DOM interactions
    this.canvas.style.display = 'none';
    log('🎯 Top canvas hidden - DOM interactions restored');

    // Resolve the Promise immediately — the caller (ufo.js) is responsible for
    // calling restoreVan() after the takeover screen finishes.
    if (this.abductionResolve) {
      this.abductionResolve();
      this.abductionResolve = null;
    }
  }

  // Called by ufo.js after the takeover screen has finished
  restoreVan() {
    if (this.targetVan) {
      this.targetVan.y = this._vanOriginalY ?? this.worldHeight;
      this.targetVan.rotation = 0;
      this.targetVan.bounceOffset = 0;
      this.targetVan.bumpTime = 0;
      this.targetVan.lastBump = 0;
      this.targetVan.isBeingAbducted = false;
      this.targetVan.isVisible = true;
      log('🚐 Van reappeared at the bottom');
    }
  }
  
  draw() {
    if (!this.isVisible) return;
    
    this.ctx.save();
    
    // Draw tractor beam first (behind UFO)
    if (this.beamVisible && this.targetVan) {
      this.drawTractorBeam();
    }
    
    // Draw UFO
    this.drawUFO();
    
    this.ctx.restore();
  }
  
  drawTractorBeam() {
    // Start the beam at the visible bottom of the UFO ship (not the bottom of
    // the transparent bounding box, which would leave a noticeable gap).
    const ufoTop = this.y - this.height / 2;
    const beamTop = ufoTop + this.height * this.visibleBottomFraction;
    const beamBottom = this.targetVan.y;
    const beamHeight = beamBottom - beamTop;

    if (beamHeight <= 0) return;

    // Pulsing opacity
    const pulseOpacity = this.beamOpacity * (0.6 + 0.4 * Math.sin(this.beamPulse));

    this.ctx.save();
    this.ctx.globalAlpha = pulseOpacity;

    // Create gradient for beam
    const gradient = this.ctx.createLinearGradient(this.x, beamTop, this.x, beamBottom);
    gradient.addColorStop(0, 'rgba(129, 179, 255, 0.8)');
    gradient.addColorStop(0.5, 'rgba(72, 96, 255, 0.4)');
    gradient.addColorStop(1, 'rgba(180, 255, 255, 0.6)');

    // Widen the beam's top so it visually attaches to the underside of the
    // saucer (was 40px wide, now 80px) and proportionally widen the bottom.
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.moveTo(this.x - 40, beamTop);    // Top left
    this.ctx.lineTo(this.x + 40, beamTop);    // Top right
    this.ctx.lineTo(this.x + 100, beamBottom); // Bottom right
    this.ctx.lineTo(this.x - 100, beamBottom); // Bottom left
    this.ctx.closePath();
    this.ctx.fill();

    // Add pulsing outline
    this.ctx.strokeStyle = 'rgba(72, 96, 255, 0.4)';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();

    this.ctx.restore();
  }
  
  drawUFO() {
    this.ctx.save();
    this.ctx.translate(this.x, this.y);
    
    if (this.svgLoaded) {
      // Draw custom UFO SVG
      // Scale to fit our defined UFO dimensions (200x120)
      this.ctx.drawImage(
        this.svgImage,
        -this.width / 2,
        -this.height / 2,
        this.width,
        this.height
      );
    } else {
      // Fallback: draw simple UFO shape
      this.drawSimpleUFO();
    }
    
    this.ctx.restore();
  }
  
  drawSimpleUFO() {
    // Main body (ellipse)
    this.ctx.fillStyle = '#666666';
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, this.width / 2, this.height / 4, 0, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Top dome
    this.ctx.fillStyle = '#888888';
    this.ctx.beginPath();
    this.ctx.ellipse(0, -this.height / 8, this.width / 3, this.height / 6, 0, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Lights around the rim
    const lightCount = 8;
    for (let i = 0; i < lightCount; i++) {
      const angle = (i / lightCount) * Math.PI * 2;
      const lightX = Math.cos(angle) * (this.width / 2.5);
      const lightY = Math.sin(angle) * (this.height / 8);
      
      this.ctx.fillStyle = `hsl(${(i * 45) % 360}, 100%, 70%)`;
      this.ctx.beginPath();
      this.ctx.arc(lightX, lightY, 4, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }
}
