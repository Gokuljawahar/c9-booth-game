import Phaser from 'phaser';

export const BLUE = 0x00aeef;
export const NAVY = 0x0b1220;
export const FONT = 'Barlow Condensed';
export function liveBadge(scene: Phaser.Scene): void {
  const chrome = scene.add.graphics().setDepth(900);
  panel(chrome, 26, 14, 90, 26, BLUE);
  scene.add.text(44, 16, '● LIVE', { fontFamily: FONT, fontSize: '18px', color: '#ffffff' }).setDepth(901);
}
export function panel(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number, color = 0x14263c, alpha = 1): void {
  g.fillStyle(color, alpha).fillPoints([{ x: x + 16, y }, { x: x + width, y }, { x: x + width - 16, y: y + height }, { x, y: y + height }], true);
}
export function crosshair(g: Phaser.GameObjects.Graphics, x: number, y: number, color = BLUE, alpha = 1, scale = 1): void {
  g.lineStyle(3 * scale, color, alpha).strokeCircle(x, y, 18 * scale);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    g.lineBetween(x + dx * 11 * scale, y + dy * 11 * scale, x + dx * 28 * scale, y + dy * 28 * scale);
  }
  g.fillStyle(color, alpha).fillCircle(x, y, 3 * scale);
}

const leaving = new WeakSet<Phaser.Scene>();
export function go(scene: Phaser.Scene, key: string, data: object = {}): void {
  if (leaving.has(scene)) return;
  leaving.add(scene);
  const wipe = scene.add.graphics().setDepth(20000);
  panel(wipe, -1500, 0, 1500, 720, BLUE);
  scene.tweens.add({ targets: wipe, x: 1500, duration: 180, ease: 'Cubic.easeIn', onComplete: () => {
    leaving.delete(scene); scene.scene.start(key, data);
  } });
}

/** Scene plugin keeps broadcast chrome and typography consistent, including staff screens. */
export class BroadcastPlugin extends Phaser.Plugins.ScenePlugin {
  boot(): void { this.systems?.events.on(Phaser.Scenes.Events.CREATE, this.decorate, this); }
  private decorate(): void {
    const scene = this.scene;
    if (!scene) return;
    const bg = scene.add.graphics().setDepth(-100);
    bg.fillStyle(NAVY).fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 7; i++) panel(bg, 700 + i * 120, 0, 40, 720, BLUE, 0.035);
    const restyle = (objects: Phaser.GameObjects.GameObject[]) => {
      for (const object of objects) {
        if (object instanceof Phaser.GameObjects.Text) {
          object.setFontFamily(FONT);
          if (['#ffd477', '#ffd166', '#99ffdd'].includes(object.style.color as string)) object.setColor('#00aeef');
        } else if (object instanceof Phaser.GameObjects.Container) restyle(object.list);
      }
    };
    restyle(scene.children.list);
    liveBadge(scene);
    scene.add.text(1254, 704, 'GHOST AIM / BEAT THE PROS', { fontFamily: FONT, fontSize: '13px', color: '#7190ac' }).setOrigin(1, 1).setDepth(901);
    const label = () => scene.sound.mute ? '[M] SOUND OFF' : '[M] SOUND ON';
    const mute = scene.add.text(1254, 14, label(), { fontFamily: FONT, fontSize: '18px', color: '#7190ac', padding: { x: 8, y: 4 } })
      .setOrigin(1, 0).setDepth(901).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => { scene.sound.mute = !scene.sound.mute; });
    const relabel = () => mute.setText(label());
    scene.sound.on('mute', relabel);
    scene.events.once('shutdown', () => scene.sound.off('mute', relabel));
    const wipe = scene.add.graphics().setDepth(20000);
    panel(wipe, -100, 0, 1500, 720, NAVY);
    panel(wipe, -100, 0, 40, 720, BLUE);
    scene.tweens.add({ targets: wipe, x: 1500, duration: 260, ease: 'Cubic.easeOut', onComplete: () => wipe.destroy() });
  }
}
