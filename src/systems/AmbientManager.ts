import Phaser from 'phaser';
import { BiomeConfig } from '../data/BiomeData';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Bird        { x: number; y: number; vx: number; size: number; alpha: number; bobPhase: number; active: boolean; }
interface WindStreak  { x: number; y: number; len: number; alpha: number; speed: number; }
interface FallSilhouette { x: number; y: number; scale: number; alpha: number; drift: number; active: boolean; }
interface Particle    { x: number; y: number; vx: number; vy: number; alpha: number; life: number; col: number; size: number; }

export class AmbientManager {
  private scene: Phaser.Scene;
  private gfx:      Phaser.GameObjects.Graphics;   // depth 2 — behind obstacles
  private vigGfx:   Phaser.GameObjects.Graphics;   // depth 7 — in front of obstacles, behind HUD
  private birds:     Bird[] = [];
  private streaks:   WindStreak[] = [];
  private silhouettes: FallSilhouette[] = [];
  private particles: Particle[] = [];

  private birdBobTime  = 0;
  private birdSpawnTimer = 0;
  private gameWidth: number;
  private currentBiome?: BiomeConfig;
  private speedMeter = 0;   // 0-1 normalised scroll speed for vignette
  private paused = false;

  constructor(scene: Phaser.Scene, gameWidth: number) {
    this.scene     = scene;
    this.gameWidth = gameWidth;
    this.gfx    = scene.add.graphics().setDepth(2);
    this.vigGfx = scene.add.graphics().setDepth(7);
    this.init();
  }

  private init(): void {
    const h = this.scene.scale.height;
    const w = this.gameWidth;

    // Pre-seed birds
    for (let i = 0; i < 5; i++) {
      this.birds.push(this.makeBird(Math.random() * w, h * (0.05 + Math.random() * 0.5), true));
    }
    // Pre-seed wind streaks
    for (let i = 0; i < 22; i++) {
      this.streaks.push({
        x:     Math.random() * w,
        y:     Math.random() * h,
        len:   20 + Math.random() * 50,
        alpha: 0.03 + Math.random() * 0.07,
        speed: 0.35 + Math.random() * 0.35,
      });
    }
    // Pre-seed background silhouettes
    for (let i = 0; i < 4; i++) {
      this.silhouettes.push(this.makeSilhouette(true));
    }
  }

  private makeBird(x: number, y: number, placed = false): Bird {
    const dir = Math.random() > 0.5 ? 1 : -1;
    return {
      x:        placed ? x : (dir > 0 ? -30 : this.gameWidth + 30),
      y:        placed ? y : this.scene.scale.height * (0.05 + Math.random() * 0.5),
      vx:       dir * (32 + Math.random() * 55),
      size:     4 + Math.random() * 6,
      alpha:    0.15 + Math.random() * 0.45,
      bobPhase: Math.random() * Math.PI * 2,
      active:   true,
    };
  }

  private makeSilhouette(placed = false): FallSilhouette {
    const w = this.gameWidth;
    const h = this.scene.scale.height;
    return {
      x:     30 + Math.random() * (w - 60),
      y:     placed ? Math.random() * h * 0.9 : h + 100,
      scale: 0.2 + Math.random() * 0.45,
      alpha: 0.08 + Math.random() * 0.14,
      drift: -(10 + Math.random() * 25),
      active: true,
    };
  }

  private spawnParticle(biome: BiomeConfig): void {
    const w = this.gameWidth;
    const h = this.scene.scale.height;
    const type = biome.ambientParticle;
    let p: Particle;
    if (type === 'ember' || type === 'spark') {
      p = {
        x: Math.random() * w, y: h * (0.4 + Math.random() * 0.55),
        vx: (Math.random() - 0.5) * 22,
        vy: -(18 + Math.random() * 30),
        alpha: 0.6 + Math.random() * 0.35,
        life: 0.8 + Math.random() * 0.5,
        col: type === 'ember' ? (Math.random() < 0.6 ? 0xff6600 : 0xff3300) : 0xffaa00,
        size: 1.5 + Math.random() * 2,
      };
    } else if (type === 'drip' || type === 'blood_drip') {
      p = {
        x: Math.random() * w, y: 0,
        vx: 0, vy: 40 + Math.random() * 60,
        alpha: 0.4 + Math.random() * 0.3,
        life: 1.0 + Math.random() * 0.5,
        col: type === 'blood_drip' ? 0x990011 : 0x4488aa,
        size: 2 + Math.random() * 1.5,
      };
    } else if (type === 'crystal_spark' || type === 'neon_spark') {
      const col = type === 'crystal_spark' ? 0x00eeff : (Math.random() < 0.5 ? 0xff00ff : 0x00ffff);
      p = {
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 15,
        vy: -(5 + Math.random() * 15),
        alpha: 0.7 + Math.random() * 0.3,
        life: 0.4 + Math.random() * 0.4,
        col,
        size: 1.5 + Math.random() * 2,
      };
    } else if (type === 'star_streak') {
      p = {
        x: Math.random() * w, y: Math.random() * h * 0.6,
        vx: (Math.random() - 0.5) * 4,
        vy: -(2 + Math.random() * 5),
        alpha: 0.3 + Math.random() * 0.5,
        life: 1.5 + Math.random(),
        col: 0xffffff,
        size: 1 + Math.random(),
      };
    } else if (type === 'feather') {
      p = {
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 10,
        vy: -(3 + Math.random() * 8),
        alpha: 0.3 + Math.random() * 0.4,
        life: 2 + Math.random(),
        col: 0xffffff,
        size: 3 + Math.random() * 2,
      };
    } else {
      // cloud_wisp default
      p = {
        x: Math.random() * w, y: Math.random() * h * 0.5,
        vx: (Math.random() - 0.5) * 8,
        vy: -(3 + Math.random() * 8),
        alpha: 0.10 + Math.random() * 0.12,
        life: 2 + Math.random(),
        col: 0xffffff,
        size: 4 + Math.random() * 5,
      };
    }
    this.particles.push(p);
  }

