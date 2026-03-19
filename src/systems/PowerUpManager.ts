import Phaser from 'phaser';
import { PowerUp, PowerUpType, randomPowerUpType, POWERUP_CONFIGS } from '../entities/PowerUp';
import { Difficulty } from '../constants';

export class PowerUpManager {
  private scene: Phaser.Scene;
  private pool: PowerUp[] = [];
  private spawnTimer = 0;
  private spawnInterval = 6000; // spawn more frequently
  private activeType: PowerUpType | null = null;
  private activeTimer = 0;
  private activeDuration = 0;
  private difficulty: Difficulty = Difficulty.PILOT;
  private paused = false;
  private gameWidth = 360;
  private maxHp = 200;

  onActivate?: (type: PowerUpType, duration: number) => void;
  onExpire?: () => void;
  onClearAll?: () => void;
  onHeal?: (amount: number) => void;
  onDoubleScore?: (active: boolean) => void;
  onWings?: (duration: number) => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    for (let i = 0; i < 6; i++) {
      const p = new PowerUp(scene);
      p.setActive(false).setVisible(false).setDepth(6);
      this.pool.push(p);
    }
  }

  setDifficulty(d: Difficulty) { this.difficulty = d; }
  setGameWidth(w: number) { this.gameWidth = w; }
  setMaxHp(hp: number) { this.maxHp = hp; }
  pause()  { this.paused = true; }
  resume() { this.paused = false; }

  update(delta: number, scrollDelta: number): void {
    if (this.paused) return;
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.spawnInterval = 5000 + Math.random() * 5000;
      this.spawnRandom();
    }
    for (const pu of this.pool) { if (pu.active) pu.update(delta, scrollDelta); }
    if (this.activeType && !POWERUP_CONFIGS[this.activeType].isOneShot) {
      this.activeTimer -= delta;
      if (this.activeTimer <= 0) {
        const expiredType = this.activeType;
        this.activeType = null;
        this.onExpire?.();
        if (expiredType === 'double_score') this.onDoubleScore?.(false);
      }
    }
  }

  private spawnRandom(): void {
    const noMedkit = this.difficulty === Difficulty.ICARUS;
    const type = randomPowerUpType(!noMedkit);
    const x = 50 + Math.random() * (this.gameWidth - 100);
    // Spawn below screen, will move up with world
    const y = this.scene.scale.height + 50;
    let pu = this.pool.find(p => !p.active);
    if (!pu) { pu = new PowerUp(this.scene); pu.setDepth(6); this.pool.push(pu); }
    pu.spawn(type, x, y);
  }

  checkCollection(px: number, py: number): void {
    for (const pu of this.pool) {
      if (!pu.active) continue;
      if (pu.overlapsPlayer(px, py)) { pu.collect(); this.activate(pu.puType); break; }
    }
  }

  private activate(type: PowerUpType): void {
    const cfg = POWERUP_CONFIGS[type];
    if (type === 'clearer') { this.onClearAll?.(); return; }
    if (type === 'medkit') { this.onHeal?.(Math.round(this.maxHp * 0.30)); return; }
    if (type === 'double_score') { this.onDoubleScore?.(true); }
    if (type === 'wings') { this.onWings?.(cfg.duration); }
    this.activeType = type;
    this.activeDuration = cfg.duration;
    this.activeTimer = cfg.duration;
    this.onActivate?.(type, cfg.duration);
  }

  getActive(): { type: PowerUpType; timeLeft: number; duration: number } | null {
    if (!this.activeType) return null;
    return { type: this.activeType, timeLeft: this.activeTimer, duration: this.activeDuration };
  }

  clearAll(): void { this.pool.forEach(p => { p.setActive(false).setVisible(false); }); }
  reset(): void { this.clearAll(); this.spawnTimer = 0; this.activeType = null; this.activeTimer = 0; }
}
