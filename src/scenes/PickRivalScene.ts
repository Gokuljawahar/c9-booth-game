import Phaser from 'phaser';
import { storage } from '../storage';
import { TICKS_PER_SECOND } from '../sim/constants';

export class PickRivalScene extends Phaser.Scene {
  constructor() { super('PickRivalScene'); }
  create(): void {
    this.add.text(640, 75, 'CHOOSE YOUR RIVAL', { fontSize: '44px' }).setOrigin(0.5);
    const rivals = storage.rivals();
    let page = 0;
    const cards = this.add.container();
    const draw = () => {
      cards.removeAll(true);
      rivals.slice(page * 6, page * 6 + 6).forEach((run, index) => {
        const x = 230 + index % 3 * 410;
        const y = 210 + Math.floor(index / 3) * 180;
        const card = this.add.rectangle(x, y, 370, 150, 0x204767).setInteractive({ useHandCursor: true });
        card.on('pointerdown', () => this.scene.start('RaceScene', { ghost: run }));
        const text = this.add.text(x, y, `${run.name}\n${(run.finishTicks / TICKS_PER_SECOND).toFixed(2)} s\n${storage.wins(run)} fans beat them today`, { fontSize: '20px', align: 'center', lineSpacing: 12 }).setOrigin(0.5);
        cards.add([card, text]);
      });
    };
    draw();
    if (rivals.length > 6) this.add.text(640, 505, 'More rivals →', { fontSize: '26px' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => { page = (page + 1) % Math.ceil(rivals.length / 6); draw(); });
    this.add.text(640, 575, rivals.length ? 'Or fly solo' : 'No ghosts saved yet · Fly the first run', { fontSize: '26px', color: '#ffd477' }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('RaceScene'));
    this.add.text(640, 650, 'Back', { fontSize: '22px' }).setOrigin(0.5).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('AttractScene'));
  }
}