  setBiome(biome: BiomeConfig): void { this.currentBiome = biome; }
  setSpeed(normSpeed: number): void  { this.speedMeter = Phaser.Math.Clamp(normSpeed, 0, 1); }
  pause(): void  { this.paused = true; }
  resume(): void { this.paused = false; }

  reset(gameWidth: number): void {
    this.gameWidth    = gameWidth;
    this.birds        = [];
    this.streaks      = [];
    this.silhouettes  = [];
    this.particles    = [];
    this.birdSpawnTimer = 0;
    this.init();
  }

  update(delta: number, scrollDelta: number): void {
    if (this.paused) return;

    this.birdBobTime   += delta * 0.0024;
    this.birdSpawnTimer += delta;

    const h = this.scene.scale.height;
    const w = this.gameWidth;

    const g = this.gfx;
    g.clear();

    // ── Wind streaks (horizontal, scroll upward with world) ───────────────
    const streakAlpha = 0.04 + this.speedMeter * 0.10;
    for (const s of this.streaks) {
      s.y -= scrollDelta * s.speed;
      if (s.y < -8) {
        s.y = h + 8;
        s.x   = Math.random() * w;
        s.len = 18 + Math.random() * 48;
        s.alpha = 0.03 + Math.random() * 0.07;
      }
      g.lineStyle(1, 0xbbccdd, s.alpha * (0.8 + this.speedMeter * 0.5));
      g.lineBetween(s.x, s.y, s.x + s.len, s.y + 0.5);
    }

    // ── Sky birds (only in sky biomes) ───────────────────────────────────
    const isSky = !this.currentBiome || this.currentBiome.type === 'sky';
    if (isSky) {
      this.birds = this.birds.filter(b => {
        if (!b.active) return false;
        b.x += b.vx * delta / 1000;
        b.y -= scrollDelta * 0.22;
        const bob = Math.sin(this.birdBobTime * 3.5 + b.bobPhase) * 0.7;

        if (b.x < -80 || b.x > w + 80 || b.y < -80 || b.y > h + 80) {
          b.active = false; return false;
        }

        // M-shape bird silhouette
        const s = b.size;
        const bx = b.x, by = b.y + bob;
        g.lineStyle(1.5, 0x7799aa, b.alpha);
        // Left wing
        g.lineBetween(bx - s,       by - s * 0.2,  bx - s * 0.3, by + s * 0.2);
        g.lineBetween(bx - s * 0.3, by + s * 0.2,  bx,           by);
        // Right wing
        g.lineBetween(bx,           by,             bx + s * 0.3, by + s * 0.2);
        g.lineBetween(bx + s * 0.3, by + s * 0.2,  bx + s,       by - s * 0.2);
        return true;
      });

      // Spawn bird flocks
      if (this.birdSpawnTimer > 2200 + Math.random() * 3000) {
        this.birdSpawnTimer = 0;
        const alive = this.birds.filter(b => b.active).length;
        if (alive < 8) {
          // Spawn a V-formation flock
          const flockSize = 2 + Math.floor(Math.random() * 4);
          const leadBird  = this.makeBird(0, 0);
          this.birds.push(leadBird);
          for (let i = 1; i < flockSize; i++) {
            const f = this.makeBird(0, 0);
            f.vx = leadBird.vx * (0.88 + Math.random() * 0.16);
            // V-formation offset
            const side = i % 2 === 0 ? 1 : -1;
            f.y = leadBird.y + Math.abs(i) * 14 * side + Math.random() * 8;
            f.x = leadBird.x - Math.abs(i) * 18 * Math.sign(leadBird.vx);
            this.birds.push(f);
          }
        }
      }
    }

    // ── Biome ambient particles ───────────────────────────────────────────
    if (this.currentBiome && Math.random() < 0.06 * delta / 16) {
      if (this.particles.length < 40) this.spawnParticle(this.currentBiome);
    }

    const dt = delta / 1000;
    this.particles = this.particles.filter(p => {
      p.x  += p.vx * dt;
      p.y  += p.vy * dt - scrollDelta * 0.3;
      p.life -= dt;
      p.alpha *= (1 - dt * 0.55);
      if (p.life <= 0 || p.alpha < 0.02 || p.y < -20 || p.y > h + 20) return false;

      g.fillStyle(p.col, p.alpha);
      if (p.size > 2.5) {
        g.fillEllipse(p.x, p.y, p.size, p.size * 1.4);
      } else {
        g.fillCircle(p.x, p.y, p.size);
      }
      return true;
    });

    // ── Background falling silhouettes (tiny people in distance) ─────────
    for (const s of this.silhouettes) {
      if (!s.active) continue;
      s.y -= scrollDelta + s.drift * dt;
      if (s.y < -80) { s.active = false; continue; }

      const sc = s.scale;
      const sx = s.x, sy = s.y;
      const col = isSky ? 0x334466 : 0x111122;
      const a   = s.alpha;

      // Head
      g.fillStyle(col, a);
      g.fillCircle(sx, sy, 3 * sc);
      // Body
      g.fillStyle(col, a * 0.85);
      g.fillRect(sx - 1.5 * sc, sy + 3 * sc, 3 * sc, 7 * sc);
      // Arms spread (falling position)
      g.fillRect(sx - 6.5 * sc, sy + 4 * sc, 5 * sc, 1.5 * sc);
      g.fillRect(sx + 1.5 * sc, sy + 4 * sc, 5 * sc, 1.5 * sc);
      // Legs
      g.fillRect(sx - 2.5 * sc, sy + 10 * sc, 2 * sc, 4 * sc);
      g.fillRect(sx + 0.5 * sc, sy + 10 * sc, 2 * sc, 4 * sc);
    }

    // Respawn inactive silhouettes
    for (let i = 0; i < this.silhouettes.length; i++) {
      if (!this.silhouettes[i].active && Math.random() < 0.0015 * delta) {
        this.silhouettes[i] = this.makeSilhouette(false);
      }
    }

    // ── Speed-based vignette (drawn at higher depth) ──────────────────────
    this.drawVignette(w, h, scrollDelta, delta);
  }

