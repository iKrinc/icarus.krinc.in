import Phaser from 'phaser';
import { soundSynth } from '../utils/SoundSynth';

export class PauseScene extends Phaser.Scene {
  constructor() { super({ key: 'PauseScene' }); }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // ── Darkened overlay ──────────────────────────────────────────────────────
    this.add.rectangle(0, 0, w, h, 0x000000, 0.68).setOrigin(0, 0).setDepth(0);

    // ── Panel ─────────────────────────────────────────────────────────────────
    const pw = Math.min(260, w * 0.72);
    const ph = 272;
    const px = w / 2 - pw / 2;
    const py = h / 2 - ph / 2;

    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x050508, 0.97);
    panel.fillRoundedRect(px, py, pw, ph, 8);
    panel.lineStyle(2, 0xff6a00, 0.85);
    panel.strokeRoundedRect(px, py, pw, ph, 8);
    // Inner highlight
    panel.lineStyle(1, 0xff6a00, 0.18);
    panel.strokeRoundedRect(px + 3, py + 3, pw - 6, ph - 6, 6);

    // ── Title — draw pause icon with Graphics (emoji broken in pixel font) ────
    const iconG = this.add.graphics().setDepth(2);
    iconG.fillStyle(0xff7700, 1);
    const iconX = w / 2 - 62;
    const iconY = py + 42;
    iconG.fillRoundedRect(iconX,      iconY - 8, 7, 16, 1);  // left bar
    iconG.fillRoundedRect(iconX + 11, iconY - 8, 7, 16, 1);  // right bar

    this.add.text(w / 2 - 26, py + 42, 'PAUSED', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#ff7700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0, 0.5).setDepth(2);

    // Divider
    const divGfx = this.add.graphics().setDepth(2);
    divGfx.lineStyle(1, 0x332211, 0.6);
    divGfx.lineBetween(px + 20, py + 68, px + pw - 20, py + 68);

    // ── Buttons — taller for easier mobile touch ───────────────────────────────
    const btnW = pw - 36;
    this.makeBtn(w / 2, py + 110, btnW, 42, 'RESUME',  0xff6a00, () => this.resume());
    this.makeBtn(w / 2, py + 164, btnW, 42, 'RESTART', 0xff9500, () => this.restart());
    this.makeBtn(w / 2, py + 218, btnW, 42, 'QUIT',    0xe74c3c, () => this.quit());

    // ── ESC to resume ─────────────────────────────────────────────────────────
    const escKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    escKey?.once('down', () => this.resume());

    // Slide in animation
    const allObjs = this.children.getAll();
    allObjs.forEach(obj => { (obj as any).setAlpha?.(0); });
    this.tweens.add({ targets: allObjs, alpha: 1, duration: 180, ease: 'Power2' });
  }

  private makeBtn(x: number, y: number, bw: number, bh: number, label: string, color: number, cb: () => void): void {
    const c = this.add.container(x, y).setDepth(2);
    const g = this.add.graphics();

    g.fillStyle(0x0d0d0f, 1);
    g.lineStyle(1.5, color, 0.55);
    g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);
    g.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);

    const t = this.add.text(0, 0, label, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: `#${color.toString(16).padStart(6, '0')}`,
    }).setOrigin(0.5, 0.5);

    c.add([g, t]);
    c.setInteractive(new Phaser.Geom.Rectangle(-bw / 2, -bh / 2, bw, bh), Phaser.Geom.Rectangle.Contains);
    c.on('pointerover', () => {
      g.clear();
      g.fillStyle(color, 0.14);
      g.lineStyle(1.5, color, 0.85);
      g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);
      g.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);
      t.setColor('#ffffff');
    });
    c.on('pointerout', () => {
      g.clear();
      g.fillStyle(0x0d0d0f, 1);
      g.lineStyle(1.5, color, 0.55);
      g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);
      g.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 5);
      t.setColor(`#${color.toString(16).padStart(6, '0')}`);
    });
    c.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      cb();
    });
  }

  private resume(): void {
    this.tweens.add({
      targets: this.children.getAll(), alpha: 0, duration: 120,
      onComplete: () => {
        this.scene.stop('PauseScene');
        this.scene.resume('GameScene');
      },
    });
  }

  private restart(): void {
    this.scene.stop('PauseScene');
    this.scene.stop('HUDScene');
    soundSynth.stopMusic();
    this.scene.start('GameScene');
  }

  private quit(): void {
    this.scene.stop('PauseScene');
    this.scene.stop('HUDScene');
    this.scene.stop('GameScene');
    soundSynth.stopMusic();
    this.scene.start('MenuScene');
  }
}
