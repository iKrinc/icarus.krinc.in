import Phaser from 'phaser';
import { soundSynth } from '../utils/SoundSynth';
import { PlayerManager } from '../utils/PlayerManager';
import { COLORS } from '../constants';

interface DeathData {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  cycles: number;
  playerName?: string;
}

export class DeathScene extends Phaser.Scene {
  constructor() { super({ key: 'DeathScene' }); }

  create(data: DeathData): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Darken overlay
    const overlay = this.add.rectangle(0, 0, w, h, 0x000000, 0).setOrigin(0, 0);
    this.tweens.add({ targets: overlay, alpha: 0.75, duration: 500 });

    // Panel
    const panelW = Math.min(w - 32, 320);
    const panelH = data.playerName ? 320 : 300;
    const px = w / 2;
    const py = h / 2;

    const panel = this.add.graphics().setAlpha(0);
    panel.fillStyle(0x0a0a0a, 0.95);
    panel.lineStyle(2, COLORS.ORANGE, 1);
    panel.fillRoundedRect(px - panelW / 2, py - panelH / 2, panelW, panelH, 6);
    panel.strokeRoundedRect(px - panelW / 2, py - panelH / 2, panelW, panelH, 6);
    // Corner accents
    panel.fillStyle(COLORS.ORANGE, 1);
    const corners: [number, number][] = [
      [px - panelW / 2, py - panelH / 2],
      [px + panelW / 2 - 6, py - panelH / 2],
      [px - panelW / 2, py + panelH / 2 - 6],
      [px + panelW / 2 - 6, py + panelH / 2 - 6],
    ];
    corners.forEach(([cx, cy]) => panel.fillRect(cx, cy, 6, 6));
    this.tweens.add({ targets: panel, alpha: 1, duration: 400, delay: 200 });

    // DEAD banner
    const deadText = this.add.text(px, py - panelH / 2 - 20, 'DEAD', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '28px',
      color: '#e74c3c',
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5, 0.5).setAlpha(0).setScale(2);
    this.tweens.add({ targets: deadText, alpha: 1, scaleX: 1, scaleY: 1, duration: 400, ease: 'Back.easeOut', delay: 100 });

    let rowY = py - panelH / 2 + 28;