  private drawVignette(w: number, h: number, scrollDelta: number, delta: number): void {
    const vg = this.vigGfx;
    vg.clear();

    // Normalize scroll delta to 0-1 range (60 = slow, 280+ = fast)
    const targetSpeed = Phaser.Math.Clamp((scrollDelta - 1.5) / 10, 0, 1);
    this.speedMeter += (targetSpeed - this.speedMeter) * 0.04;

    if (this.speedMeter < 0.04) return;

    const intensity = this.speedMeter;

    // Corner vignette — 4 rounded gradient corners
    const cornerR = 80 + intensity * 60;
    const edgeAlpha = intensity * 0.45;

    // Top edge darker (rushing upward from top)
    for (let row = 0; row < 55; row++) {
      const t = row / 55;
      const a = edgeAlpha * (1 - t) * 0.6;
      if (a < 0.005) continue;
      vg.fillStyle(0x000000, a);
      vg.fillRect(0, row, w, 1);
    }

    // Bottom edge (rushing into depths)
    for (let row = 0; row < 40; row++) {
      const t = row / 40;
      const a = edgeAlpha * (1 - t) * 0.3;
      if (a < 0.005) continue;
      vg.fillStyle(0x000000, a);
      vg.fillRect(0, h - row - 1, w, 1);
    }

    // Left/right side bands (tunnel feel)
    for (let col = 0; col < 45; col++) {
      const t = col / 45;
      const a = edgeAlpha * (1 - t) * 0.5;
      if (a < 0.005) continue;
      vg.fillStyle(0x000000, a);
      vg.fillRect(col, 0, 1, h);
      vg.fillRect(w - col - 1, 0, 1, h);
    }

    // Radial speed lines from top-centre at high speed
    if (intensity > 0.45) {
      const lineAlpha = (intensity - 0.45) / 0.55 * 0.22;
      vg.lineStyle(1, 0xffffff, lineAlpha);
      const cx = w / 2;
      const cy = -h * 0.3;
      const lineCount = 24;
      for (let i = 0; i < lineCount; i++) {
        const angle = (i / lineCount) * Math.PI * 2;
        const dist  = 180 + Math.random() * 80;
        const ldist = dist + 60 + intensity * 50;
        vg.lineBetween(
          cx + Math.cos(angle) * dist,
          cy + Math.sin(angle) * dist,
          cx + Math.cos(angle) * ldist,
          cy + Math.sin(angle) * ldist,
        );
      }
    }
  }

  cleanup(): void {
    this.gfx.destroy();
    this.vigGfx.destroy();
    this.birds       = [];
    this.streaks     = [];
    this.silhouettes = [];
    this.particles   = [];
  }
}
