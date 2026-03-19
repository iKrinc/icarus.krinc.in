import Phaser from 'phaser';
import { ObstacleConfig } from '../data/ObstacleData';
import { OBSTACLE_DESPAWN_Y, OBSTACLE_DAMAGE_TABLE } from '../constants';

// ── Custom per-obstacle draw dispatch ────────────────────────────────────────
type DrawFn = (g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number) => void;

function drawObstacle(id: string, g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  const fn = DRAW_MAP[id];
  if (fn) { fn(g, gg, cfg, frame); return; }
  drawGeneric(g, gg, cfg);
}

// ── Generic fallback ─────────────────────────────────────────────────────────
function drawGeneric(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;
  g.clear(); gg.clear();
  // Soft aura
  gg.fillStyle(cfg.color, 0.08);
  gg.fillEllipse(0, 0, cfg.width + 20, cfg.height + 20);
  g.lineStyle(2, cfg.accentColor, 0.9);
  g.fillStyle(cfg.color, 0.85);
  switch (cfg.shape) {
    case 'rect':
      g.fillRect(-hw, -hh, cfg.width, cfg.height);
      g.strokeRect(-hw, -hh, cfg.width, cfg.height);
      break;
    case 'triangle':
      g.fillTriangle(-hw, hh, 0, -hh, hw, hh);
      g.strokeTriangle(-hw, hh, 0, -hh, hw, hh);
      break;
    case 'circle':
      g.fillCircle(0, 0, Math.min(hw, hh));
      g.strokeCircle(0, 0, Math.min(hw, hh));
      break;
    case 'diamond': {
      const r = Math.min(hw, hh);
      g.fillTriangle(0, -r, r, 0, 0, r);
      g.fillTriangle(0, -r, -r, 0, 0, r);
      break;
    }
    case 'cross':
      g.fillRect(-hw, -hh / 3, cfg.width, cfg.height / 3);
      g.fillRect(-hw / 3, -hh, cfg.width / 3, cfg.height);
      break;
    case 'wing':
      g.fillTriangle(-hw, 0, -hw * 0.1, -hh, 0, hh * 0.4);
      g.fillTriangle(hw,  0,  hw * 0.1, -hh, 0, hh * 0.4);
      break;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function glow(gg: Phaser.GameObjects.Graphics, col: number, r: number, a = 0.12): void {
  gg.fillStyle(col, a);
  gg.fillCircle(0, 0, r);
}

// ── SKY OBSTACLES ─────────────────────────────────────────────────────────────

/** Passenger plane — proper side-view silhouette with swept wings, tail fins */
function drawPlane(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;   // 40
  const hh = cfg.height / 2;  // 11
  const fh = 4;               // fuselage half-thickness (slim tube)

  // Soft halo
  gg.fillStyle(cfg.color, 0.06);
  gg.fillEllipse(0, 0, cfg.width + 28, cfg.height + 22);

  // ── Fuselage (slim horizontal tube) ──────────────────────────────────────
  g.fillStyle(cfg.color, 0.90);
  g.lineStyle(1, cfg.accentColor, 0.35);
  g.fillRoundedRect(-hw, -fh, cfg.width, fh * 2, fh);
  g.strokeRoundedRect(-hw, -fh, cfg.width, fh * 2, fh);

  // Nose cone (pointed left)
  g.fillStyle(cfg.color, 0.95);
  g.fillTriangle(-hw, -fh + 1, -hw - 12, 0, -hw, fh - 1);

  // ── Main swept wings (extend full ±hh) ───────────────────────────────────
  g.fillStyle(cfg.color, 0.72);
  g.fillTriangle(-hw * 0.08, -fh, -hw * 0.42, -hh - 1, hw * 0.36, -fh + 1);
  g.fillTriangle(-hw * 0.08,  fh, -hw * 0.42,  hh + 1, hw * 0.36,  fh - 1);

  // ── Engine nacelles under wings ───────────────────────────────────────────
  g.fillStyle(0x848484, 0.75);
  g.fillEllipse(-hw * 0.22, -hh * 0.56, 15, 5);
  g.fillEllipse(-hw * 0.22,  hh * 0.56, 15, 5);
  g.fillStyle(0x1a1a1a, 0.75);
  g.fillCircle(-hw * 0.30, -hh * 0.56, 2);
  g.fillCircle(-hw * 0.30,  hh * 0.56, 2);

  // ── Cockpit windows (dark tinted strip) ───────────────────────────────────
  g.fillStyle(0x4499cc, 0.65);
  g.fillRoundedRect(-hw + 13, -fh + 0.5, 16, fh - 0.5, 1);

  // ── Passenger window row ──────────────────────────────────────────────────
  g.fillStyle(0x88ccee, 0.42);
  for (let i = 0; i < 7; i++) {
    g.fillRect(-hw * 0.05 + i * 8, -fh + 1, 4, 2);
  }

  // ── Vertical tail fin ─────────────────────────────────────────────────────
  g.fillStyle(cfg.color, 0.84);
  g.fillTriangle(hw - 16, -fh, hw + 1, -hh, hw + 2, -fh);

  // ── Horizontal stabilizers (small rear wings) ─────────────────────────────
  g.fillStyle(cfg.color, 0.66);
  g.fillTriangle(hw - 20, 0, hw - 7, -hh * 0.58, hw + 2, 0);
  g.fillTriangle(hw - 20, 0, hw - 7,  hh * 0.58, hw + 2, 0);

  // ── Blinking nav lights ────────────────────────────────────────────────────
  const blink = Math.floor(frame / 20) % 2 === 0;
  if (blink) {
    g.fillStyle(0xff2200, 1);  g.fillCircle(-hw * 0.44, -hh - 1, 2);
    g.fillStyle(0x00cc55, 1);  g.fillCircle(-hw * 0.44,  hh + 1, 2);
    g.fillStyle(0xffffff, 0.8); g.fillCircle(hw + 2, 0, 1.5);
  }
}

/** Bird silhouette — dark M-wing shape, small */
function drawBird(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;
  // Wing flap animation: two phases
  const flapDown = Math.floor(frame / 10) % 2 === 0;
  const flapY = flapDown ? 0 : -hh * 0.6;

  g.lineStyle(1.5, cfg.color, 0.75);
  g.fillStyle(cfg.color, 0.60);
  // Left wing
  g.fillTriangle(-hw, flapY, -hw * 0.15, -hh * 0.2, 0, hh * 0.3);
  // Right wing
  g.fillTriangle(hw, flapY, hw * 0.15, -hh * 0.2, 0, hh * 0.3);
  // Tiny body
  g.fillCircle(0, hh * 0.1, 3);
}

/** Hot-air balloon — teardrop envelope with gore panels, wicker basket, ropes */
function drawBalloon(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;   // 18
  const hh = cfg.height / 2;  // 26

  // Envelope geometry — tall teardrop
  const envCY  = -hh * 0.38;      // center of envelope, shifted up
  const envW   = cfg.width * 0.95; // 34.2px wide
  const envH   = hh * 1.26;        // 32.8px tall (taller than wide)
  const envHR  = envH / 2;
  const envWR  = envW / 2;

  // Outer glow
  gg.fillStyle(cfg.color, 0.14);
  gg.fillEllipse(0, envCY, envW + 14, envH + 12);

  // ── Main envelope body ────────────────────────────────────────────────────
  g.fillStyle(cfg.color, 0.88);
  g.lineStyle(2, cfg.accentColor, 0.80);
  g.fillEllipse(0, envCY, envW, envH);
  g.strokeEllipse(0, envCY, envW, envH);

  // ── Gore panels (6 vertical colour sections) ──────────────────────────────
  const panelColors = [cfg.accentColor, 0xffffff, cfg.color, cfg.accentColor, 0xffe066, cfg.color];
  for (let i = 0; i < 6; i++) {
    const midA = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(midA) * envWR * 0.52;
    const py = envCY + Math.sin(midA) * envHR * 0.52;
    g.fillStyle(panelColors[i], 0.24);
    g.fillEllipse(px, py, envWR * 0.55, envHR * 0.64);
  }
  // Gore dividing lines
  g.lineStyle(1, cfg.accentColor, 0.22);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    g.lineBetween(0, envCY - envHR * 0.08,
      Math.cos(angle) * envWR * 0.88, envCY + Math.sin(angle) * envHR * 0.88);
  }

  // ── Burner mouth (opening at bottom of envelope) ──────────────────────────
  const mouthY = envCY + envHR;
  g.fillStyle(0x0a0a0a, 0.50);
  g.fillEllipse(0, mouthY, hw * 0.65, hh * 0.14);
  g.fillStyle(0xff6a00, 0.30);                   // burner glow
  g.fillEllipse(0, mouthY - 2, hw * 0.42, hh * 0.10);

  // ── Ropes ─────────────────────────────────────────────────────────────────
  const baskTopY = hh * 0.44;
  g.lineStyle(1, 0x886622, 0.70);
  g.lineBetween(-hw * 0.28, mouthY + 2, -hw * 0.40, baskTopY);
  g.lineBetween( hw * 0.28, mouthY + 2,  hw * 0.40, baskTopY);
  g.lineBetween(-hw * 0.08, mouthY + 2, -hw * 0.18, baskTopY);
  g.lineBetween( hw * 0.08, mouthY + 2,  hw * 0.18, baskTopY);

  // ── Wicker basket ─────────────────────────────────────────────────────────
  const bw = hw * 0.88;   // ~15.8px wide
  const bh = hh * 0.26;   // ~6.8px tall
  g.fillStyle(0x8b5c22, 0.94);
  g.lineStyle(1, 0x5c3810, 0.85);
  g.fillRoundedRect(-bw / 2, baskTopY, bw, bh, 2);
  g.strokeRoundedRect(-bw / 2, baskTopY, bw, bh, 2);
  // Weave grid lines
  g.lineStyle(1, 0x5c3810, 0.32);
  g.lineBetween(-bw / 2, baskTopY + bh * 0.46, bw / 2, baskTopY + bh * 0.46);
  g.lineBetween(-bw / 2 + bw / 3,     baskTopY, -bw / 2 + bw / 3,     baskTopY + bh);
  g.lineBetween(-bw / 2 + bw * 2 / 3, baskTopY, -bw / 2 + bw * 2 / 3, baskTopY + bh);
  // Rim highlight
  g.fillStyle(0xffffff, 0.14);
  g.fillRect(-bw / 2 + 1, baskTopY + 1, bw - 2, 2);
}

/** Cloud with threatening icicle spike — organic multi-puff shape */
function drawCloudSpike(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;  // 30
  const hh = cfg.height / 2; // 15

  // Glow halo
  gg.fillStyle(0x9bbfd8, 0.12);
  gg.fillEllipse(0, -hh * 0.3, cfg.width + 20, 36);

  // ── Cloud body — layered puffs for depth ──────────────────────────────────
  // Dark underside (flat base shadow)
  g.fillStyle(0xaabfcc, 0.52);
  g.fillEllipse(0, -hh * 0.05, cfg.width * 0.88, 18);

  // Main puff arrangement (5 overlapping circles)
  g.fillStyle(0xffffff, 0.86);
  g.fillEllipse( 0,          -hh * 0.38, cfg.width * 0.65, 22); // centre
  g.fillEllipse(-hw * 0.52,  -hh * 0.48, cfg.width * 0.44, 18); // left
  g.fillEllipse( hw * 0.52,  -hh * 0.48, cfg.width * 0.40, 16); // right
  g.fillEllipse(-hw * 0.22,  -hh * 0.60, cfg.width * 0.36, 16); // upper-left
  g.fillEllipse( hw * 0.22,  -hh * 0.62, cfg.width * 0.32, 14); // upper-right

  // Bright highlights on top puffs
  g.fillStyle(0xffffff, 0.97);
  g.fillEllipse( 0,         -hh * 0.50, cfg.width * 0.34, 11);
  g.fillEllipse(-hw * 0.48, -hh * 0.58, cfg.width * 0.22,  8);

  // ── Icicle spike hanging down ──────────────────────────────────────────────
  const spikeBaseY = hh * 0.12;
  const spikeTipY  = hh + 4;

  // Main icicle (wide)
  g.fillStyle(0xc8e8f8, 0.90);
  g.lineStyle(1, 0x80b8d8, 0.78);
  g.fillTriangle(-9, spikeBaseY, 0, spikeTipY, 9, spikeBaseY);
  g.strokeTriangle(-9, spikeBaseY, 0, spikeTipY, 9, spikeBaseY);

  // Left facet (bright)
  g.fillStyle(0xffffff, 0.58);
  g.fillTriangle(-9, spikeBaseY, -1, spikeTipY - 4, 1, spikeBaseY + 3);

  // Smaller secondary icicle (right)
  g.fillStyle(0xbbd8ee, 0.66);
  g.fillTriangle(9, spikeBaseY + 2, 11, spikeBaseY + 2, 16, hh * 0.68);

  // Water drip at tip
  g.fillStyle(0xaaccee, 0.72);
  g.fillEllipse(0, spikeTipY + 2, 4, 5);
}

/** Jet aircraft — faster and sleeker than plane */
function drawJet(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;   // 45
  const hh = cfg.height / 2;  // 9

  gg.fillStyle(cfg.color, 0.07);
  gg.fillEllipse(0, 0, cfg.width + 24, 28);

  // Needle fuselage
  g.fillStyle(cfg.color, 0.82);
  g.lineStyle(1, cfg.accentColor, 0.5);
  // Nose cone triangle
  g.fillTriangle(-hw, 0, -hw + 20, -hh * 0.4, -hw + 20, hh * 0.4);
  // Main body
  g.fillRect(-hw + 20, -hh * 0.4, cfg.width - 28, hh * 0.8);
  // Tail
  g.fillTriangle(hw - 12, -hh * 0.4, hw, 0, hw - 12, hh * 0.4);

  // Delta wing
  g.fillStyle(cfg.color, 0.65);
  g.fillTriangle(-hw * 0.3, 0, hw * 0.35, -hh, hw * 0.35, hh);

  // Afterburner flicker
  if (Math.floor(frame / 4) % 3 < 2) {
    g.fillStyle(0xff8800, 0.8);
    g.fillTriangle(hw - 2, -3, hw + 14 + Math.random() * 6, 0, hw - 2, 3);
    g.fillStyle(0xffff00, 0.5);
    g.fillTriangle(hw, -1.5, hw + 8, 0, hw, 1.5);
  }

  // Canopy
  g.fillStyle(0x3388cc, 0.6);
  g.fillEllipse(-hw * 0.15, -hh * 0.2, 18, hh * 0.8);
}

/** UFO — disc shape with dome */
function drawUFO(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Green tractor-beam glow below
  gg.fillStyle(0x88ee44, 0.08);
  gg.fillTriangle(-hw * 0.6, hh, hw * 0.6, hh, 0, hh + 40);

  // Body disc
  g.fillStyle(cfg.color, 0.80);
  g.lineStyle(1, cfg.accentColor, 0.7);
  g.fillEllipse(0, hh * 0.15, cfg.width, hh * 0.9);
  g.strokeEllipse(0, hh * 0.15, cfg.width, hh * 0.9);

  // Dome on top
  g.fillStyle(0x88ee44, 0.55);
  g.fillEllipse(0, -hh * 0.1, hw * 0.8, hh * 0.9);

  // Light ring
  const lightCount = 6;
  for (let i = 0; i < lightCount; i++) {
    const a = (i / lightCount) * Math.PI * 2 + frame * 0.06;
    const lx = Math.cos(a) * hw * 0.65;
    const ly = hh * 0.15 + Math.sin(a) * hh * 0.12;
    const col = (Math.floor(frame / 8 + i) % 3 === 0) ? 0xffffff : 0x88ee44;
    g.fillStyle(col, 0.9);
    g.fillCircle(lx, ly, 2);
  }
}

/** Drone — X-frame quadcopter */
function drawDrone(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(cfg.accentColor, 0.10);
  gg.fillCircle(0, 0, Math.min(hw, hh) + 10);

  // Frame arms (X shape)
  g.lineStyle(3, cfg.color, 0.85);
  g.lineBetween(-hw, -hh, hw, hh);
  g.lineBetween(hw, -hh, -hw, hh);

  // Centre body
  g.fillStyle(cfg.color, 0.9);
  g.fillRoundedRect(-6, -5, 12, 10, 2);

  // Propellers (spinning circles at arm tips)
  const propAlpha = 0.45;
  g.fillStyle(cfg.accentColor, propAlpha);
  const propR = 7;
  [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].forEach(([px, py]) => {
    g.fillCircle(px as number, py as number, propR);
    g.lineStyle(1, cfg.accentColor, 0.7);
    const a = frame * 0.3;
    g.lineBetween(
      (px as number) + Math.cos(a) * propR * 0.8,
      (py as number) + Math.sin(a) * propR * 0.8,
      (px as number) - Math.cos(a) * propR * 0.8,
      (py as number) - Math.sin(a) * propR * 0.8,
    );
  });
}

/** Fireball — glowing rolling sphere */
function drawFireball(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const r = cfg.width / 2;

  // Outer glow
  gg.fillStyle(0xff4400, 0.14);
  gg.fillCircle(0, 0, r + 12);

  // Core
  g.fillStyle(0xffcc00, 0.95);
  g.fillCircle(0, 0, r * 0.55);

  // Flame tongues
  const tongues = 6;
  for (let i = 0; i < tongues; i++) {
    const a = (i / tongues) * Math.PI * 2 + frame * 0.08;
    const len = r * (0.7 + Math.sin(frame * 0.15 + i) * 0.3);
    g.fillStyle(i % 2 === 0 ? 0xff4400 : 0xff8800, 0.8);
    g.fillTriangle(
      0, 0,
      Math.cos(a - 0.3) * r * 0.5, Math.sin(a - 0.3) * r * 0.5,
      Math.cos(a) * len, Math.sin(a) * len,
    );
  }

  // Bright centre
  g.fillStyle(0xffffff, 0.7);
  g.fillCircle(0, 0, r * 0.25);
}

/** Demon wing — large swept wing */
function drawDemonWing(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(0xff0000, 0.09);
  gg.fillEllipse(0, 0, cfg.width + 20, cfg.height + 16);

  g.fillStyle(cfg.color, 0.85);
  g.lineStyle(1, cfg.accentColor, 0.7);
  // Left wing panel
  g.fillTriangle(-hw, 0, -hw * 0.4, -hh, hw * 0.1, hh * 0.4);
  // Right wing panel
  g.fillTriangle(hw, 0, hw * 0.4, -hh, -hw * 0.1, hh * 0.4);
  // Membrane lines
  g.lineStyle(1, cfg.accentColor, 0.4);
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    g.lineBetween(-hw * (1 - t * 0.5), -hh * t * 0.7, hw * 0.1 * (1 - t), hh * 0.4 * t);
    g.lineBetween( hw * (1 - t * 0.5), -hh * t * 0.7, -hw * 0.1 * (1 - t), hh * 0.4 * t);
  }
  // Claws
  g.fillStyle(cfg.accentColor, 0.7);
  [[-hw, 0], [-hw * 0.6, -hh * 0.5], [hw, 0], [hw * 0.6, -hh * 0.5]].forEach(([cx, cy]) => {
    g.fillTriangle((cx as number) - 3, cy as number, cx as number, (cy as number) - 6, (cx as number) + 3, cy as number);
  });
}