    // Player name
    if (data.playerName) {
      this.add.text(px, rowY, data.playerName, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '9px',
        color: '#ff9500',
      }).setOrigin(0.5, 0.5);
      rowY += 22;
    }

    // Score label + value
    this.add.text(px, rowY, 'SCORE', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#666666',
    }).setOrigin(0.5, 0.5);
    rowY += 20;

    const scoreVal = this.add.text(px, rowY, String(data.score), {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '26px',
      color: '#ffffff',
    }).setOrigin(0.5, 0.5).setAlpha(0);
    this.tweens.add({ targets: scoreVal, alpha: 1, duration: 400, delay: 380 });
    rowY += 32;

    // New best / best score
    if (data.isNewBest) {
      const newBest = this.add.text(px, rowY, '* NEW BEST *', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: '#ffd700',
      }).setOrigin(0.5, 0.5).setAlpha(0);
      this.tweens.add({ targets: newBest, alpha: 1, duration: 300, delay: 580 });
      this.tweens.add({ targets: newBest, scaleX: 1.1, scaleY: 1.1, duration: 500, yoyo: true, repeat: -1, delay: 800 });

      if (!this.textures.exists('__WHITE')) {
        const g = this.make.graphics({ x: 0, y: 0 } as any);
        g.fillStyle(0xffffff); g.fillRect(0, 0, 4, 4);
        g.generateTexture('__WHITE', 4, 4); g.destroy();
      }
      const pts = this.add.particles(px, rowY, '__WHITE', {
        speed: { min: 50, max: 120 }, angle: { min: 0, max: 360 },
        scale: { start: 0.3, end: 0 }, lifespan: 800, quantity: 0,
        tint: [0xffd700, 0xff9500],
      });
      this.time.delayedCall(700, () => pts.explode(25));
    } else {
      this.add.text(px, rowY, `BEST: ${data.bestScore.toLocaleString()}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '9px',
        color: '#666666',
      }).setOrigin(0.5, 0.5);
    }
    rowY += 24;

    // Cycles
    this.add.text(px, rowY, `CYCLES: ${data.cycles}`, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#666666',
    }).setOrigin(0.5, 0.5);
    rowY += 18;

    // Divider
    const divG = this.add.graphics();
    divG.lineStyle(1, COLORS.ORANGE, 0.25);
    divG.lineBetween(px - panelW / 2 + 20, rowY, px + panelW / 2 - 20, rowY);
    rowY += 16;

    // ── AGAIN button (→ player select) ──────────────────────────────────────
    const btnW = 180, btnH = 46;
    const btn = this.add.graphics().setAlpha(0).setInteractive(
      new Phaser.Geom.Rectangle(px - btnW / 2, rowY, btnW, btnH),
      Phaser.Geom.Rectangle.Contains,
    );
    btn.fillStyle(COLORS.ORANGE, 1);
    btn.fillRoundedRect(px - btnW / 2, rowY, btnW, btnH, 4);
    btn.lineStyle(2, 0xffffff, 0.25);
    btn.strokeRoundedRect(px - btnW / 2, rowY, btnW, btnH, 4);
    this.tweens.add({ targets: btn, alpha: 1, duration: 300, delay: 600 });

    const btnText = this.add.text(px, rowY + btnH / 2, 'PLAY AGAIN', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '11px',
      color: '#000000',
    }).setOrigin(0.5, 0.5).setAlpha(0);
    this.tweens.add({ targets: btnText, alpha: 1, duration: 300, delay: 600 });

    btn.on('pointerover', () => btn.setAlpha(0.82));
    btn.on('pointerout',  () => btn.setAlpha(1));
    btn.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      this.cameras.main.flash(200, 255, 255, 255, false);

      const scenePlugin = this.scene;
      const hasPlayers = PlayerManager.getAll().length > 0;

      this.time.delayedCall(200, () => {
        // Stop death screen, open player select over the still-running GameScene
        scenePlugin.stop('DeathScene');
        scenePlugin.launch('PlayerSelectScene', {
          mode: hasPlayers ? 'select' : 'create',
          onDone: () => {
            // PlayerSelectScene stops itself after onDone
            const game = scenePlugin.get('GameScene') as any;
            game.restartGame();
            // Wake HUDScene (it was put to sleep by GameScene.showDeathScreen)
            if (scenePlugin.isSleeping('HUDScene')) {
              scenePlugin.wake('HUDScene');
            } else if (!scenePlugin.isActive('HUDScene')) {
              scenePlugin.launch('HUDScene');
            }
            scenePlugin.bringToTop('HUDScene');
          },
        });
      });
    });

    rowY += btnH + 10;

    // ── MAIN MENU button ─────────────────────────────────────────────────────
    const menuBtn = this.add.text(px, rowY, 'MAIN MENU', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#666666',
    }).setOrigin(0.5, 0.5).setInteractive().setAlpha(0);
    this.tweens.add({ targets: menuBtn, alpha: 1, duration: 300, delay: 800 });
    menuBtn.on('pointerover', () => menuBtn.setColor('#aaaaaa'));
    menuBtn.on('pointerout',  () => menuBtn.setColor('#555555'));
    menuBtn.on('pointerdown', () => {
      soundSynth.stopMusic();
      this.scene.stop('DeathScene');
      this.scene.stop('HUDScene');
      this.scene.stop('GameScene');
      this.scene.start('MenuScene');
    });

    // Ensure white particle texture
    if (!this.textures.exists('__WHITE')) {
      const g = this.make.graphics({ x: 0, y: 0 } as any);
      g.fillStyle(0xffffff); g.fillRect(0, 0, 4, 4);
      g.generateTexture('__WHITE', 4, 4); g.destroy();
    }
  }
}
