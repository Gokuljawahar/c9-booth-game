import Phaser from 'phaser';
import { AttractScene } from './scenes/AttractScene';
import { PickRivalScene } from './scenes/PickRivalScene';
import { RaceScene } from './scenes/RaceScene';
import { ResultScene } from './scenes/ResultScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  dom: { createContainer: true },
  width: 1280,
  height: 720,
  backgroundColor: '#101820',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [AttractScene, PickRivalScene, RaceScene, ResultScene],
};

export const game = new Phaser.Game(config);
