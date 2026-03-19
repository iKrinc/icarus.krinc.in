import Phaser from 'phaser';
import { Obstacle } from '../entities/Obstacle';
import { OBSTACLE_CONFIGS, ObstacleConfig } from '../data/ObstacleData';
import { BiomeConfig } from '../data/BiomeData';
import { OBSTACLE_SPAWN_Y, SPAWN_INTERVAL_BASE, SPAWN_INTERVAL_MIN, NEAR_MISS_THRESHOLD } from '../constants';

interface SpawnEntry { xNorm: number; obstacleId: string; delay: number }
interface SpawnPattern { positions: SpawnEntry[] }

function buildPatterns(biome: BiomeConfig): SpawnPattern[] {
  const ids = biome.obstacleIds;
  const pick = () => ids[Math.floor(Math.random() * ids.length)];
  return [
    { positions: [{ xNorm: 0.5,  obstacleId: pick(), delay: 0 }] },
    { positions: [{ xNorm: 0.22, obstacleId: pick(), delay: 0 }, { xNorm: 0.78, obstacleId: pick(), delay: 80 }] },
    { positions: [{ xNorm: 0.15, obstacleId: pick(), delay: 0 }, { xNorm: 0.5,  obstacleId: pick(), delay: 120 }, { xNorm: 0.85, obstacleId: pick(), delay: 0 }] },
    { positions: [{ xNorm: 0.1,  obstacleId: pick(), delay: 0 }, { xNorm: 0.28, obstacleId: pick(), delay: 160 }] },
    { positions: [{ xNorm: 0.72, obstacleId: pick(), delay: 0 }, { xNorm: 0.90, obstacleId: pick(), delay: 160 }] },
    { positions: [{ xNorm: 0.3,  obstacleId: pick(), delay: 0 }, { xNorm: 0.7,  obstacleId: pick(), delay: 280 }] },
  ];
}

export class ObstacleManager {
  private scene: Phaser.Scene;
  private pool: Obstacle[] = [];
  private spawnTimer = 0;
  private spawnInterval = SPAWN_INTERVAL_BASE;
  private patterns: SpawnPattern[] = [];
  private density = 1.0;
  private gameWidth = 360;
  private playerRef?: { x: number; y: number };
  private paused = false;
  private nearMissCallback?: () => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    for (let i = 0; i < 24; i++) {
      const o = new Obstacle(scene);
      o.setActive(false).setVisible(false).setDepth(5);
      this.pool.push(o);
    }
  }

  setBiome(biome: BiomeConfig): void { this.patterns = buildPatterns(biome); this.clearAll(); }
  setDensity(d: number)  { this.density = d; }
  setGameWidth(w: number) { this.gameWidth = w; }
  setPlayerRef(ref: { x: number; y: number }) { this.playerRef = ref; }
  setNearMissCallback(cb: () => void) { this.nearMissCallback = cb; }
  pause()  { this.paused = true; }
  resume() { this.paused = false; }

  update(delta: number, scrollDelta: number, scrollSpeed: number): void {
    if (this.paused) return;
    this.spawnInterval = Math.max(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_BASE - (scrollSpeed - 90) * 2.2) / this.density;
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.spawnPattern();
    }
    for (const obs of this.pool) {
      if (!obs.active) continue;
      obs.update(delta, scrollDelta, this.gameWidth);
    }
  }

  private spawnPattern(): void {
    const pattern = this.patterns[Math.floor(Math.random() * this.patterns.length)];
    for (const entry of pattern.positions) {
      const cfg = OBSTACLE_CONFIGS[entry.obstacleId];
      if (!cfg) continue;
      const x = entry.xNorm * this.gameWidth;
      this.scene.time.delayedCall(entry.delay, () => this.spawnObstacle(cfg, x));
    }
  }

  private spawnObstacle(cfg: ObstacleConfig, x: number): void {
    let obs = this.pool.find(o => !o.active);
    if (!obs) {
      obs = new Obstacle(this.scene);
      obs.setDepth(5);
      this.pool.push(obs);
    }
    // Spawn just below visible screen (dynamic so it works at any resolution)
    const spawnY = this.scene.scale.height + 60;
    obs.spawn(cfg, x, spawnY, this.gameWidth, this.playerRef);
  }

  checkCollisions(px: number, py: number, maxHp: number, ghost = false): { hit: boolean; dmg: number; nearMiss: boolean } {
    let hit = false, dmg = 0, nearMiss = false;
    for (const obs of this.pool) {
      if (!obs.active) continue;
      if (obs.overlapsPlayer(px, py)) {
        if (!ghost) {
          hit = true;
          dmg = Math.max(dmg, obs.getDamage(maxHp));
          obs.setActive(false).setVisible(false);
        }
        // in ghost mode: pass through, no damage, no destruction
      } else if (obs.nearMissCheck(px, py, NEAR_MISS_THRESHOLD)) {
        nearMiss = true;
      }
    }
    if (nearMiss && !hit) this.nearMissCallback?.();
    return { hit, dmg, nearMiss };
  }

  clearAllWithEffect(): void {
    const active = this.pool.filter(o => o.active);
    active.forEach(obs => {
      this.scene.tweens.add({
        targets: obs, scaleX: 0, scaleY: 0, alpha: 0, duration: 280, ease: 'Back.easeIn',
        onComplete: () => obs.setActive(false).setVisible(false).setScale(1).setAlpha(1),
      });
    });
  }

  clearAll(): void { this.pool.forEach(o => o.setActive(false).setVisible(false)); }
  getActive(): Obstacle[] { return this.pool.filter(o => o.active); }
}
