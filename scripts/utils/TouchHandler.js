// TouchHandler.js — Mobile touch panning with momentum + pinch-to-zoom
// Only initialized on touch devices. Scrolls canvas-wrapper via touch gestures.

import { log } from './logger.js';

export class TouchHandler {
  /**
   * @param {HTMLElement} wrapper - The scrollable container (#canvas-wrapper)
   */
  constructor(wrapper) {
    this.wrapper = wrapper;

    // In an iframe, let the browser handle scrolling natively (touch-action: manipulation).
    // We only keep pinch-zoom and supporter-tap handling; skip custom panning/momentum.
    this.isInIframe = window.self !== window.top;

    // ── Pan state ──
    this.isPanning = false;
    this.startX = 0;
    this.startY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.lastMoveTime = 0;
    this.momentumId = null;

    // ── Pinch-zoom state ──
    this.isPinching = false;
    this.initialPinchDistance = 0;
    this.initialScale = 1;
    this.currentScale = 1;
    this.minScale = 0.3;
    this.maxScale = 3.0;

    // The zoom target — the inner content (both canvases + overlay)
    this.zoomTargets = [
      wrapper.querySelector('#starCanvas'),
      wrapper.querySelector('#topCanvas'),
      wrapper.querySelector('#supporters-overlay')
    ].filter(Boolean);

    // Momentum physics
    this.friction = 0.95;
    this.minVelocity = 0.5; // Stop when velocity is negligible

    this._bindEvents();
    log('📱 TouchHandler initialized');
  }

  _bindEvents() {
    const opts = { passive: false }; // Need preventDefault for scroll suppression

    this.wrapper.addEventListener('touchstart', (e) => this._onTouchStart(e), opts);
    this.wrapper.addEventListener('touchmove', (e) => this._onTouchMove(e), opts);
    this.wrapper.addEventListener('touchend', (e) => this._onTouchEnd(e));
    this.wrapper.addEventListener('touchcancel', (e) => this._onTouchEnd(e));
  }

  // ── Touch start ──────────────────────────────────────────────────────
  _onTouchStart(e) {
    // Cancel any ongoing momentum
    if (this.momentumId) {
      cancelAnimationFrame(this.momentumId);
      this.momentumId = null;
    }

    if (e.touches.length === 2) {
      // Pinch-zoom disabled — it breaks tooltip positioning and isn't needed.
      // Just prevent default to stop the browser's native pinch-zoom.
      e.preventDefault();
      return;
    } else if (e.touches.length === 1) {
      // Don't start panning if the touch is on a supporter element
      if (e.target.closest('.supporter-dot') || e.target.closest('#tooltip')) {
        return; // Let the supporter/tooltip handle the touch
      }

      // In iframe mode, let the browser handle scrolling natively
      if (this.isInIframe) return;

      this.isPanning = true;
      this.startX = e.touches[0].clientX;
      this.startY = e.touches[0].clientY;
      this.lastX = this.startX;
      this.lastY = this.startY;
      this.velocityX = 0;
      this.velocityY = 0;
      this.lastMoveTime = performance.now();
    }
  }

  // ── Touch move ───────────────────────────────────────────────────────
  _onTouchMove(e) {
    if (e.touches.length === 2) {
      e.preventDefault(); // Block native pinch-zoom
      return;
    }

    if (!this.isPanning || e.touches.length !== 1) return;

    e.preventDefault(); // Prevent native scroll bounce

    const now = performance.now();
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;

    const deltaX = this.lastX - x; // Inverted: drag left → scroll right
    const deltaY = this.lastY - y;

    // Apply scroll (accounting for zoom scale)
    this.wrapper.scrollLeft += deltaX;
    this.wrapper.scrollTop += deltaY;

    // Track velocity for momentum (pixels per millisecond)
    const dt = now - this.lastMoveTime;
    if (dt > 0) {
      // Weighted average for smoother velocity tracking
      const alpha = 0.3;
      this.velocityX = alpha * (deltaX / dt) + (1 - alpha) * this.velocityX;
      this.velocityY = alpha * (deltaY / dt) + (1 - alpha) * this.velocityY;
    }

    this.lastX = x;
    this.lastY = y;
    this.lastMoveTime = now;
  }

  // ── Touch end ────────────────────────────────────────────────────────
  _onTouchEnd(e) {
    if (this.isPinching && e.touches.length < 2) {
      this.isPinching = false;
      return;
    }

    if (!this.isPanning) return;
    this.isPanning = false;

    // Start momentum if velocity is significant
    const speed = Math.sqrt(this.velocityX ** 2 + this.velocityY ** 2);
    if (speed > 0.01) {
      this._startMomentum();
    }
  }

  // ── Momentum animation ──────────────────────────────────────────────
  _startMomentum() {
    // Convert velocity from px/ms to px/frame (~16ms)
    let vx = this.velocityX * 16;
    let vy = this.velocityY * 16;

    const animate = () => {
      vx *= this.friction;
      vy *= this.friction;

      // Stop when velocity is negligible
      if (Math.abs(vx) < this.minVelocity && Math.abs(vy) < this.minVelocity) {
        this.momentumId = null;
        return;
      }

      this.wrapper.scrollLeft += vx;
      this.wrapper.scrollTop += vy;

      this.momentumId = requestAnimationFrame(animate);
    };

    this.momentumId = requestAnimationFrame(animate);
  }

  // ── Pinch-to-zoom ───────────────────────────────────────────────────
  _startPinch(e) {
    this.isPanning = false; // Cancel any pan
    this.isPinching = true;
    this.initialPinchDistance = this._getPinchDistance(e);
    this.initialScale = this.currentScale;

    // Record the pinch midpoint in wrapper-scroll coordinates
    const mid = this._getPinchMidpoint(e);
    this._pinchMidX = mid.x + this.wrapper.scrollLeft;
    this._pinchMidY = mid.y + this.wrapper.scrollTop;
  }

  _updatePinch(e) {
    const dist = this._getPinchDistance(e);
    const scaleRatio = dist / this.initialPinchDistance;
    let newScale = this.initialScale * scaleRatio;

    // Clamp
    newScale = Math.max(this.minScale, Math.min(this.maxScale, newScale));

    if (newScale === this.currentScale) return;

    const prevScale = this.currentScale;
    this.currentScale = newScale;

    // Apply CSS transform to zoom targets
    this.zoomTargets.forEach((el) => {
      el.style.transformOrigin = '0 0';
      el.style.transform = `scale(${this.currentScale})`;
    });

    // Adjust scroll so the pinch midpoint stays stable
    const scaleDelta = this.currentScale / prevScale;
    const mid = this._getPinchMidpoint(e);
    const viewX = mid.x;
    const viewY = mid.y;

    this.wrapper.scrollLeft = (this.wrapper.scrollLeft + viewX) * scaleDelta - viewX;
    this.wrapper.scrollTop = (this.wrapper.scrollTop + viewY) * scaleDelta - viewY;
  }

  _getPinchDistance(e) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  _getPinchMidpoint(e) {
    return {
      x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
      y: (e.touches[0].clientY + e.touches[1].clientY) / 2
    };
  }

  /** Reset zoom to 1:1 */
  resetZoom() {
    this.currentScale = 1;
    this.zoomTargets.forEach((el) => {
      el.style.transform = '';
      el.style.transformOrigin = '';
    });
  }
}
