import Phaser from 'phaser';
import { Replayer } from '../sim/recording';
import { storage } from '../storage';
import { TICKS_PER_SECOND } from '../sim/constants';
import { FONT, BLUE, panel, go } from '../ui/broadcast';

export class AttractScene extends Phaser.Scene {
  private racers: Replayer[] = [];
  private graphics!: Phaser.GameObjects.Graphics;
  private accumulator = 0;
  private labels: Phaser.GameObjects.Text[] = [];
  private clock = 0;
  constructor() { super('AttractScene'); }
  create(): void {
    this.accumulator = 0; this.clock = 0;
    const rivals = storage.rivals().slice(0, 5);
    this.racers = rivals.map(run => new Replayer(run));
    this.graphics = this.add.graphics();
    this.labels = rivals.map(run => this.add.text(0, 0, run.name.toUpperCase(), { fontFamily: FONT, fontSize: '17px', color: '#ffffff', backgroundColor: '#14263c', padding: { x: 8, y: 3 } }));
    this.add.text(62, 100, 'GHOST AIM / BOOTH CHALLENGE', { fontFamily: FONT, fontSize: '24px', color: '#00aeef' });
    this.add.text(56, 144, 'BEAT\nTHE PROS.', { fontFamily: FONT, fontSize: '112px', lineSpacing: -24, color: '#ffffff' });
    this.add.text(64, 390, 'THE PROS LEFT. THEIR GHOSTS DIDN’T.', { fontFamily: FONT, fontSize: '25px', color: '#7190ac' });
    this.add.text(64, 445, `${String(storage.wins()).padStart(3, '0')} / FANS BEAT THE PROS TODAY`, { fontFamily: FONT, fontSize: '22px', color: '#00aeef' });
    const board = storage.leaderboard().slice(0, 5);
    this.add.text(850, 105, 'TODAY / LEADERBOARD', { fontFamily: FONT, fontSize: '22px', color: '#7190ac' });
    const rows = board.length ? board : [null];
    rows.forEach((result, index) => {
      const row = this.add.container(1320, 158 + index * 64);
      const frame = this.add.graphics(); panel(frame, 0, 0, 365, 52, 0x14263c); panel(frame, 0, 0, 5, 52, BLUE);
      const text = this.add.text(18, 12, result ? `${String(index + 1).padStart(2, '0')}   ${result.run.name}           ${result.run.score.toFixed(0)}` : 'NO SCORES YET / SET THE BENCHMARK', { fontFamily: FONT, fontSize: '24px' });
      row.add([frame, text]);
      this.tweens.add({ targets: row, x: 850, duration: 650, delay: index * 110 + 200, ease: 'Cubic.easeOut' });
    });
    this.add.text(64, 609, '[ ENTER ]  START YOUR RUN', { fontFamily: FONT, fontSize: '36px', color: '#ffffff' });
    this.add.text(64, 660, 'ANY KEY / CLICK / TOUCH TO START', { fontFamily: FONT, fontSize: '19px', color: '#7190ac' });
    const start = () => go(this, 'PickRivalScene');
    const keydown = (event: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key) || event.repeat) return;
      if (event.shiftKey && event.key.toLowerCase() === 'p') go(this, 'StaffScene');
      else if (event.shiftKey && event.key.toLowerCase() === 'a') go(this, 'AnalyticsScene');
      else start();
    };
    this.input.once('pointerdown', start); this.input.keyboard?.on('keydown', keydown);
    this.events.once('shutdown', () => { this.input.off('pointerdown', start); this.input.keyboard?.off('keydown', keydown); });
  }
  update(_time: number, delta: number): void {
    this.clock += delta / 1000;
    this.accumulator += Math.min(delta, 250);
    while (this.accumulator >= 1000 / TICKS_PER_SECOND) { for (const racer of this.racers) racer.step(); this.accumulator -= 1000 / TICKS_PER_SECOND; }
    if (this.racers.length && this.racers.every(racer => racer.sim.finished)) this.racers = storage.rivals().slice(0, 5).map(run => new Replayer(run));
    const g = this.graphics.clear();
    for (let i = 0; i < 12; i++) {
      const x = 1450 - (this.clock * 160 + i * 139) % 1650;
      g.lineStyle(1, BLUE, 0.12).lineBetween(x, 500 + i * 8, x - 150, 500 + i * 8);
    }
    this.racers.forEach((racer, index) => {
      const x = ((racer.sim.pointer.x * 0.4 + this.clock * 80 + index * 280) % 1550) - 100;
      const y = 522 + index * 9 + (racer.sim.pointer.y - 360) * 0.05; // stays between the fan counter and the start prompt
      g.lineStyle(2, BLUE, 0.6).strokeCircle(x, y, 14);
      this.labels[index]?.setPosition(x + 30, y - 26);
    });
    if (!this.racers.length) g.lineStyle(2, BLUE).strokeCircle(660 + Math.sin(this.clock) * 25, 535, 20);
  }
}
