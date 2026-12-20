import Phaser from 'phaser';
import { TICKS_PER_SECOND } from '../sim/constants';
import type { Run } from '../sim/recording';

export interface ResultData { run: Run; ghost?: Run }

export class ResultScene extends Phaser.Scene {
  constructor() { super('ResultScene'); }

  create({ run, ghost }: ResultData): void {
    const style = { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffffff', align: 'center' };
    const gap = ghost ? (run.finishTicks - ghost.finishTicks) / TICKS_PER_SECOND : undefined;
    this.add.text(640, 200, 'FLIGHT COMPLETE', { ...style, fontSize: '56px' }).setOrigin(0.5);
    this.add.text(640, 310, `${run.name} · ${(run.finishTicks / TICKS_PER_SECOND).toFixed(2)} s`, style).setOrigin(0.5);
    if (gap !== undefined) this.add.text(640, 380, `${gap > 0 ? '+' : ''}${gap.toFixed(2)} s vs ${ghost?.name}`, {
      ...style, color: gap <= 0 ? '#99ffbf' : '#ff9f9f',
    }).setOrigin(0.5);
    this.add.text(640, 490, 'Race again', { ...style, color: '#ffd477' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.scene.start('RaceScene', { seed: run.seed, ghost, name: run.name });
      });
  }
}
