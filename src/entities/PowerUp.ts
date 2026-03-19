import Phaser from 'phaser';

export type PowerUpType = 'parachute' | 'glider' | 'shield' | 'clearer' | 'slowtime' | 'ghost' | 'medkit' | 'wings' | 'double_score';

export interface PowerUpConfig {
  type: PowerUpType;
  color: number;
  label: string;
  icon: string;
  duration: number;
  isOneShot: boolean;
  desc: string;
}

export const POWERUP_CONFIGS: Record<PowerUpType, PowerUpConfig> = {
  parachute:    { type: 'parachute',    color: 0x00aaff, label: 'CHUTE',   icon: '▼', duration: 9000,  isOneShot: false, desc: 'Slows fall speed' },
  glider:       { type: 'glider',       color: 0x00ffaa, label: 'GLIDE',   icon: '◈', duration: 7000,  isOneShot: false, desc: 'Full glide control' },
  shield:       { type: 'shield',       color: 0x4444ff, label: 'SHIELD',  icon: '◉', duration: 0,     isOneShot: true,  desc: 'Absorbs next hit' },
  clearer:      { type: 'clearer',      color: 0xff6600, label: 'CLEAR',   icon: '◎', duration: 0,     isOneShot: true,  desc: 'Clears all obstacles' },
  slowtime:     { type: 'slowtime',     color: 0xaa00ff, label: 'SLOW',    icon: '◷', duration: 5000,  isOneShot: false, desc: 'Slows everything' },
  ghost:        { type: 'ghost',        color: 0x8888ff, label: 'GHOST',   icon: '◌', duration: 5000,  isOneShot: false, desc: 'Phase through obstacles' },
  medkit:       { type: 'medkit',       color: 0xff4444, label: '+HP',     icon: '+', duration: 0,     isOneShot: true,  desc: 'Restores 30% HP' },
  wings:        { type: 'wings',        color: 0xffd700, label: 'WINGS',   icon: '✦', duration: 6000,  isOneShot: false, desc: 'Speed boost + control' },
  double_score: { type: 'double_score', color: 0xff9500, label: '2X',      icon: '×', duration: 8000,  isOneShot: false, desc: 'Double score' },
};

const RARITY: Record<PowerUpType, number> = {
  parachute: 28, glider: 22, shield: 18, clearer: 14, slowtime: 9,
  ghost: 8, medkit: 14, wings: 12, double_score: 10,
};

export function randomPowerUpType(includemedkit = true): PowerUpType {
  const types = (Object.keys(RARITY) as PowerUpType[]).filter(t => includemedkit || t !== 'medkit');
  const total = types.reduce((s, t) => s + RARITY[t], 0);
  let r = Math.random() * total;
  for (const t of types) { r -= RARITY[t]; if (r <= 0) return t; }
  return 'parachute';
}

export class PowerUp extends Phaser.GameObjects.Container {
  puType!: PowerUpType;
  private gfx!: Phaser.GameObjects.Graphics;
  private labelText!: Phaser.GameObjects.Text;
  private bobTimer = 0;
  private collected = false;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.gfx = scene.add.graphics();
    this.labelText = scene.add.text(0, 0, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px', color: '#000000',
    }).setOrigin(0.5, 0.5);
    this.add([this.gfx, this.labelText]);
    scene.add.existing(this);
  }

  spawn(type: PowerUpType, x: number, y: number): void {
    this.puType = type;
    const cfg = POWERUP_CONFIGS[type];
    this.setPosition(x, y);
    this.bobTimer = Math.random() * Math.PI * 2;
    this.collected = false;
    this.setActive(true).setVisible(true).setAlpha(1).setScale(1);

    const g = this.gfx;
    g.clear();
    g.fillStyle(cfg.color, 0.18);
    g.fillCircle(0, 0, 24);
    g.lineStyle(2, cfg.color, 1);
    g.fillStyle(0x0a0a0a, 0.9);
    g.fillRoundedRect(-18, -18, 36, 36, 4);
    g.strokeRoundedRect(-18, -18, 36, 36, 4);
    g.fillStyle(cfg.color, 0.85);
    g.fillCircle(0, -2, 10);

    this.labelText.setText(cfg.icon).setColor(`#0a0a0a`).setFontSize('11px');
  }

  update(delta: number, scrollDelta: number): void {
    if (!this.active || this.collected) return;
    // Move upward with world
    this.y -= scrollDelta;
    this.bobTimer += delta * 0.003;
    this.y += Math.sin(this.bobTimer) * 0.35;
    if (this.y < -80) this.setActive(false).setVisible(false);
  }

  collect(): void {
    if (this.collected) return;
    this.collected = true;
    const cfg = POWERUP_CONFIGS[this.puType];
    this.scene.tweens.add({
      targets: this, scaleX: 2.2, scaleY: 2.2, alpha: 0,
      duration: 280, ease: 'Power2',
      onComplete: () => { this.setActive(false).setVisible(false); },
    });
    if (this.scene.textures.exists('__WHITE')) {
      const em = this.scene.add.particles(this.x, this.y, '__WHITE', {
        speed: { min: 50, max: 130 }, angle: { min: 0, max: 360 },
        scale: { start: 0.25, end: 0 }, lifespan: 380, quantity: 12,
        tint: [cfg.color, 0xffffff],
      });
      this.scene.time.delayedCall(450, () => em.destroy());
    }
  }

  overlapsPlayer(px: number, py: number): boolean {
    return Math.abs(this.x - px) < 28 && Math.abs(this.y - py) < 28;
  }
}
