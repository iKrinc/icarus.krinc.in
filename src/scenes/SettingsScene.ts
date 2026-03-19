import Phaser from 'phaser';
import { soundSynth } from '../utils/SoundSynth';
import { SaveManager } from '../utils/SaveManager';
import { ControlScheme, COLORS } from '../constants';

export class SettingsScene extends Phaser.Scene {
  private selectedScheme: ControlScheme = ControlScheme.DRAG;

  constructor() { super({ key: 'SettingsScene' }); }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.selectedScheme = SaveManager.getControlScheme();

    // Overlay
    const overlay = this.add.rectangle(0, 0, w, h, 0x000000, 0.85).setOrigin(0, 0);
    overlay.setInteractive();

    // Panel
    const pw = Math.min(w - 20, 320);
    const ph = 380;
    const px = w / 2;
    const py = h / 2;

    const panel = this.add.graphics();
    panel.fillStyle(0x0a0a0a, 0.98);
    panel.lineStyle(2, COLORS.ORANGE, 1);
    panel.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 8);
    panel.strokeRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 8);

    // Title
    this.add.text(px, py - ph / 2 + 24, 'SETTINGS', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '12px',
      color: '#ff6a00',
    }).setOrigin(0.5, 0.5);

    // Divider
    const divG = this.add.graphics();
    divG.lineStyle(1, COLORS.ORANGE, 0.3);
    divG.lineBetween(px - pw / 2 + 16, py - ph / 2 + 44, px + pw / 2 - 16, py - ph / 2 + 44);

    // Controls section
    this.add.text(px - pw / 2 + 16, py - ph / 2 + 60, 'TOUCH CONTROLS', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#666666',
    });

    // Keyboard / gamepad note
    const noteY = py - ph / 2 + 195;
    this.add.text(px, noteY, 'Arrows / WASD / gamepad: always on', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '7px',
      color: '#444444',
    }).setOrigin(0.5, 0.5);

    const schemes = [
      { id: ControlScheme.DRAG, label: 'DRAG', desc: 'Drag finger to steer', demo: this.makeDragDemo.bind(this) },
      { id: ControlScheme.TAP, label: 'TAP', desc: 'Tap sides to move', demo: this.makeTapDemo.bind(this) },
      { id: ControlScheme.SWIPE, label: 'SWIPE', desc: 'Swipe to dash', demo: this.makeSwipeDemo.bind(this) },
    ];

    const schemeY = py - ph / 2 + 85;
    const schemeSpacing = (pw - 32) / 3;

    schemes.forEach((s, i) => {
      const x = px - pw / 2 + 16 + i * schemeSpacing + schemeSpacing / 2;
      const container = this.add.container(x, schemeY + 40);

      const bg = this.add.graphics();
      const selected = s.id === this.selectedScheme;
      const bw = schemeSpacing - 8;
      const bh = 70;

      bg.fillStyle(selected ? 0x331a00 : 0x111111, 1);
      bg.lineStyle(2, selected ? COLORS.ORANGE : 0x333333, 1);
      bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 4);
      bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 4);

      const demo = s.demo(0, -18, bw - 12);
      const lbl = this.add.text(0, 18, s.label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '9px',
        color: selected ? '#ff6a00' : '#666666',
      }).setOrigin(0.5, 0.5);

      container.add([bg, demo, lbl]);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-bw / 2, -bh / 2, bw, bh),
        Phaser.Geom.Rectangle.Contains
      );
      container.on('pointerdown', () => {
        this.selectedScheme = s.id;
        SaveManager.setControlScheme(s.id);
        soundSynth.playMenuSelect();
        this.scene.restart();
      });
    });

    // Volume
    const volY = py + 60;
    this.add.text(px, volY - 20, 'AUDIO', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#666666',
    }).setOrigin(0.5, 0.5);

    this.makeVolumeSlider(px - 50, volY + 10, 100, 'SFX', SaveManager.getSfxVol(), (v) => {
      soundSynth.setSfxVol(v); SaveManager.setSfxVol(v);
    });
    this.makeVolumeSlider(px - 50, volY + 40, 100, 'MUS', SaveManager.getMusicVol(), (v) => {
      soundSynth.setMusicVol(v); SaveManager.setMusicVol(v);
    });

    // Close button
    const closeBtn = this.add.text(px, py + ph / 2 - 26, '< BACK', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#555555',
    }).setOrigin(0.5, 0.5).setInteractive();
    closeBtn.on('pointerover', () => closeBtn.setColor('#ffffff'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#555555'));
    closeBtn.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      this.scene.stop('SettingsScene');
    });
  }

  private makeDragDemo(x: number, y: number, _w: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.lineStyle(1, 0xff6a00, 0.7);
    g.strokeCircle(0, 0, 10);
    g.lineBetween(-14, 0, 14, 0);
    g.lineBetween(10, -4, 14, 0);
    g.lineBetween(10, 4, 14, 0);
    c.add(g);

    // Animate
    this.tweens.add({ targets: g, x: 10, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return c;
  }

  private makeTapDemo(x: number, y: number, _w: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0xff6a00, 0.5);
    g.fillRect(-18, -10, 14, 20);
    g.fillRect(4, -10, 14, 20);
    c.add(g);
    return c;
  }

  private makeSwipeDemo(x: number, y: number, _w: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.lineStyle(2, 0xff6a00, 0.8);
    g.lineBetween(-14, 0, 14, 0);
    g.lineBetween(8, -6, 14, 0);
    g.lineBetween(8, 6, 14, 0);
    c.add(g);
    this.tweens.add({ targets: g, x: 8, duration: 400, yoyo: true, repeat: -1, ease: 'Power2' });
    return c;
  }

  private makeVolumeSlider(x: number, y: number, trackW: number, label: string, value: number, onChange: (v: number) => void): void {
    this.add.text(x - 18, y, label, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: '#666666',
    }).setOrigin(1, 0.5);

    const track = this.add.graphics();
    track.lineStyle(1, 0x333333, 1);
    track.lineBetween(x, y, x + trackW, y);

    const fill = this.add.graphics();
    fill.fillStyle(COLORS.ORANGE, 1);
    fill.fillRect(x, y - 1, trackW * value, 3);

    const handle = this.add.graphics();
    handle.fillStyle(0xffffff, 1);
    handle.fillRect(x + trackW * value - 3, y - 5, 6, 10);
    handle.setInteractive(
      new Phaser.Geom.Rectangle(x + trackW * value - 16, y - 16, 32, 32),
      Phaser.Geom.Rectangle.Contains
    );

    let dragging = false;
    handle.on('pointerdown', () => { dragging = true; });
    this.input.on('pointerup', () => { dragging = false; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!dragging) return;
      const v = Phaser.Math.Clamp((p.x - x) / trackW, 0, 1);
      fill.clear();
      fill.fillStyle(COLORS.ORANGE, 1);
      fill.fillRect(x, y - 1, trackW * v, 3);
      handle.clear();
      handle.fillStyle(0xffffff, 1);
      handle.fillRect(x + trackW * v - 3, y - 5, 6, 10);
      onChange(v);
    });
  }
}
