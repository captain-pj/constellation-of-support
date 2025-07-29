export class Van {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.x = -100; // Start off-screen to the left
    this.y = canvas.height - 80; // Position near bottom
    this.width = 60;
    this.height = 30;
    this.speed = 2;
    this.wheelRotation = 0;
    this.isVisible = false;
    this.entranceDelay = 3000; // 3 seconds delay before van appears
  }

  start() {
    setTimeout(() => {
      this.isVisible = true;
    }, this.entranceDelay);
  }

  update() {
    if (!this.isVisible) return;

    // Move van to the right
    this.x += this.speed;
    
    // Rotate wheels
    this.wheelRotation += 0.3;

    // Reset van position when it goes off-screen
    if (this.x > this.canvas.width + 100) {
      this.x = -100;
      // Add some randomness to when it appears again
      this.isVisible = false;
      setTimeout(() => {
        this.isVisible = true;
      }, Math.random() * 5000 + 2000); // 2-7 seconds delay
    }
  }

  draw() {
    if (!this.isVisible) return;

    this.ctx.save();
    
    // Van body
    this.ctx.fillStyle = '#4a90e2';
    this.ctx.fillRect(this.x, this.y, this.width, this.height);
    
    // Van roof
    this.ctx.fillStyle = '#357abd';
    this.ctx.fillRect(this.x + 5, this.y - 15, this.width - 10, 15);
    
    // Windows
    this.ctx.fillStyle = '#87ceeb';
    this.ctx.fillRect(this.x + 8, this.y - 12, 12, 8);
    this.ctx.fillRect(this.x + 25, this.y - 12, 12, 8);
    
    // Headlights
    this.ctx.fillStyle = '#ffff99';
    this.ctx.fillRect(this.x + this.width - 5, this.y + 5, 3, 8);
    this.ctx.fillRect(this.x + this.width - 5, this.y + 17, 3, 8);
    
    // Wheels
    this.drawWheel(this.x + 12, this.y + this.height - 5);
    this.drawWheel(this.x + this.width - 12, this.y + this.height - 5);
    
    // Exhaust effect
    if (Math.random() > 0.7) {
      this.ctx.fillStyle = 'rgba(100, 100, 100, 0.6)';
      this.ctx.fillRect(this.x - 5, this.y + 10, 8, 3);
    }
    
    this.ctx.restore();
  }

  drawWheel(x, y) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(this.wheelRotation);
    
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