/** Satellite */
function drawSatellite(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Solar panels
  g.fillStyle(0x1155aa, 0.85);
  g.lineStyle(1, 0x3377cc, 0.6);
  g.fillRect(-hw, -4, hw * 0.55, 8);
  g.strokeRect(-hw, -4, hw * 0.55, 8);
  g.fillRect(hw * 0.45, -4, hw * 0.55, 8);
  g.strokeRect(hw * 0.45, -4, hw * 0.55, 8);

  // Panel grid lines
  g.lineStyle(1, 0x2266bb, 0.4);
  for (let i = 1; i < 4; i++) {
    g.lineBetween(-hw + i * (hw * 0.55 / 4), -4, -hw + i * (hw * 0.55 / 4), 4);
    g.lineBetween(hw * 0.45 + i * (hw * 0.55 / 4), -4, hw * 0.45 + i * (hw * 0.55 / 4), 4);
  }

  // Body
  g.fillStyle(cfg.color, 0.85);
  g.lineStyle(1, cfg.accentColor, 0.7);
  g.fillRoundedRect(-hw * 0.35, -hh, hw * 0.7, hh * 2, 2);
  g.strokeRoundedRect(-hw * 0.35, -hh, hw * 0.7, hh * 2, 2);

  // Dish antenna
  g.lineStyle(1, cfg.accentColor, 0.6);
  g.lineBetween(hw * 0.15, -hh, hw * 0.25, -hh - 8);
  g.fillStyle(cfg.accentColor, 0.5);
  g.fillEllipse(hw * 0.25, -hh - 10, 12, 7);
}

