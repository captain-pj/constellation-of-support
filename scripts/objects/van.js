export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = canvas.width / 2; // Center of screen
    this.y = canvas.height - 100; // Near bottom
    this.width = 60;
    this.height = 30;
    this.bounceOffset = 0;
    this.bounceSpeed = 0.05;
    this.bounceAmount = 3;
    this.isVisible = false;
    this.entranceDelay = 2000; // 2 seconds delay before van appears
    this.svgImage = null;
    this.svgLoaded = false;
    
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
    // Try the correct path for the deployed site
    this.svgImage.src = './scripts/objects/SVG/Artboard 109.svg';
  }

  start() {
    setTimeout(() => {
      this.isVisible = true;
      console.log('Van is now visible!');
    }, this.entranceDelay);
  }

  update() {
    if (!this.isVisible) return;

    // Bouncing animation
    this.bounceOffset = Math.sin(Date.now() * this.bounceSpeed) * this.bounceAmount;
  }

  draw() {
    if (!this.isVisible) return;

    this.ctx.save();
    
    // Set global composite operation to ensure van is on top
    this.ctx.globalCompositeOperation = 'source-over';
    
    if (this.svgLoaded && this.svgImage) {
      // Draw the SVG van
      const scale = 0.08; // Much larger scale
      const scaledWidth = this.svgImage.width * scale;
      const scaledHeight = this.svgImage.height * scale;
      
      // Calculate position with bounce
      const drawX = this.x - scaledWidth / 2; // Center the van
      const drawY = this.y - scaledHeight + this.bounceOffset;
      
      console.log('Drawing SVG van at:', drawX, drawY, 'size:', scaledWidth, 'x', scaledHeight);
      
      // Add a background rectangle for debugging
      this.ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
      this.ctx.fillRect(drawX - 5, drawY - 5, scaledWidth + 10, scaledHeight + 10);
      
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
      
      // Add some glow effect
      this.ctx.shadowColor = 'rgba(155, 176, 255, 0.5)';
      this.ctx.shadowBlur = 15;
      this.ctx.drawImage(
        this.svgImage,
        drawX,
        drawY,
        scaledWidth,
        scaledHeight
      );
      this.ctx.shadowBlur = 0;
      
    } else {
      console.log('Using fallback van - SVG loaded:', this.svgLoaded, 'Image:', this.svgImage);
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
    
    // Van body
    this.ctx.fillStyle = '#4a90e2';
    this.ctx.fillRect(drawX, drawY, this.width, this.height);
    
    // Van roof
    this.ctx.fillStyle = '#357abd';
    this.ctx.fillRect(drawX + 5, drawY - 15, this.width - 10, 15);
    
    // Windows
    this.ctx.fillStyle = '#87ceeb';
    this.ctx.fillRect(drawX + 8, drawY - 12, 12, 8);
    this.ctx.fillRect(drawX + 25, drawY - 12, 12, 8);
    
    // Headlights
    this.ctx.fillStyle = '#ffff99';
    this.ctx.fillRect(drawX + this.width - 5, drawY + 5, 3, 8);
    this.ctx.fillRect(drawX + this.width - 5, drawY + 17, 3, 8);
    
    // Wheels
    this.drawWheel(drawX + 12, drawY + this.height - 5);
    this.drawWheel(drawX + this.width - 12, drawY + this.height - 5);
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
