import Phaser from 'phaser';
import { AttractScene } from './scenes/AttractScene';
import { PickRivalScene } from './scenes/PickRivalScene';
import { RaceScene } from './scenes/RaceScene';
import { ResultScene } from './scenes/ResultScene';
import { StaffScene } from './scenes/StaffScene';
import { AnalyticsScene } from './scenes/AnalyticsScene';
import { storage } from './storage';
import { BroadcastPlugin } from './ui/broadcast';

await document.fonts.load('700 32px "Barlow Condensed"');

await Promise.all([1, 2, 3].map(async slot => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}ghosts/sample-${slot}.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    storage.importGhosts(await response.text());
  } catch (error) { console.warn(`Could not load sample ghost ${slot}`, error); }
}));

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  dom: { createContainer: true },
  width: 1280,
  height: 720,
  backgroundColor: '#0b1220',
  plugins: { scene: [{ key: 'BroadcastPlugin', plugin: BroadcastPlugin, mapping: 'broadcast' }] },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [AttractScene, PickRivalScene, RaceScene, ResultScene, StaffScene, AnalyticsScene],
};

export const game = new Phaser.Game(config);