/** Angel wing — soft feathered */
function drawAngelWing(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(0xffffff, 0.14);
  gg.fillEllipse(0, 0, cfg.width + 16, cfg.height + 12);

  g.fillStyle(cfg.color, 0.82);
  // Left feathered wing
  g.fillTriangle(-hw, hh * 0.2, -hw * 0.35, -hh, hw * 0.08, hh * 0.6);
  // Right feathered wing
  g.fillTriangle(hw, hh * 0.2, hw * 0.35, -hh, -hw * 0.08, hh * 0.6);

  // Feather detail lines
  g.lineStyle(1, cfg.accentColor, 0.5);
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    // Left
    g.lineBetween(-hw + t * (hw - hw * 0.35), -hh + t * hh * 1.2, -hw * 0.35 + t * (hw * 0.43), hh * 0.6 * t);
    // Right
    g.lineBetween(hw - t * (hw - hw * 0.35), -hh + t * hh * 1.2, hw * 0.35 - t * (hw * 0.43), hh * 0.6 * t);
  }

  // Golden tips
  g.fillStyle(cfg.accentColor, 0.6);
  g.fillCircle(-hw + 2, hh * 0.15, 3);
  g.fillCircle(hw - 2, hh * 0.15, 3);
}

/** Light beam — vertical beam with heavenly glow */
function drawLightBeam(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Gradient beam — bright top, fades
  for (let seg = 0; seg < 8; seg++) {
    const t = seg / 8;
    const a = (0.4 - t * 0.38) * (0.7 + Math.sin(frame * 0.04) * 0.3);
    gg.fillStyle(0xffff99, a);
    gg.fillRect(-hw * (1 - t * 0.4), hh * (-1 + t * 2 / 8), hw * (2 - t * 0.8), hh * 2 / 8 + 2);
  }

  // Hard edge glow lines
  g.lineStyle(1, cfg.accentColor, 0.5 + Math.sin(frame * 0.06) * 0.2);
  g.lineBetween(-hw, -hh, -hw, hh);
  g.lineBetween(hw, -hh, hw, hh);
}

