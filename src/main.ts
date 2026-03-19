import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './scenes/HUDScene';
import { DeathScene } from './scenes/DeathScene';
import { SettingsScene } from './scenes/SettingsScene';
import { PlayerSelectScene } from './scenes/PlayerSelectScene';
import { PauseScene } from './scenes/PauseScene';

const W = window.innerWidth;
const H = window.innerHeight;

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  backgroundColor: '#0a0a0a',
  parent: 'game-container',
  scene: [MenuScene, GameScene, HUDScene, DeathScene, SettingsScene, PlayerSelectScene, PauseScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    pixelArt: true,
    antialias: false,
    antialiasGL: false,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  input: { activePointers: 3, gamepad: true },
};

const game = new Phaser.Game(config);
if (import.meta.env.DEV) (window as any).__game = game;
