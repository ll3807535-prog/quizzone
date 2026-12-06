/**
 * Lightweight Canvas Confetti Cannon for Podium Results Celebration.
 */

const COLORS = ['#8b5cf6', '#22d3ee', '#fbbf24', '#34d399', '#fb7185', '#60a5fa', '#ffffff'];

export class ConfettiController {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rafId = null;
    this.running = false;
  }

  start(durationMs = 5500) {
    this.stop();
    this.resize();
    window.addEventListener('resize', this._onResize);

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.particles = Array.from({ length: 140 }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.6,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 2.5 + Math.random() * 4.2,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      alpha: 1,
    }));

    this.running = true;
    const endAt = performance.now() + durationMs;

    const tick = (now) => {
      if (!this.running) return;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      const fading = now > endAt - 1200;

      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (fading) p.alpha = Math.max(0, p.alpha - 0.015);
        if (p.y > this.canvas.height + 20 && !fading) {
          p.y = -15;
          p.x = Math.random() * this.canvas.width;
        }
        this.ctx.save();
        this.ctx.globalAlpha = p.alpha;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        this.ctx.restore();
      }

      if (now < endAt) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.stop();
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  _onResize = () => this.resize();

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    window.removeEventListener('resize', this._onResize);
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
