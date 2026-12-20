import Phaser from 'phaser';
import { storage } from '../storage';
import type { Run } from '../sim/recording';

export class StaffScene extends Phaser.Scene {
  constructor() { super('StaffScene'); }
  create({ run }: { run?: Run } = {}): void {
    const style = { fontSize: '26px', color: '#ffffff' };
    this.add.text(640, 75, 'STAFF · PRO RECORDING', { ...style, fontSize: '40px' }).setOrigin(0.5);
    const status = this.add.text(640, 580, '', { ...style, fontSize: '20px', align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5);
    const button = (y: number, label: string, action: () => void) => this.add.text(640, y, label, style).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', action);
    if (run) {
      this.add.text(640, 155, 'Name this ghost (prefix samples with “Sample pro ghost”)', { ...style, fontSize: '20px' }).setOrigin(0.5);
      const input = document.createElement('input');
      input.maxLength = 80; input.placeholder = 'Pro name'; input.setAttribute('aria-label', 'Pro ghost name');
      input.style.cssText = 'font:26px sans-serif;padding:12px;width:650px';
      this.add.dom(640, 220, input);
      button(295, 'Save pro ghost', () => {
        const name = input.value.trim();
        if (!name) { status.setText('Enter a name first.'); return; }
        storage.savePro({ ...run, name });
        this.scene.start('StaffScene', {});
      });
    } else button(205, 'Record a new pro run', () => this.scene.start('RaceScene', { seed: 42, proMode: true }));
    button(365, 'Export all ghosts', () => {
      const url = URL.createObjectURL(new Blob([storage.exportGhosts()], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'updraft-ghosts.json'; link.click();
      this.time.delayedCall(1000, () => URL.revokeObjectURL(url));
      status.setText('Ghost collection exported.');
    });
    const file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json';
    file.setAttribute('aria-label', 'Import ghost JSON');
    this.add.dom(640, 435, file);
    file.onchange = async () => {
      const selected = file.files?.[0]; if (!selected) return;
      try {
        if (selected.size > 10000000) throw new Error('File exceeds 10 MB');
        const added = storage.importGhosts(await selected.text());
        if (this.sys.isActive()) status.setText(`Imported ${added} ghosts.${storage.persistent ? '' : ' Storage unavailable; session only.'}`);
      } catch (error) { if (this.sys.isActive()) status.setText(error instanceof Error ? error.message : 'Import failed'); }
    };
    this.add.text(640, 485, `${storage.pros().length} pro ghosts saved · Import merges without adding race statistics`, { ...style, fontSize: '18px' }).setOrigin(0.5);
    button(660, 'Return to attract', () => this.scene.start('AttractScene'));
    this.events.once('shutdown', () => { file.onchange = null; });
  }
}