// ── CAVE OBSTACLES ────────────────────────────────────────────────────────────

/** Stalactite — pointed rock from ceiling */
function drawStalactite(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Ambient drip glow at tip
  gg.fillStyle(cfg.accentColor, 0.08);
  gg.fillCircle(0, hh * 0.8, 10);

  // Main rock body — irregular wedge
  g.fillStyle(cfg.color, 0.90);
  g.lineStyle(1, cfg.accentColor, 0.4);
  // Wider top (ceiling attachment), tapers to point at bottom
  g.fillTriangle(-hw * 0.9, -hh, hw * 0.9, -hh, 0, hh);
  g.strokeTriangle(-hw * 0.9, -hh, hw * 0.9, -hh, 0, hh);

  // Rock texture — lighter side planes
  g.fillStyle(cfg.accentColor, 0.22);
  g.fillTriangle(-hw * 0.9, -hh, 0, -hh * 0.1, 0, hh);  // left face lighter

  // Water drip
  g.fillStyle(0x5588aa, 0.6);
  g.fillEllipse(0, hh * 0.85, 4, 7);
}

/** Rock — irregular boulder */
function drawRock(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const r = Math.min(cfg.width, cfg.height) / 2;

  gg.fillStyle(cfg.color, 0.07);
  gg.fillCircle(0, 0, r + 8);

  // Irregular polygon approximation
  g.fillStyle(cfg.color, 0.88);
  g.lineStyle(2, cfg.accentColor, 0.5);
  // 8-point irregular polygon using fillTriangle fan
  const pts = [
    [-r * 0.9, -r * 0.3], [-r * 0.5, -r * 0.9], [r * 0.2, -r],
    [r * 0.9, -r * 0.4], [r * 0.85, r * 0.5], [r * 0.3, r * 0.9],
    [-r * 0.6, r * 0.8], [-r, r * 0.2],
  ];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    g.fillTriangle(0, 0, a[0], a[1], b[0], b[1]);
    g.lineBetween(a[0], a[1], b[0], b[1]);
  }
  // Highlight
  g.fillStyle(cfg.accentColor, 0.20);
  g.fillTriangle(-r * 0.3, -r * 0.5, r * 0.1, -r * 0.7, -r * 0.1, -r * 0.2);
}

