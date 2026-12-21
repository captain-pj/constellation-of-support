// MouseDragHandler — click-and-drag panning for mouse users, with momentum.
// Touch is handled by TouchHandler; this only responds to pointerType 'mouse'.
//
// Click vs. drag: a press that moves less than DRAG_THRESHOLD px is a click and
// behaves as before (opens tooltips, triggers UFOs). Past the threshold it becomes
// a drag, and the click the browser fires on release is swallowed so a pan never
// accidentally opens a supporter.
import { log } from './logger.js';

const DRAG_THRESHOLD = 5;    // px of movement before a press becomes a drag
const FRICTION = 0.95;       // momentum decay per 16ms
const MIN_VELOCITY = 0.03;   // px/ms — stop momentum below this
const MAX_VELOCITY_AGE = 100; // ms — ignore velocity if the mouse paused before release

// Elements where a press should keep its normal behavior (typing, selecting, links)
const IGNORE_SELECTOR = '#tooltip, #fixed-search, #intro-modal, input, textarea, a, button';

export class MouseDragHandler {
  constructor(wrapper) {
    this.wrapper = wrapper;
    this.pointerId = null;
    this.isDragging = false;
    this.suppressClick = false;
    this.momentumId = null;

    wrapper.addEventListener('pointerdown', (e) => this._onDown(e));
    wrapper.addEventListener('pointermove', (e) => this._onMove(e));
    wrapper.addEventListener('pointerup', (e) => this._onUp(e));
    wrapper.addEventListener('pointercancel', (e) => this._onUp(e));
    // Stop the browser's native image drag (thumbnail ghosts) from hijacking a pan
    wrapper.addEventListener('dragstart', (e) => e.preventDefault());
    // Any wheel/trackpad scroll takes over from a momentum glide
    wrapper.addEventListener('wheel', () => this._stopMomentum(), { passive: true });
    // Capture phase so the swallowed click never reaches supporter or document handlers
    window.addEventListener('click', (e) => this._onClickCapture(e), true);

    log('🖱️ MouseDragHandler initialized');
  }

  _onDown(e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest(IGNORE_SELECTOR)) return;

    this._stopMomentum();
    this.pointerId = e.pointerId;
    this.isDragging = false;
    this.suppressClick = false;
    this.startX = this.lastX = e.clientX;
    this.startY = this.lastY = e.clientY;
    this.lastMoveTime = e.timeStamp;
    this.velocityX = 0;
    this.velocityY = 0;
  }

  _onMove(e) {
    if (e.pointerId !== this.pointerId) return;

    if (!this.isDragging) {
      const moved = Math.hypot(e.clientX - this.startX, e.clientY - this.startY);
      if (moved < DRAG_THRESHOLD) return;
      // Became a drag: keep receiving moves even if the mouse leaves the window
      this.isDragging = true;
      this.wrapper.setPointerCapture(e.pointerId);
      document.body.classList.add('is-dragging');
    }

    const dx = this.lastX - e.clientX; // drag left → scroll right
    const dy = this.lastY - e.clientY;
    this.wrapper.scrollLeft += dx;
    this.wrapper.scrollTop += dy;

    // Smoothed velocity in px/ms for the release glide
    const dt = e.timeStamp - this.lastMoveTime;
    if (dt > 0) {
      const alpha = 0.3;
      this.velocityX = alpha * (dx / dt) + (1 - alpha) * this.velocityX;
      this.velocityY = alpha * (dy / dt) + (1 - alpha) * this.velocityY;
    }
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastMoveTime = e.timeStamp;
  }

  _onUp(e) {
    if (e.pointerId !== this.pointerId) return;
    this.pointerId = null;
    if (!this.isDragging) return; // it was a click: let it through untouched

    this.isDragging = false;
    this.suppressClick = true;
    document.body.classList.remove('is-dragging');
    if (this.wrapper.hasPointerCapture(e.pointerId)) {
      this.wrapper.releasePointerCapture(e.pointerId);
    }
    // The click event fires right after pointerup; clear the flag once it has passed
    setTimeout(() => { this.suppressClick = false; }, 0);

    // Only glide if the mouse was still moving at release
    if (e.timeStamp - this.lastMoveTime < MAX_VELOCITY_AGE) {
      this._startMomentum(this.velocityX, this.velocityY);
    }
  }

  _onClickCapture(e) {
    if (!this.suppressClick) return;
    e.stopPropagation();
    e.preventDefault();
    this.suppressClick = false;
  }

  // Time-based glide, so it feels the same at 60Hz and 120Hz
  _startMomentum(vx, vy) {
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(now - last, 50); // cap after a dropped frame or tab switch
      last = now;
      const decay = Math.pow(FRICTION, dt / 16);
      vx *= decay;
      vy *= decay;
      if (Math.abs(vx) < MIN_VELOCITY && Math.abs(vy) < MIN_VELOCITY) {
        this.momentumId = null;
        return;
      }
      this.wrapper.scrollLeft += vx * dt;
      this.wrapper.scrollTop += vy * dt;
      this.momentumId = requestAnimationFrame(step);
    };
    this.momentumId = requestAnimationFrame(step);
  }

  _stopMomentum() {
    if (this.momentumId) {
      cancelAnimationFrame(this.momentumId);
      this.momentumId = null;
    }
  }
}
