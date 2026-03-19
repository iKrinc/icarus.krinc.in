import Phaser from 'phaser';
import { COLORS } from '../constants';
import { PowerUpType, POWERUP_CONFIGS } from '../entities/PowerUp';

export class HUDScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private multiplierText!: Phaser.GameObjects.Text;

  // HP Bar
  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpBarFill!: Phaser.GameObjects.Graphics;
  private hpBarBorder!: Phaser.GameObjects.Graphics;
  private hpValueText!: Phaser.GameObjects.Text;
  private hpLabelText!: Phaser.GameObjects.Text;
  private currentHp = 200;
  private maxHp = 200;
  private displayHp = 200; // smooth lerp

  // Double score indicator
  private doubleScoreLabel!: Phaser.GameObjects.Text;

  // Power-up panel
  private powerUpPanel!: Phaser.GameObjects.Container;
  private powerUpIcon!: Phaser.GameObjects.Text;
  private powerUpLabel!: Phaser.GameObjects.Text;
  private powerUpBar!: Phaser.GameObjects.Graphics;
  private powerUpBorder!: Phaser.GameObjects.Graphics;
  private activePU: { type: PowerUpType; duration: number } | null = null;
  private puTimer = 0;

  // Warning overlay
  private warningOverlay!: Phaser.GameObjects.Rectangle;

  // HP bar layout constants (set in create based on screen width)
  private barX = 8;
  private barY = 8;
  private barW = 100;
  private barH = 12;

  constructor() { super({ key: 'HUDScene' }); }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // HP bar width: responsive, capped at 100px — keeps it well left of centred score
    this.barW = Math.min(100, Math.round(w * 0.26));

    // ── Score ──────────────────────────────────────────────────────────────────
    this.scoreText = this.add.text(w / 2, 24, '0', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '20px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5, 0.5).setDepth(100);

    this.multiplierText = this.add.text(w / 2, 44, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#ff9500',
    }).setOrigin(0.5, 0.5).setDepth(100);

    // ── HP Bar ─────────────────────────────────────────────────────────────────
    const bx = this.barX;
    const by = this.barY;
    const bw = this.barW;
    const bh = this.barH;

    // Dark backing
    this.hpBarBg = this.add.graphics().setDepth(100);
    this.hpBarBg.fillStyle(0x111111, 0.88);
    this.hpBarBg.fillRoundedRect(bx - 1, by - 1, bw + 2, bh + 2, 3);

    // Filled portion (drawn dynamically)
    this.hpBarFill = this.add.graphics().setDepth(101);

    // Border
    this.hpBarBorder = this.add.graphics().setDepth(102);
    this.hpBarBorder.lineStyle(1, 0x333333, 1);
    this.hpBarBorder.strokeRoundedRect(bx - 1, by - 1, bw + 2, bh + 2, 3);

    // "HP" label below bar
    this.hpLabelText = this.add.text(bx, by + bh + 3, 'HP', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '7px',
      color: '#555555',
    }).setOrigin(0, 0).setDepth(102);

    // HP numeric value — below bar, right of "HP" label (never overlaps centred score)
    this.hpValueText = this.add.text(bx + 22, by + bh + 3, '200', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '7px',
      color: '#888888',
    }).setOrigin(0, 0).setDepth(102);

    this.redrawHpBar(this.maxHp, this.maxHp);

    // ── Double Score Indicator — lives right of the score, away from pause btn ──
    this.doubleScoreLabel = this.add.text(w / 2 + 46, 24, '2×', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#ff9500',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0, 0.5).setDepth(100).setAlpha(0);

    // Pulse tween (runs but invisible until needed)
    this.tweens.add({
      targets: this.doubleScoreLabel,
      scaleX: 1.12, scaleY: 1.12,
      duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });

    // ── Power-up Panel ─────────────────────────────────────────────────────────
    const panelX = w - 54;
    const panelY = h - 70;
    this.powerUpPanel = this.add.container(panelX, panelY).setDepth(100).setAlpha(0);
    this.powerUpBorder = this.add.graphics();
    this.powerUpBorder.lineStyle(2, 0xff6a00, 1);
    this.powerUpBorder.fillStyle(0x0a0a0a, 0.88);
    this.powerUpBorder.fillRoundedRect(-26, -26, 52, 52, 6);
    this.powerUpBorder.strokeRoundedRect(-26, -26, 52, 52, 6);

    this.powerUpIcon = this.add.text(0, -6, '', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
    }).setOrigin(0.5, 0.5);
    this.powerUpLabel = this.add.text(0, 14, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: '#ff9500',
    }).setOrigin(0.5, 0.5);
    this.powerUpBar = this.add.graphics();
    this.powerUpPanel.add([this.powerUpBorder, this.powerUpBar, this.powerUpIcon, this.powerUpLabel]);

    // ── Pause Button (top-right) ───────────────────────────────────────────────
    const pauseBtn = this.add.text(w - 14, 16, '⏸', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#444444',
    }).setOrigin(1, 0.5).setDepth(102).setInteractive();
    pauseBtn.on('pointerover', () => pauseBtn.setColor('#ff9500'));
    pauseBtn.on('pointerout',  () => pauseBtn.setColor('#444444'));
    pauseBtn.on('pointerdown', () => {
      const gs = this.scene.get('GameScene') as any;
      gs.pauseGame?.();
    });

    // ── Warning Overlay ────────────────────────────────────────────────────────
    this.warningOverlay = this.add.rectangle(0, 0, w, h, 0xff0000, 0)
      .setOrigin(0, 0).setDepth(99);

    // ── Game Event Listeners ───────────────────────────────────────────────────
    const gameScene = this.scene.get('GameScene');

    gameScene.events.on('scoreChange', (s: number) => {
      this.scoreText.setText(String(s));
    });

    gameScene.events.on('multiplierChange', (m: number) => {
      if (m > 1.01) {
        this.multiplierText.setText(`×${m.toFixed(1)}`).setAlpha(1);
        this.tweens.killTweensOf(this.multiplierText);
        this.tweens.add({ targets: this.multiplierText, scaleX: 1.3, scaleY: 1.3, duration: 80, yoyo: true });
      } else {
        this.multiplierText.setText('');
      }
    });

    gameScene.events.on('hpChange', (hp: number, max: number) => {
      this.currentHp = hp;
      this.maxHp = max;
      // immediate redraw; lerp handled in update
      this.redrawHpBar(hp, max);
      if (hp / max < 0.25 && hp > 0) this.triggerDangerPulse();
    });

    gameScene.events.on('doubleScore', (active: boolean) => {
      this.tweens.add({ targets: this.doubleScoreLabel, alpha: active ? 1 : 0, duration: 300 });
    });

    gameScene.events.on('powerUpActivate', (type: PowerUpType, duration: number) => {
      this.activePU = { type, duration };
      this.puTimer = duration;
      const cfg = POWERUP_CONFIGS[type];
      const colorHex = `#${cfg.color.toString(16).padStart(6, '0')}`;
      this.powerUpIcon.setText(cfg.icon).setColor(colorHex);
      this.powerUpLabel.setText(cfg.label);
      this.powerUpBorder.clear();
      this.powerUpBorder.lineStyle(2, cfg.color, 1);
      this.powerUpBorder.fillStyle(0x0a0a0a, 0.90);
      this.powerUpBorder.fillRoundedRect(-26, -26, 52, 52, 6);
      this.powerUpBorder.strokeRoundedRect(-26, -26, 52, 52, 6);
      this.tweens.add({ targets: this.powerUpPanel, alpha: 1, duration: 300 });
    });

    gameScene.events.on('powerUpExpire', () => {
      this.activePU = null;
      this.tweens.add({ targets: this.powerUpPanel, alpha: 0, duration: 400 });
    });
  }

  shutdown(): void {
    // Remove all listeners added to GameScene so they don't accumulate across restarts
    const gameScene = this.scene.get('GameScene');
    if (gameScene) {
      gameScene.events.off('scoreChange');
      gameScene.events.off('multiplierChange');
      gameScene.events.off('hpChange');
      gameScene.events.off('doubleScore');
      gameScene.events.off('powerUpActivate');
      gameScene.events.off('powerUpExpire');
    }
  }

  // ── HP Bar Rendering ─────────────────────────────────────────────────────────
  private redrawHpBar(hp: number, maxHp: number): void {
    const g = this.hpBarFill;
    g.clear();

    const pct = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    if (pct <= 0) {
      this.hpValueText.setText('0').setColor('#e74c3c');
      return;
    }

    const color = this.getHpColor(pct);
    const bx = this.barX;
    const by = this.barY;
    const bw = this.barW;
    const bh = this.barH;
    const fillW = bw * pct;

    g.fillStyle(color, 0.92);
    g.fillRoundedRect(bx, by, fillW, bh, 2);

    // Glossy highlight strip
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(bx + 1, by + 1, Math.max(0, fillW - 2), Math.floor(bh * 0.35));

    // Segment tick marks every 25%
    g.lineStyle(1, 0x000000, 0.25);
    for (let t = 0.25; t < 1; t += 0.25) {
      const tx = bx + bw * t;
      if (tx < bx + fillW) {
        g.lineBetween(tx, by + 1, tx, by + bh - 1);
      }
    }

    // HP text
    const colorStr = `#${color.toString(16).padStart(6, '0')}`;
    this.hpValueText.setText(String(hp)).setColor(colorStr);
  }

  private getHpColor(pct: number): number {
    let c1: Phaser.Display.Color;
    let c2: Phaser.Display.Color;
    let t: number;

    if (pct > 0.6) {
      // Yellow → Green
      c1 = Phaser.Display.Color.ValueToColor(0xffdd00);
      c2 = Phaser.Display.Color.ValueToColor(0x00cc44);
      t = (pct - 0.6) / 0.4;
    } else if (pct > 0.3) {
      // Orange → Yellow
      c1 = Phaser.Display.Color.ValueToColor(0xff6a00);
      c2 = Phaser.Display.Color.ValueToColor(0xffdd00);
      t = (pct - 0.3) / 0.3;
    } else {
      // Red → Orange
      c1 = Phaser.Display.Color.ValueToColor(0xe74c3c);
      c2 = Phaser.Display.Color.ValueToColor(0xff6a00);
      t = pct / 0.3;
    }

    const steps = 100;
    const step = Math.round(t * steps);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(c1, c2, steps, step);
    return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
  }

  private triggerDangerPulse(): void {
    this.tweens.killTweensOf(this.warningOverlay);
    this.tweens.add({
      targets: this.warningOverlay,
      alpha: 0.13,
      duration: 220,
      yoyo: true,
      repeat: 3,
    });
  }

  // ── Update Loop ──────────────────────────────────────────────────────────────
  update(time: number, delta: number): void {
    // Power-up timer bar
    if (this.activePU && !POWERUP_CONFIGS[this.activePU.type].isOneShot) {
      this.puTimer -= delta;
      const frac = Math.max(0, this.puTimer / this.activePU.duration);
      const cfg = POWERUP_CONFIGS[this.activePU.type];

      const g = this.powerUpBar;
      g.clear();
      g.fillStyle(cfg.color, 0.9);
      g.fillRect(-24, 20, 48 * frac, 4);
      g.lineStyle(1, 0x2a2a2a, 1);
      g.strokeRect(-24, 20, 48, 4);

      // Flash when nearly expired
      if (frac < 0.2) {
        this.powerUpPanel.setAlpha(0.5 + Math.sin(time * 0.022) * 0.5);
      } else {
        this.powerUpPanel.setAlpha(1);
      }
    }
  }
}
