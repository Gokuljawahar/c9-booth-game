import Phaser from 'phaser';
import { storage } from '../storage';
import { generateCourse } from '../sim/course';
import { proAnalytics } from '../analytics';

export class AnalyticsScene extends Phaser.Scene {
  constructor() { super('AnalyticsScene'); }
  create(): void {
    const style = { fontSize: '22px', color: '#ffffff' };
    this.add.text(640, 55, 'STAFF · TODAY’S BOOTH ANALYTICS', { ...style, fontSize: '34px' }).setOrigin(0.5);
    this.add.text(640, 115, `${storage.fans().length} total runs today   ·   ${storage.wins()} fans who beat the pros`, style).setOrigin(0.5);
    const panel = this.add.container();
    const pros = storage.pros(); let selected = 0;
    const draw = () => {
      panel.removeAll(true);
      const pro = pros[selected];
      if (!pro) { panel.add(this.add.text(640, 300, 'No pro ghosts saved yet. Record one with Shift+P on Attract.', style).setOrigin(0.5)); return; }
      const course = generateCourse(pro.seed);
      const stats = proAnalytics(pro, storage.fans(), course.gates.length);
      panel.add(this.add.text(640, 185, `${pro.name}   ·   ${stats.total} races   ·   Fan win rate: ${stats.winRate === null ? '—' : (stats.winRate * 100).toFixed(1) + '%'}`, style).setOrigin(0.5));
      const g = this.add.graphics(); panel.add(g);
      const maximum = Math.max(0.1, ...stats.gates.map(gate => Math.max(0, gate.loss ?? 0)));
      for (const wall of course.segments) {
        const x = 70 + wall.startX / course.length * 1140;
        const width = (wall.endX - wall.startX) / course.length * 1140;
        g.fillStyle(0xdff6ff, 0.6).fillRect(x, 260, width, wall.top * 0.3);
        g.fillRect(x, 476 - wall.bottom * 0.3, width, wall.bottom * 0.3);
      }
      course.gates.forEach((gate, index) => {
        const stat = stats.gates[index]; const x = 70 + gate.x / course.length * 1140;
        const intensity = Math.max(0, stat.loss ?? 0) / maximum;
        const color = stat.loss === null ? 0x526372 : stat.loss <= 0 ? 0x62d9b2 : Phaser.Display.Color.GetColor(255, Math.round(200 - intensity * 140), 90);
        g.fillStyle(color, 0.8).fillRoundedRect(x - 23, 310, 46, 120, 6);
        panel.add(this.add.text(x, 440, String(index + 1), { ...style, fontSize: '14px' }).setOrigin(0.5));
        const tile = this.add.rectangle(x, 370, 46, 120, 0xffffff, 0).setInteractive();
        tile.on('pointerover', () => detail.setText(`Gate ${index + 1}: ${stat.loss === null ? 'no comparable data' : (stat.loss >= 0 ? '+' : '') + stat.loss.toFixed(2) + ' s average loss'} · ${stat.count} samples`));
        tile.on('pointerdown', () => tile.emit('pointerover'));
        panel.add(tile);
      });
    };
    const detail = this.add.text(640, 520, 'Hover or touch a gate for details', style).setOrigin(0.5);
    draw();
    this.add.text(640, 570, 'Warm = time lost in section · Green = time gained · Grey = no data\nMissed gates excluded; section requires adjacent gate gaps. Local calendar day.', { ...style, fontSize: '17px', align: 'center' }).setOrigin(0.5);
    this.add.text(640, 625, 'Next pro →', style).setOrigin(0.5).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => { selected = (selected + 1) % Math.max(1, pros.length); detail.setText('Hover or touch a gate for details'); draw(); });
    this.add.text(640, 680, 'Return to attract', style).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('AttractScene'));
  }
}
