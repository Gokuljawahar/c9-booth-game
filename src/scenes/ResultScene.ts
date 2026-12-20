import Phaser from 'phaser';

import type { Run } from '../sim/recording';
import { initials, storage } from '../storage';
import { FONT, BLUE, panel, go } from '../ui/broadcast';

export interface ResultData { run: Run; ghost?: Run; gateGaps?: (number | null)[] }
export class ResultScene extends Phaser.Scene {
  constructor() { super('ResultScene'); }
  create({ run, ghost, gateGaps = [] }: ResultData): void {
    const result = storage.record(run, ghost, gateGaps);
    const gap = ghost ? run.score - ghost.score : undefined;
    const style = { fontFamily: FONT, fontSize: '28px', color: '#ffffff', align: 'center' };
    const frame = this.add.graphics();
    panel(frame, 240, 178, 800, 170, 0x14263c);
    panel(frame, 240, 178, 12, 170, BLUE);
    this.add.text(640, 75, 'SESSION / CLASSIFICATION', { ...style, fontSize: '22px', color: '#00aeef' }).setOrigin(0.5);
    this.add.text(640, 115, gap === undefined ? 'FLIGHT COMPLETE' : gap > 0 ? 'YOU BEAT THE GHOST' : gap === 0 ? 'DEAD HEAT' : 'THE CHASE CONTINUES', { ...style, fontSize: '58px' }).setOrigin(0.5);
    this.add.text(440, 252, `${run.score.toFixed(0)} PTS`, { ...style, fontSize: '58px' }).setOrigin(0.5);
    this.add.text(840, 252, `P${storage.rank(result)}\nTODAY`, { ...style, fontSize: '36px', color: '#00aeef' }).setOrigin(0.5);
    if (ghost && gap !== undefined) this.add.text(640, 322, `${ghost.name.toUpperCase()} / ${ghost.score.toFixed(0)} PTS   |   ${gap > 0 ? '+' : ''}${gap.toFixed(2)} PTS`, { ...style, fontSize: '22px' }).setOrigin(0.5);
    this.add.text(640, 385, 'YOUR INITIALS / THREE LETTERS', { ...style, fontSize: '20px', color: '#7190ac' }).setOrigin(0.5);
    const input = document.createElement('input');
    input.value = 'AAA'; input.maxLength = 3; input.setAttribute('aria-label', 'Three-letter initials');
    input.autocomplete = 'off'; input.style.cssText = 'width:180px;font:700 40px Barlow Condensed;text-align:center;text-transform:uppercase;padding:8px';
    this.add.dom(640, 450, input);
    const save = () => { storage.rename(result.id, input.value); input.blur(); go(this, 'PickRivalScene'); };
    const idle = this.time.delayedCall(15000, () => go(this, 'AttractScene'));
    const resetIdle = () => { idle.reset({ delay: 15000, callback: () => go(this, 'AttractScene') }); };
    const edit = () => { input.value = initials(input.value); storage.rename(result.id, input.value); resetIdle(); };
    const keydown = (event: KeyboardEvent) => { resetIdle(); if (event.key === 'Enter' && !event.repeat) { event.preventDefault(); save(); } };
    input.addEventListener('input', edit);
    window.addEventListener('keydown', keydown);
    this.input.on('pointerdown', resetIdle);
    this.time.delayedCall(300, () => { input.focus({ preventScroll: true }); input.select(); });
    this.add.text(640, 555, '[ ENTER ] SAVE & RETURN TO GRID', { ...style, color: '#00aeef', fontSize: '32px' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', save);
    this.add.text(640, 640, storage.persistent ? 'TYPE INITIALS / ENTER CONFIRM / RETURNS TO INTRO AFTER 15 SEC IDLE' : 'STORAGE UNAVAILABLE / SESSION ONLY / ENTER CONFIRM', { ...style, fontSize: '19px', color: '#7190ac' }).setOrigin(0.5);
    this.events.once('shutdown', () => {
      storage.rename(result.id, input.value); input.removeEventListener('input', edit);
      window.removeEventListener('keydown', keydown); this.input.off('pointerdown', resetIdle);
    });
  }
}
