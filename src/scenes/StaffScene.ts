import Phaser from 'phaser';
import { storage } from '../storage';
import type { Run } from '../sim/recording';
import { go } from '../ui/broadcast';
import { returnWhenIdle, STAFF_IDLE_MS } from '../ui/idle';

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
      this.time.delayedCall(300, () => input.focus({ preventScroll: true }));
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.repeat) this.children.list.filter((child): child is Phaser.GameObjects.Text => child instanceof Phaser.GameObjects.Text).find(child => child.text === 'Save pro ghost')?.emit('pointerdown');
      });
      button(295, 'Save pro ghost', () => {
        const name = input.value.trim();
        if (!name) { status.setText('Enter a name first.'); return; }
        storage.savePro({ ...run, name });
        go(this, 'StaffScene', {});
      });
    } else button(205, 'Record a new pro run', () => go(this, 'RaceScene', { seed: 42, proMode: true }));
    button(365, 'Export all ghosts', () => {
      const url = URL.createObjectURL(new Blob([storage.exportGhosts()], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'ghost-aim-ghosts.json'; link.click();
      this.time.delayedCall(1000, () => URL.revokeObjectURL(url));
      status.setText('Ghost collection exported.');
    });
    const file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json';
    file.setAttribute('aria-label', 'Import ghost JSON');
    this.add.dom(640, 435, file);
    // Never discard an unsaved pro recording, or leave while the file picker is open.
    returnWhenIdle(this, STAFF_IDLE_MS, () => Boolean(run) || document.activeElement === file);
    file.addEventListener('cancel', () => file.blur());
    file.onchange = async () => {
      file.blur();
      const selected = file.files?.[0]; if (!selected) return;
      try {
        if (selected.size > 10000000) throw new Error('File exceeds 10 MB');
        const added = storage.importGhosts(await selected.text());
        if (this.sys.isActive()) status.setText(`Imported ${added} ghosts.${storage.persistent ? '' : ' Storage unavailable; session only.'}`);
      } catch (error) { if (this.sys.isActive()) status.setText(error instanceof Error ? error.message : 'Import failed'); }
    };
    this.add.text(640, 485, `${storage.pros().length} pro ghosts saved · Import merges without adding session statistics`, { ...style, fontSize: '18px' }).setOrigin(0.5);
    this.add.text(640, 530, 'R RECORD / E EXPORT / TAB FILE INPUT / ESC BACK', { ...style, fontSize: '18px' }).setOrigin(0.5);
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement && event.key !== 'Escape') return;
      if (event.key === 'Escape') go(this, 'AttractScene');
      else if (event.key.toLowerCase() === 'r') go(this, 'RaceScene', { seed: 42, proMode: true });
      else if (event.key.toLowerCase() === 'e') this.children.list.filter((child): child is Phaser.GameObjects.Text => child instanceof Phaser.GameObjects.Text).find(child => child.text === 'Export all ghosts')?.emit('pointerdown');
    };
    this.input.keyboard?.on('keydown', keydown);
    this.events.once('shutdown', () => this.input.keyboard?.off('keydown', keydown));
    button(660, 'Return to attract', () => go(this, 'AttractScene'));
    this.events.once('shutdown', () => { file.onchange = null; });
  }
}
