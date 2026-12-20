import Phaser from 'phaser';

const MAX_PARTICLES = 180;
interface Particle { x: number; y: number; vx: number; vy: number; life: number; total: number; color: number }

/** Bounded, vector-only presentation effects; never writes to the simulation. */
export class RaceEffects {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly particles: Particle[] = [];
  private shake = 0;
  private flash = 0;
  private clock = 0;
  private emission = 0;
  private zoom = 1;
  private readonly world: Phaser.GameObjects.Container;

  constructor(world: Phaser.GameObjects.Container, scene: Phaser.Scene) {
    this.world = world;
    this.graphics = scene.add.graphics();
    world.add(this.graphics);
  }

  hit(): void { this.shake = 0.3; }
  gate(x: number, y: number): void { this.flash = 0.25; this.burst(x, y, 24, 0x99ffe0); }
  finish(x: number, y: number): void { this.flash = 0.4; this.burst(x, y, 100, 0xffd477); }

  private burst(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = i * 2.399963;
      const speed = 80 + i % 9 * 25;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0.6 + i % 7 * 0.12, total: 1.4, color });
    }
  }

  update(delta: number, x: number, y: number, speed: number, flying: boolean): void {
    const dt = Math.min(delta, 50) / 1000;
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    const intensity = flying ? Phaser.Math.Clamp((speed - 320) / 900, 0, 1) : 0;
    this.zoom += (1 - intensity * 0.09 - this.zoom) * (1 - Math.exp(-dt * 4));
    this.world.setScale(this.zoom).setPosition(260 * (1 - this.zoom) + Math.sin(this.clock * 110) * this.shake * 20,
      360 * (1 - this.zoom) + Math.cos(this.clock * 93) * this.shake * 14);
    const g = this.graphics.clear();
    const offset = x - 260;
    if (flying) {
      this.emission += dt;
      while (this.emission >= 1 / 45) {
        this.emission -= 1 / 45;
        if (this.particles.length < MAX_PARTICLES) this.particles.push({ x: x - 20, y,
          vx: -35, vy: Math.sin(this.clock * 20) * 20, life: 0.5, total: 0.5, color: 0xffdf96 });
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      if (p.life <= 0) { this.particles[i] = this.particles[this.particles.length - 1]; this.particles.pop(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      g.fillStyle(p.color, Math.min(1, p.life / p.total)).fillRect(p.x - offset, p.y, 5, 3);
    }
    if (intensity > 0) {
      g.lineStyle(2, 0xcdfaff, intensity * 0.5);
      for (let i = 0; i < 24; i++) {
        const sx = 1450 - ((this.clock * (500 + intensity * 1000) + i * 137) % 1650);
        const sy = (i * 197 % 820) - 50;
        g.lineBetween(sx, sy, sx - 25 - intensity * 85, sy);
      }
    }
    if (this.flash > 0) g.lineStyle(10, 0x99ffe0, this.flash).strokeCircle(260, y, 30 + (0.4 - this.flash) * 350);
  }
}
