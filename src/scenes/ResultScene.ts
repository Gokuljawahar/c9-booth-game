import Phaser from 'phaser';
import { TICKS_PER_SECOND } from '../sim/constants';
import type { Run } from '../sim/recording';
import { initials, storage } from '../storage';

export interface ResultData { run: Run; ghost?: Run; gateGaps?: (number | null)[] }

export class ResultScene extends Phaser.Scene {
  constructor() { super('ResultScene'); }
  create({ run, ghost, gateGaps = [] }: ResultData): void {
    const result = storage.record(run, ghost, gateGaps);
    const gap = ghost ? (run.finishTicks - ghost.finishTicks) / TICKS_PER_SECOND : undefined;
    const style = { fontFamily: 'sans-serif', fontSize: '28px', color: '#ffffff', align: 'center' };
    this.add.text(640, 100, gap === undefined ? 'FLIGHT COMPLETE' : gap < 0 ? 'YOU WIN!' : gap === 0 ? 'DEAD HEAT!' : 'GHOST WINS', { ...style, fontSize: '56px', color: '#ffd477' }).setOrigin(0.5);
    this.add.text(640, 200, `Your time: ${(run.finishTicks / TICKS_PER_SECOND).toFixed(2)} s\nToday's rank: #${storage.rank(result)}`, { ...style, lineSpacing: 14 }).setOrigin(0.5);
    if (ghost && gap !== undefined) this.add.text(640, 295, `${ghost.name}: ${(ghost.finishTicks / TICKS_PER_SECOND).toFixed(2)} s   (${gap > 0 ? '+' : ''}${gap.toFixed(2)} s)`, style).setOrigin(0.5);
    this.add.text(640, 370, 'YOUR INITIALS', { ...style, fontSize: '20px' }).setOrigin(0.5);
    // Native input supports mobile keyboards as well as kiosk keyboards.
    const input = document.createElement('input');
    input.value = 'AAA'; input.maxLength = 3; input.setAttribute('aria-label', 'Three-letter initials');
    input.autocomplete = 'off'; input.style.cssText = 'width:160px;font:40px sans-serif;text-align:center;text-transform:uppercase;border:2px solid #ffd477;border-radius:8px;background:#18384e;color:white;padding:8px';
    this.add.dom(640, 435, input);
    const idle = this.time.delayedCall(15000, () => this.scene.start('AttractScene'));
    const resetIdle = () => { idle.reset({ delay: 15000, callback: () => this.scene.start('AttractScene') }); };
    const edit = () => { input.value = initials(input.value); storage.rename(result.id, input.value); resetIdle(); };
    input.addEventListener('input', edit);
    input.addEventListener('keydown', resetIdle);
    this.input.on('pointerdown', resetIdle);
    this.input.keyboard?.on('keydown', resetIdle);
    this.add.text(640, 545, 'Save & choose another rival', { ...style, color: '#ffd477' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('PickRivalScene'));
    this.add.text(640, 625, storage.persistent ? 'Returns to attract after 15 seconds idle' : 'Storage unavailable - Results kept for this session', { ...style, fontSize: '18px' }).setOrigin(0.5);
    this.events.once('shutdown', () => {
      storage.rename(result.id, input.value);
      input.removeEventListener('input', edit);
      input.removeEventListener('keydown', resetIdle);
      this.input.off('pointerdown', resetIdle);
      this.input.keyboard?.off('keydown', resetIdle);
    });
  }
}