/** Bat — leathery wings */
function drawBat(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Wing flap
  const flap = Math.sin(frame * 0.2) * hh * 0.4;

  g.fillStyle(cfg.color, 0.82);
  g.lineStyle(1, cfg.accentColor, 0.5);
  // Left wing membrane
  g.fillTriangle(-hw, flap, -hw * 0.45, -hh * 0.5, 0, hh * 0.3);
  g.fillTriangle(-hw * 0.45, -hh * 0.5, -hw * 0.15, hh * 0.1, 0, hh * 0.3);
  // Right wing mirror
  g.fillTriangle(hw, flap, hw * 0.45, -hh * 0.5, 0, hh * 0.3);
  g.fillTriangle(hw * 0.45, -hh * 0.5, hw * 0.15, hh * 0.1, 0, hh * 0.3);

  // Body
  g.fillStyle(0x221133, 0.9);
  g.fillEllipse(0, hh * 0.1, 8, 12);

  // Ears
  g.fillStyle(cfg.color, 0.7);
  g.fillTriangle(-4, -hh * 0.2, -7, -hh * 0.7, -1, -hh * 0.2);
  g.fillTriangle( 4, -hh * 0.2,  7, -hh * 0.7,  1, -hh * 0.2);

  // Red eyes
  g.fillStyle(0xff0044, 0.9);
  g.fillCircle(-3, 0, 1.5);
  g.fillCircle( 3, 0, 1.5);
}

/** Crystal shard — coloured prism */
function drawCrystalShard(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Pulsing inner glow
  const pulse = 0.12 + Math.sin(frame * 0.08) * 0.06;
  gg.fillStyle(cfg.color, pulse);
  gg.fillEllipse(0, 0, cfg.width + 16, cfg.height + 16);

  // Main prism faces
  g.fillStyle(cfg.color, 0.75);
  g.lineStyle(1, cfg.accentColor, 0.9);
  g.fillTriangle(-hw * 0.5, hh, 0, -hh, hw * 0.5, hh);
  g.strokeTriangle(-hw * 0.5, hh, 0, -hh, hw * 0.5, hh);
  // Secondary left face (darker)
  g.fillStyle(cfg.color, 0.45);
  g.fillTriangle(-hw * 0.5, hh, -hw * 0.85, hh * 0.3, 0, -hh);
  // Secondary right face
  g.fillStyle(cfg.accentColor, 0.30);
  g.fillTriangle(hw * 0.5, hh, hw * 0.85, hh * 0.3, 0, -hh);

  // Internal light lines
  g.lineStyle(1, cfg.accentColor, 0.5);
  g.lineBetween(0, -hh, 0, hh * 0.4);
  // Sparkle at top
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(0, -hh, 2);
}

