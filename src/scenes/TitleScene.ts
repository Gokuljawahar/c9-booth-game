import Phaser from 'phaser';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create(): void {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, height / 2 - 60, 'Booth Game — WIP', {
        fontFamily: 'sans-serif',
        fontSize: '64px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const start = this.add
      .text(width / 2, height / 2 + 40, 'Click to start (placeholder)', {
        fontFamily: 'sans-serif',
        fontSize: '32px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    start.on('pointerdown', () => {
      // Placeholder only: no game logic yet.
      console.log('[TitleScene] start clicked (placeholder)');
    });
  }
}
