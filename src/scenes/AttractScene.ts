import Phaser from 'phaser';
import { Replayer } from '../sim/recording';
import { storage } from '../storage';
import { TICKS_PER_SECOND } from '../sim/constants';

export class AttractScene extends Phaser.Scene {
  private racers: Replayer[] = [];
  private graphics!: Phaser.GameObjects.Graphics;
  private ticker!: Phaser.GameObjects.Text;
  private accumulator = 0;
  private labels: Phaser.GameObjects.Text[] = [];
  constructor() { super('AttractScene'); }
  create(): void {
    this.accumulator = 0;
    this.racers = storage.rivals().slice(0, 5).map(run => new Replayer(run));
    this.labels = storage.rivals().slice(0, 5).map(run => this.add.text(0, 0, run.name, { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5, 1));
    this.graphics = this.add.graphics();
    this.add.text(640, 100, 'UPDRAFT', { fontSize: '28px', color: '#99ffdd' }).setOrigin(0.5);
    this.add.text(640, 175, 'BEAT THE PROS', { fontSize: '72px', color: '#ffffff' }).setOrigin(0.5);
    this.add.text(640, 265, `${storage.wins()} fans beat the pros today`, { fontSize: '26px' }).setOrigin(0.5);
    this.add.text(640, 560, this.racers.length ? 'Touch, click or press any key to race' : 'Set the first time · Touch, click or press any key', { fontSize: '26px' }).setOrigin(0.5);
    this.ticker = this.add.text(1280, 650, '', { fontSize: '24px', color: '#ffd477' });
    const start = () => this.scene.start('PickRivalScene');
    this.input.once('pointerdown', start);
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Shift' || event.repeat) return;
      if (event.shiftKey && event.key.toLowerCase() === 'p') this.scene.start('StaffScene', {});
      else if (event.shiftKey && event.key.toLowerCase() === 'a') this.scene.start('AnalyticsScene');
      else start();
    };
    this.input.keyboard?.on('keydown', keydown);
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', start);
      this.input.keyboard?.off('keydown', keydown);
    });
  }
  update(_time: number, delta: number): void {
    this.accumulator += Math.min(delta, 250);
    while (this.accumulator >= 1000 / TICKS_PER_SECOND) {
      for (const racer of this.racers) racer.step();
      this.accumulator -= 1000 / TICKS_PER_SECOND;
    }
    if (this.racers.length && this.racers.every(racer => racer.sim.finished)) {
      this.racers = storage.rivals().slice(0, 5).map(run => new Replayer(run));
    }
    const g = this.graphics.clear();
    this.racers.forEach((racer, index) => {
      const x = 70 + racer.sim.x / racer.sim.course.length * 1120;
      const y = 340 + index * 36 + (racer.sim.y - 360) * 0.06;
      g.fillStyle([0xffd477, 0x99ffdd, 0xaabaff, 0xffaaaa, 0xffffff][index], 0.8);
      g.fillTriangle(x + 18, y, x - 14, y - 10, x - 14, y + 10);
      this.labels[index]?.setPosition(x, y - 12);
    });
    const board = storage.leaderboard();
    this.ticker.setText(board.length ? board.map((r, i) => `${i + 1}. ${r.run.name} ${(r.run.finishTicks / TICKS_PER_SECOND).toFixed(2)}s`).join('     •     ') : 'Today’s leaderboard is waiting for you');
    this.ticker.x -= delta * 0.09;
    if (this.ticker.x < -this.ticker.width) this.ticker.x = 1280;
  }
}