/** Crystal pillar — tall glowing column */
function drawCrystalPillar(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(cfg.accentColor, 0.08 + Math.sin(frame * 0.05) * 0.04);
  gg.fillEllipse(0, 0, cfg.width + 18, cfg.height + 18);

  // Pillar body
  g.fillStyle(cfg.color, 0.70);
  g.lineStyle(1, cfg.accentColor, 0.6);
  g.fillRect(-hw, -hh, cfg.width, cfg.height);
  g.strokeRect(-hw, -hh, cfg.width, cfg.height);

  // Facet shading
  g.fillStyle(cfg.accentColor, 0.18);
  g.fillRect(-hw, -hh, hw * 0.5, cfg.height);

  // Horizontal crystal striations
  g.lineStyle(1, cfg.accentColor, 0.25);
  for (let y = -hh + 8; y < hh; y += 14) {
    g.lineBetween(-hw, y, hw, y);
  }

  // Pointed cap
  g.fillStyle(cfg.accentColor, 0.7);
  g.lineStyle(1, cfg.accentColor, 0.8);
  g.fillTriangle(-hw, -hh, hw, -hh, 0, -hh - 14);
  g.strokeTriangle(-hw, -hh, hw, -hh, 0, -hh - 14);
  g.fillStyle(0xffffff, 0.5);
  g.fillCircle(0, -hh - 14, 2);
}

/** Spike — sharp metal spike from ground/ceiling */
function drawSpike(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(cfg.accentColor, 0.07);
  gg.fillEllipse(0, 0, cfg.width + 12, cfg.height + 12);

  // Main spike
  g.fillStyle(cfg.color, 0.88);
  g.lineStyle(1, cfg.accentColor, 0.6);
  g.fillTriangle(-hw * 0.8, hh, 0, -hh, hw * 0.8, hh);
  g.strokeTriangle(-hw * 0.8, hh, 0, -hh, hw * 0.8, hh);

  // Metal sheen
  g.fillStyle(cfg.accentColor, 0.35);
  g.fillTriangle(-2, hh * 0.3, 0, -hh, 2, hh * 0.3);
  // Bright tip
  g.fillStyle(0xffffff, 0.7);
  g.fillCircle(0, -hh + 2, 2);
}

/** Saw blade — spinning metal disc */
function drawSawBlade(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const r = cfg.width / 2;

  gg.fillStyle(cfg.color, 0.09);
  gg.fillCircle(0, 0, r + 10);

  // Disc body
  g.fillStyle(cfg.color, 0.85);
  g.lineStyle(1, cfg.accentColor, 0.7);
  g.fillCircle(0, 0, r * 0.75);
  g.strokeCircle(0, 0, r * 0.75);

  // Teeth (8 triangles radiating out)
  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2 + frame * 0.06;
    const aNext = ((i + 0.5) / teeth) * Math.PI * 2 + frame * 0.06;
    const tx = Math.cos(a) * r;
    const ty = Math.sin(a) * r;
    const bx1 = Math.cos(a - 0.2) * r * 0.78;
    const by1 = Math.sin(a - 0.2) * r * 0.78;
    const bx2 = Math.cos(a + 0.2) * r * 0.78;
    const by2 = Math.sin(a + 0.2) * r * 0.78;
    g.fillStyle(cfg.accentColor, 0.8);
    g.fillTriangle(tx, ty, bx1, by1, bx2, by2);
  }

  // Bolt centre
  g.fillStyle(0x555555, 1);
  g.fillCircle(0, 0, r * 0.22);
  g.fillStyle(cfg.accentColor, 0.6);
  g.fillCircle(0, 0, r * 0.1);
}

/** Lava jet — horizontal spurt */
function drawLavaJet(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  // Hot glow
  gg.fillStyle(0xff4400, 0.15);
  gg.fillEllipse(0, 0, cfg.width + 20, cfg.height + 18);

  // Lava stream with animated turbulence
  const turb = Math.sin(frame * 0.15) * hh * 0.4;
  g.fillStyle(0xff4400, 0.90);
  g.fillEllipse(0, turb, cfg.width * 0.9, hh * 1.4);
  g.fillStyle(0xff8800, 0.75);
  g.fillEllipse(0, turb * 0.5, cfg.width * 0.65, hh * 0.9);
  g.fillStyle(0xffcc00, 0.60);
  g.fillEllipse(0, 0, cfg.width * 0.4, hh * 0.6);

  // Sparks
  for (let i = 0; i < 5; i++) {
    const sx = Math.sin(frame * 0.2 + i * 1.3) * hw * 0.6;
    const sy = Math.cos(frame * 0.18 + i * 0.9) * hh * 0.7;
    g.fillStyle(0xffff00, 0.7);
    g.fillCircle(sx, sy, 2);
  }
}

