import Phaser from 'phaser';
import { storage } from '../storage';
import { proAnalytics } from '../analytics';
import { returnWhenIdle, STAFF_IDLE_MS } from '../ui/idle';
import { FONT, BLUE, panel, go } from '../ui/broadcast';
export class AnalyticsScene extends Phaser.Scene {
  constructor() { super('AnalyticsScene'); }
  create(): void {
    returnWhenIdle(this, STAFF_IDLE_MS);
    const style = { fontFamily: FONT, fontSize: '26px', color: '#ffffff' };
    this.add.text(64, 70, 'GHOST AIM / TODAY’S PRO ANALYTICS', { ...style, fontSize: '40px' });
    this.add.text(64, 130, `${storage.fans().length} SESSIONS / ${storage.wins()} FANS BEAT THE PROS`, style);
    const pros = storage.pros(); let selected = 0;
    const content = this.add.container();
    const draw = () => {
      content.removeAll(true); const pro = pros[selected];
      if (!pro) { content.add(this.add.text(64, 260, 'NO PRO GHOSTS / RECORD WITH SHIFT+P ON INTRO', style)); return; }
      const stats = proAnalytics(pro, storage.fans());
      content.add(this.add.text(64, 205, `${pro.name} / ${stats.total} RUNS / FAN WIN RATE ${stats.winRate === null ? '—' : (stats.winRate * 100).toFixed(1) + '%'}`, style));
      content.add(this.add.text(64, 260, `BIGGEST FAN SCORE DEFICIT: ${stats.worstDrill ?? 'NONE / NO LOSING DATA'}`, { ...style, color: '#00aeef' }));
      const max = Math.max(1, ...stats.drills.map(d=>Math.abs(d.averageGap ?? 0)));
      stats.drills.forEach((drill, i) => {
        const y = 345 + i * 85; const graphics = this.add.graphics();
        panel(graphics, 280, y, 600, 40, 0x121c2e);
        if (drill.averageGap !== null) panel(graphics, 280, y, Math.max(18, Math.abs(drill.averageGap) / max * 600), 40, BLUE, drill.averageGap < 0 ? 1 : 0.35);
        content.add([graphics, this.add.text(64, y, drill.name, style), this.add.text(910, y, drill.averageGap === null ? 'NO DATA' : `${drill.averageGap > 0 ? '+' : ''}${drill.averageGap.toFixed(0)} PTS / ${drill.count} RUNS`, style)]);
      });
    }; draw();
    this.add.text(64, 625, 'AVERAGE PLAYER MINUS PRO SCORE / NEGATIVE = FANS LOSE POINTS', { ...style, fontSize: '20px', color: '#7190ac' });
    const next = () => { selected = (selected + 1) % Math.max(1, pros.length); draw(); };
    this.add.text(64, 675, 'ARROWS / NEXT PRO', style).setInteractive().on('pointerdown', next);
    this.add.text(900, 675, 'ESC / BACK', style).setInteractive().on('pointerdown', () => go(this, 'AttractScene'));
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') go(this, 'AttractScene'); else if (event.key.startsWith('Arrow')) next(); };
    this.input.keyboard?.on('keydown', key); this.events.once('shutdown', () => this.input.keyboard?.off('keydown', key));
  }
}
