import Phaser from 'phaser';
import { go } from './broadcast';

export const IDLE_MS = 20000;
export const STAFF_IDLE_MS = 60000;
const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'input'] as const;

/** Returns an unattended screen to the intro. `busy` holds it open, for example while staff type a name. */
export function returnWhenIdle(scene: Phaser.Scene, ms: number, busy: () => boolean = () => false): void {
  let idle = 0;
  const wake = () => { idle = 0; };
  const tick = (_time: number, delta: number) => {
    idle = busy() ? 0 : idle + Math.min(delta, 250);
    if (idle >= ms) { idle = 0; go(scene, 'AttractScene'); }
  };
  for (const name of ACTIVITY) window.addEventListener(name, wake);
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => {
    for (const name of ACTIVITY) window.removeEventListener(name, wake);
    scene.events.off('update', tick);
  });
}
