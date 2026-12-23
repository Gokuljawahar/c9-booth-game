import Phaser from 'phaser';
import { storage } from '../storage';

import { FONT, BLUE, panel, crosshair, go } from '../ui/broadcast';
import { returnWhenIdle, IDLE_MS } from '../ui/idle';
import { moveSelection, numberedSelection } from '../ui/controls';

export class PickRivalScene extends Phaser.Scene {
  constructor() { super('PickRivalScene'); }
  create(): void {
    returnWhenIdle(this, IDLE_MS);
    this.add.text(62, 70, 'SELECT YOUR RIVAL', { fontFamily: FONT, fontSize: '56px' });
    this.add.text(64, 135, 'THEY SET THE STANDARD. YOU SET THE NEXT ONE.', { fontFamily: FONT, fontSize: '20px', color: '#7190ac' });
    const rivals = storage.rivals();
    let selected = rivals.length ? 0 : -1;
    const cards = this.add.container();
    const race = (index: number) => go(this, 'RaceScene', { ghost: rivals[index], proMode: false });
    const draw = () => {
      cards.removeAll(true);
      const page = Math.floor(Math.max(0, selected) / 6);
      rivals.slice(page * 6, page * 6 + 6).forEach((run, slot) => {
        const index = page * 6 + slot;
        const x = 60 + slot % 3 * 395;
        const y = 205 + Math.floor(slot / 3) * 175;
        const frame = this.add.graphics();
        panel(frame, x - 3, y - 3, 374, 153, selected === index ? BLUE : 0x25394f);
        panel(frame, x, y, 368, 147, 0x122239);
        panel(frame, x, y, 78, 147, BLUE, selected === index ? 0.3 : 0.09);
        crosshair(frame, x + 42, y + 73, selected === index ? BLUE : 0x7190ac, 1, 0.9);
        const text = this.add.text(x + 99, y + 20, `${String(slot + 1).padStart(2, '0')} / ${run.name}\n${run.score.toFixed(0)} PTS\n${storage.wins(run)} FANS BEAT THEM TODAY`, { fontFamily: FONT, fontSize: '23px', color: '#ffffff', lineSpacing: 7, wordWrap: { width: 250 } });
        const hit = this.add.rectangle(x + 184, y + 73, 368, 147, 0, 0).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => { if (selected !== index) { selected = index; draw(); } });
        hit.on('pointerdown', () => race(index));
        cards.add([frame, text, hit]);
      });
    };
    draw();
    const keydown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key.startsWith('Arrow')) { event.preventDefault(); selected = moveSelection(selected, rivals.length, event.key); draw(); }
      else if (event.key === 'Enter') { if (selected >= 0) race(selected); else go(this, 'RaceScene', { proMode: false }); }
      else if (event.key.toLowerCase() === 's') go(this, 'RaceScene', { proMode: false });
      else if (event.key === 'Escape') go(this, 'AttractScene');
      else { const pick = numberedSelection(event.key, selected, rivals.length); if (pick !== null) race(pick); }
    };
    this.input.keyboard?.on('keydown', keydown);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', keydown));
    if (rivals.length > 6) this.add.text(1120, 575, 'NEXT PAGE >', { fontFamily: FONT, fontSize: '23px' }).setOrigin(1, 0)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => { selected = (Math.floor(selected / 6) * 6 + 6) % rivals.length; draw(); });
    if (!rivals.length) this.add.text(640, 320, 'NO RIVALS SAVED / SET THE FIRST SCORE', { fontFamily: FONT, fontSize: '32px', color: '#7190ac' }).setOrigin(0.5);
    this.add.text(64, 583, '[S] SOLO RUN', { fontFamily: FONT, fontSize: '30px', color: '#00aeef' }).setInteractive({ useHandCursor: true }).on('pointerdown', () => go(this, 'RaceScene', { proMode: false }));
    this.add.text(64, 650, 'ARROWS SELECT   /   ENTER PLAY   /   1-6 DIRECT PICK   /   S SOLO   /   ESC BACK', { fontFamily: FONT, fontSize: '22px', color: '#7190ac' });
  }
}