/** Eyeball — creepy cave eye */
function drawEyeball(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const r = cfg.width / 2;

  gg.fillStyle(0xff0000, 0.10);
  gg.fillCircle(0, 0, r + 8);

  // Sclera
  g.fillStyle(0xfff8f0, 0.92);
  g.lineStyle(2, 0xffcccc, 0.7);
  g.fillCircle(0, 0, r);
  g.strokeCircle(0, 0, r);

  // Iris — slowly rotates
  const irisAngle = frame * 0.02;
  g.fillStyle(0xcc0000, 0.9);
  g.fillCircle(Math.cos(irisAngle) * r * 0.12, Math.sin(irisAngle) * r * 0.12, r * 0.58);

  // Pupil
  g.fillStyle(0x000000, 1);
  g.fillCircle(Math.cos(irisAngle) * r * 0.12, Math.sin(irisAngle) * r * 0.12, r * 0.28);

  // Highlight
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(Math.cos(irisAngle) * r * 0.12 - r * 0.12, Math.sin(irisAngle) * r * 0.12 - r * 0.18, r * 0.1);

  // Veins
  g.lineStyle(1, 0xff4444, 0.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.8;
    g.lineBetween(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
  }
}

/** Neon sign — glowing text box */
function drawNeonSign(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  const flicker = Math.sin(frame * 0.25) > -0.85;
  const baseAlpha = flicker ? 0.9 : 0.3;

  gg.fillStyle(cfg.color, flicker ? 0.16 : 0.04);
  gg.fillRoundedRect(-hw - 8, -hh - 8, cfg.width + 16, cfg.height + 16, 4);

  // Border tube
  g.lineStyle(3, cfg.color, baseAlpha);
  g.strokeRoundedRect(-hw, -hh, cfg.width, cfg.height, 4);
  g.lineStyle(1, cfg.accentColor, baseAlpha * 0.6);
  g.strokeRoundedRect(-hw + 3, -hh + 3, cfg.width - 6, cfg.height - 6, 2);

  // Inner scan line
  if (flicker) {
    g.lineStyle(2, cfg.accentColor, 0.3);
    g.lineBetween(-hw + 6, 0, hw - 6, 0);
  }
}

/** Laser grid — spanning horizontal line */
function drawLaserGrid(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  const pulse = 0.8 + Math.sin(frame * 0.12) * 0.2;

  gg.fillStyle(cfg.color, 0.10 * pulse);
  gg.fillRect(-hw - 4, -hh - 8, cfg.width + 8, cfg.height + 16);

  g.fillStyle(cfg.color, 0.85 * pulse);
  g.fillRect(-hw, -hh, cfg.width, hh * 0.6);
  g.fillRect(-hw, hh * 0.4, cfg.width, hh * 0.6);

  // Emitter nodes at ends
  g.fillStyle(cfg.accentColor, 0.9);
  g.fillCircle(-hw + 4, 0, 5);
  g.fillCircle(hw - 4, 0, 5);
  g.fillStyle(0xffffff, 0.6 * pulse);
  g.fillCircle(-hw + 4, 0, 2);
  g.fillCircle(hw - 4, 0, 2);
}

/** Glitch wall — broken digital block */
function drawGlitchWall(g: Phaser.GameObjects.Graphics, gg: Phaser.GameObjects.Graphics, cfg: ObstacleConfig, frame: number): void {
  g.clear(); gg.clear();
  const hw = cfg.width / 2;
  const hh = cfg.height / 2;

  gg.fillStyle(cfg.accentColor, 0.10);
  gg.fillRect(-hw - 4, -hh - 4, cfg.width + 8, cfg.height + 8);

  // Glitch segments — randomly displaced blocks
  const segs = 8;
  for (let i = 0; i < segs; i++) {
    const glitch = Math.sin(frame * 0.3 + i * 2.1) > 0.5;
    const sx = -hw + (i / segs) * cfg.width;
    const sw = cfg.width / segs;
    const offsetX = glitch ? Math.sin(frame * 0.5 + i) * 4 : 0;
    const col = i % 2 === 0 ? cfg.color : cfg.accentColor;
    g.fillStyle(col, 0.80);
    g.fillRect(sx + offsetX, -hh, sw - 1, cfg.height);
    if (glitch) {
      g.fillStyle(0xffffff, 0.25);
      g.fillRect(sx + offsetX, -hh, sw - 1, 3);
    }
  }
}

// ── Dispatch map ──────────────────────────────────────────────────────────────
const DRAW_MAP: Record<string, DrawFn> = {
  plane:       (g, gg, cfg, f) => drawPlane(g, gg, cfg, f),
  bird:        (g, gg, cfg, f) => drawBird(g, gg, cfg, f),
  balloon:     (g, gg, cfg)    => drawBalloon(g, gg, cfg),
  cloud_spike: (g, gg, cfg)    => drawCloudSpike(g, gg, cfg),
  jet:         (g, gg, cfg, f) => drawJet(g, gg, cfg, f),
  ufo:         (g, gg, cfg, f) => drawUFO(g, gg, cfg, f),
  drone:       (g, gg, cfg, f) => drawDrone(g, gg, cfg, f),
  firework:    (g, gg, cfg, f) => drawFireball(g, gg, cfg, f),
  fireball:    (g, gg, cfg, f) => drawFireball(g, gg, cfg, f),
  demon_wing:  (g, gg, cfg)    => drawDemonWing(g, gg, cfg),
  angel_wing:  (g, gg, cfg)    => drawAngelWing(g, gg, cfg),
  satellite:   (g, gg, cfg, f) => drawSatellite(g, gg, cfg, f),
  light_beam:  (g, gg, cfg, f) => drawLightBeam(g, gg, cfg, f),
  harp:        (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  cherub:      (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  stalactite:  (g, gg, cfg)    => drawStalactite(g, gg, cfg),
  rock:        (g, gg, cfg)    => drawRock(g, gg, cfg),
  bat:         (g, gg, cfg, f) => drawBat(g, gg, cfg, f),
  cave_spider: (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  crystal_shard:  (g, gg, cfg, f) => drawCrystalShard(g, gg, cfg, f),
  crystal_pillar: (g, gg, cfg, f) => drawCrystalPillar(g, gg, cfg, f),
  crystal_geyser: (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  spike:       (g, gg, cfg)    => drawSpike(g, gg, cfg),
  lava_jet:    (g, gg, cfg, f) => drawLavaJet(g, gg, cfg, f),
  saw_blade:   (g, gg, cfg, f) => drawSawBlade(g, gg, cfg, f),
  falling_rock:(g, gg, cfg)    => drawRock(g, gg, cfg),
  wall_hand:   (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  eyeball:     (g, gg, cfg, f) => drawEyeball(g, gg, cfg, f),
  skull_pile:  (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  laser_grid:  (g, gg, cfg, f) => drawLaserGrid(g, gg, cfg, f),
  neon_sign:   (g, gg, cfg, f) => drawNeonSign(g, gg, cfg, f),
  holo_drone:  (g, gg, cfg, f) => drawDrone(g, gg, cfg, f),
  glitch_wall: (g, gg, cfg, f) => drawGlitchWall(g, gg, cfg, f),
  chain:       (g, gg, cfg)    => drawGeneric(g, gg, cfg),
  lava_rock:   (g, gg, cfg)    => drawRock(g, gg, cfg),
};

// ── Obstacle class ────────────────────────────────────────────────────────────
export class Obstacle extends Phaser.GameObjects.Container {
  config!: ObstacleConfig;
  private gfx!:  Phaser.GameObjects.Graphics;
  private glowGfx!: Phaser.GameObjects.Graphics;
  private sineOffset   = 0;
  private sineSpeed    = 0;
  private horizontalDir = 1;
  private horizontalSpeed = 0;
  private diagonalAngle = 0;
  private animFrame = 0;
  private aimVelX = 0;
  private aimVelY = 0;
  private aimLocked = false;
  private playerRef?: { x: number; y: number };
  private needsRedraw = false;

  hitboxW = 0;
  hitboxH = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.glowGfx = scene.add.graphics();
    this.gfx     = scene.add.graphics();
    this.add([this.glowGfx, this.gfx]);
    scene.add.existing(this);
  }

  spawn(cfg: ObstacleConfig, x: number, spawnY: number, gameWidth: number, playerRef?: { x: number; y: number }): void {
    this.config = cfg;
    this.setPosition(x, spawnY);
    this.setActive(true).setVisible(true).setAlpha(1).setScale(1).setAngle(0);
    this.sineOffset    = Math.random() * Math.PI * 2;
    this.sineSpeed     = 1.5 + Math.random() * 1.5;
    this.horizontalDir = Math.random() < 0.5 ? 1 : -1;
    this.horizontalSpeed = cfg.speed;
    this.diagonalAngle = (30 + Math.random() * 60) * (Math.random() < 0.5 ? 1 : -1);
    this.animFrame     = 0;
    this.playerRef     = playerRef;
    this.aimLocked     = false;
    this.hitboxW       = cfg.width  * 0.68;
    this.hitboxH       = cfg.height * 0.68;

    if (cfg.moveType === 'aimed' && playerRef) {
      const dx  = playerRef.x - x;
      const dy  = playerRef.y - spawnY;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      this.aimVelX  = (dx / len) * cfg.speed;
      this.aimVelY  = -(Math.abs(dy / len) * cfg.speed);
      this.aimLocked = true;
    }

    drawObstacle(cfg.id, this.gfx, this.glowGfx, cfg, 0);
  }

  getDamage(maxHp: number): number {
    const pct = OBSTACLE_DAMAGE_TABLE[this.config.id] ?? 0.08;
    return Math.round(maxHp * pct);
  }

  update(delta: number, scrollDelta: number, gameWidth: number): void {
    if (!this.active) return;
    this.animFrame++;

    // World scrolls up (obstacle moves toward top)
    this.y -= scrollDelta;

    const dt = delta / 1000;
    switch (this.config.moveType) {
      case 'horizontal':
        this.x += this.horizontalDir * this.horizontalSpeed * dt;
        if (this.x < -this.config.width)           { this.x = -this.config.width; this.horizontalDir = 1; }
        if (this.x > gameWidth + this.config.width) { this.x = gameWidth + this.config.width; this.horizontalDir = -1; }
        break;
      case 'sine':
        this.sineOffset += dt * this.sineSpeed;
        this.x += Math.sin(this.sineOffset) * this.horizontalSpeed * dt;
        this.x = Phaser.Math.Clamp(this.x, 20, gameWidth - 20);
        break;
      case 'diagonal':
        this.x += Math.cos(Phaser.Math.DegToRad(this.diagonalAngle)) * this.horizontalSpeed * dt;
        break;
      case 'aimed':
        if (this.aimLocked) { this.x += this.aimVelX * dt; this.y += this.aimVelY * dt; }
        break;
    }

    // Redraw animated obstacles every 3 frames
    if (this.animFrame % 3 === 0) {
      const animated = ['bat', 'bird', 'plane', 'jet', 'ufo', 'drone', 'fireball', 'firework',
        'saw_blade', 'lava_jet', 'eyeball', 'crystal_shard', 'crystal_pillar',
        'neon_sign', 'laser_grid', 'glitch_wall', 'light_beam', 'satellite'];
      if (animated.includes(this.config.id)) {
        drawObstacle(this.config.id, this.gfx, this.glowGfx, this.config, this.animFrame);
      }
    }

    if (this.y < OBSTACLE_DESPAWN_Y) this.setActive(false).setVisible(false);
  }

  overlapsPlayer(px: number, py: number): boolean {
    const dx = Math.abs(this.x - px);
    const dy = Math.abs(this.y - py);
    return dx < this.hitboxW / 2 + 10 && dy < this.hitboxH / 2 + 10;
  }

  nearMissCheck(px: number, py: number, threshold: number): boolean {
    const dx  = Math.abs(this.x - px);
    const dy  = Math.abs(this.y - py);
    const hw  = this.hitboxW / 2;
    const hh  = this.hitboxH / 2;
    const closeX = dx < hw + threshold;
    const closeY = dy < hh + threshold;
    const notHit = dx >= hw - 4 || dy >= hh - 4;
    return closeX && closeY && notHit;
  }
}
