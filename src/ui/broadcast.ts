import Phaser from 'phaser';

export const BLUE = 0x00aeef;
export const NAVY = 0x0b1220;
export const FONT = 'Barlow Condensed';
export function panel(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number, color = 0x14263c, alpha = 1): void {
  g.fillStyle(color, alpha).fillPoints([{ x: x + 16, y }, { x: x + width, y }, { x: x + width - 16, y: y + height }, { x, y: y + height }], true);
}
export function aircraft(g: Phaser.GameObjects.Graphics, x: number, y: number, color = BLUE, alpha = 1, scale = 1): void {
  g.fillStyle(BLUE, alpha * 0.12).fillEllipse(x - 25 * scale, y, 80 * scale, 25 * scale);
  g.fillStyle(0x9de8ff, alpha * 0.8).fillTriangle(x - 40 * scale, y, x - 17 * scale, y - 4 * scale, x - 17 * scale, y + 4 * scale);
  const points = [36, 0, 5, -6, -17, -25, -25, -25, -17, -5, -29, -10, -33, -8, -27, 0, -33, 8, -29, 10, -17, 5, -25, 25, -17, 25, 5, 6];
  g.fillStyle(color, alpha).fillPoints(Array.from({ length: points.length / 2 }, (_, i) => ({ x: x + points[i * 2] * scale, y: y + points[i * 2 + 1] * scale })), true);
  g.fillStyle(0x0b1220, alpha).fillEllipse(x + 7 * scale, y, 17 * scale, 4 * scale);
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
    const chrome = scene.add.graphics().setDepth(900);
    panel(chrome, 26, 14, 90, 26, BLUE);
    scene.add.text(44, 16, '● LIVE', { fontFamily: FONT, fontSize: '18px', color: '#ffffff' }).setDepth(901);
    scene.add.text(1254, 704, 'UPDRAFT / AIR RACING', { fontFamily: FONT, fontSize: '13px', color: '#7190ac' }).setOrigin(1, 1).setDepth(901);
    const wipe = scene.add.graphics().setDepth(20000);
    panel(wipe, -100, 0, 1500, 720, NAVY);
    panel(wipe, -100, 0, 40, 720, BLUE);
    scene.tweens.add({ targets: wipe, x: 1500, duration: 260, ease: 'Cubic.easeOut', onComplete: () => wipe.destroy() });
  }
}
