import type Phaser from 'phaser';

const MAX_PARTICLES = 180;
interface Particle { x: number; y: number; vx: number; vy: number; life: number; total: number; color: number }

/** Bounded vector particles. Presentation only; never touches the simulation. */
export class Burst {
  private readonly particles: Particle[] = [];
  add(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = i * 2.399963; // Golden angle: even spread without randomness.
      const speed = 90 + i % 9 * 28;
      const total = 0.35 + i % 7 * 0.07;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: total, total, color });
    }
  }
  draw(g: Phaser.GameObjects.Graphics, dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles[i] = this.particles[this.particles.length - 1]; this.particles.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      g.fillStyle(p.color, p.life / p.total).fillRect(p.x - 2, p.y - 2, 5, 5);
    }
  }
}
