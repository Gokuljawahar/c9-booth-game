import Phaser from 'phaser';
import { storage } from '../storage';
import { FONT, go } from '../ui/broadcast';

export class AnalyticsScene extends Phaser.Scene {
  constructor() { super('AnalyticsScene'); }
  create(): void {
    this.add.text(70, 90, 'GHOST AIM / SESSION ANALYTICS', { fontFamily: FONT, fontSize: '40px' });
    this.add.text(70, 180, `${storage.fans().length} SESSIONS TODAY / ${storage.wins()} FAN WINS`, { fontFamily: FONT, fontSize: '28px' });
    this.add.text(70, 280, 'DRILL BREAKDOWNS FOLLOW IN V2-3', { fontFamily: FONT, fontSize: '24px', color: '#7190ac' });
    this.add.text(70, 630, 'ESC / BACK', { fontFamily: FONT, fontSize: '24px' }).setInteractive().on('pointerdown', () => go(this, 'AttractScene'));
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') go(this, 'AttractScene'); };
    this.input.keyboard?.on('keydown', key); this.events.once('shutdown', () => this.input.keyboard?.off('keydown', key));
  }
}
