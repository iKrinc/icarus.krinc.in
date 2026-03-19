import Phaser from 'phaser';
import { soundSynth } from '../utils/SoundSynth';
import { SaveManager } from '../utils/SaveManager';
import { PlayerManager } from '../utils/PlayerManager';
import { Difficulty, COLORS } from '../constants';

// ── Menu biome cycle definitions ──────────────────────────────────────────────
const MENU_BIOMES = [
  {
    id: 'morning_sky',   musicKey: 'music_sky_morning',
    gradTop: 0x030d22,   gradMid: 0x0c2040,   gradBot: 0x2e1408,
    accent: 0xff8833,    label: 'MORNING SKY',  labelCol: '#ffaa55',
  },
  {
    id: 'evening_sky',   musicKey: 'music_sky_evening',
    gradTop: 0x120618,   gradMid: 0x3a1030,   gradBot: 0xc04010,
    accent: 0xff5533,    label: 'EVENING SKY',  labelCol: '#ff8855',
  },
  {
    id: 'night_sky',     musicKey: 'music_sky_night',
    gradTop: 0x01020a,   gradMid: 0x030610,   gradBot: 0x05081e,
    accent: 0x2244aa,    label: 'NIGHT SKY',    labelCol: '#6699ee',
  },
  {
    id: 'hell_sky',      musicKey: 'music_sky_hell',
    gradTop: 0x080000,   gradMid: 0x1c0200,   gradBot: 0x3e0600,
    accent: 0xff2200,    label: 'HELL SKY',     labelCol: '#ff5522',
  },
  {
    id: 'angel_sky',     musicKey: 'music_sky_angel',
    gradTop: 0x6080a8,   gradMid: 0xa0b8d0,   gradBot: 0xf4e8c0,
    accent: 0xffd700,    label: 'ANGEL SKY',    labelCol: '#ffee88',
  },
] as const;

// ── Inline pixel palette + frame for the menu hero character ─────────────────
const MPAL: Record<string, number | null> = {
  '.': null,
  'B': 0x334455, 'b': 0x223344,
  'V': 0x55BBFF, 'v': 0x2288CC,
  'S': 0xF5C878,
  'W': 0xEEEEEE, 'w': 0xBBBBBB,
  'G': 0xFFCC00, 'g': 0xCC9900,
  'O': 0xFF6A00, 'o': 0xCC4400,
  'K': 0x222222, 'k': 0x444444,
  'L': 0x3355AA, 'l': 0x224488,
  'C': 0xFF4400, 'c': 0xCC2200,
  'E': 0x111111,
};

// Glide pose — rows reversed so head is at the bottom (dive-first orientation)
const HERO_FRAME: string[] = [
  '..........EKKE.....',   // feet (top of inverted sprite)
  '.........EKKKE.....',
  '.........ELLLE.....',
  '........ELL.LLE....',
  '........ELLLLLE....',
  '.......ELL.LLE.....',
  '......ELL..LLE.....',
  '.....EELL..LLE.....',
  '....oELLLLLLLeo....',
  '..cOoEGGgGGGGeoOc..',
  '..cOoEWWWWWWWeoOc...',
  '..cOoEWGgggGWeoOc..',
  '..cOoEWGGgGGWeoOc...',
  '..cOoEWWWWWWWeoOc...',
  '.....EbSSSSSSbE.....',
  '....EBbBBBBBBbBE....',
  '....EBbBvvvvBbBE....',
  '....EBbBVVVVBbBE....',
  '.....EBbBBBBbBE.....',
  '......EBBBBBBE......',   // helmet dome (bottom = head)
];

const M_PS   = 4;    // pixel size on menu (4px per game-pixel = larger, clearer)
const M_COLS = 22;
const M_ROWS = 20;
const M_W    = M_COLS * M_PS;  // 88
const M_H    = M_ROWS * M_PS;  // 80

// ── Colour helpers ────────────────────────────────────────────────────────────
function lerpC(c1: number, c2: number, t: number): number {
  const r = Math.round(((c1 >> 16) & 0xff) + (((c2 >> 16) & 0xff) - ((c1 >> 16) & 0xff)) * t);
  const g = Math.round(((c1 >>  8) & 0xff) + (((c2 >>  8) & 0xff) - ((c1 >>  8) & 0xff)) * t);
  const b = Math.round(( c1        & 0xff) + (( c2        & 0xff) - ( c1        & 0xff)) * t);
  return (r << 16) | (g << 8) | b;
}

export class MenuScene extends Phaser.Scene {
  private selectedDifficulty: Difficulty = Difficulty.PILOT;
  private diffBtns: Phaser.GameObjects.Container[] = [];
  private forcedStartBiomeId = '';
  private biomePickerContainer: Phaser.GameObjects.Container | null = null;

  // Animated layers
  private bgGfx!:      Phaser.GameObjects.Graphics;  // depth 0 — sky bg
  private cloudGfx!:   Phaser.GameObjects.Graphics;  // depth 1 — moving clouds
  private logoGfx!:    Phaser.GameObjects.Graphics;  // depth 4 — sunburst behind title
  private charGfx!:    Phaser.GameObjects.Graphics;  // depth 5 — hero character
  private windGfx!:    Phaser.GameObjects.Graphics;  // depth 5 — wind streaks
  private charContainer!: Phaser.GameObjects.Container; // holds charGfx for rotation
  private biomeLabelText!: Phaser.GameObjects.Text;

  private frame     = 0;
  private cloudOff1 = 0;
  private cloudOff2 = 0;
  private windParts: { x: number; y: number; vy: number; a: number; len: number }[] = [];

  // Ambient biome particle system
  private ambientGfx!: Phaser.GameObjects.Graphics;
  private ambientParts: { x:number; y:number; vx:number; vy:number; life:number; maxLife:number; sz:number; col:number; pulse:number }[] = [];
  private lastBiomeIdx = -1;

  // Biome cycling
  private menuBiomeIdx   = 0;
  private menuBiomeTimer = 0;
  private readonly BIOME_DURATION = 190000; // ms per biome — ~3 min, very slow cinematic

  constructor() { super({ key: 'MenuScene' }); }

  create(data?: { forcedBiomeId?: string }): void {
    if (data?.forcedBiomeId !== undefined) {
      this.forcedStartBiomeId = data.forcedBiomeId;
    }
    soundSynth.init();
    const w = this.scale.width;
    const h = this.scale.height;
    this.selectedDifficulty = SaveManager.getDifficulty();

    // Particle texture
    if (!this.textures.exists('__WHITE')) {
      const g = this.make.graphics({ x: 0, y: 0 } as any);
      g.fillStyle(0xffffff);
      g.fillRect(0, 0, 4, 4);
      g.generateTexture('__WHITE', 4, 4);
      g.destroy();
    }

    // ── Animated background layers ────────────────────────────────────────────
    this.bgGfx    = this.add.graphics().setDepth(0);
    // Cloud layer alpha is controlled at the GameObject level so overlapping
    // solid-fill puffs blend as one cohesive cloud mass (no individual ellipse edges)
    this.cloudGfx   = this.add.graphics().setDepth(2).setAlpha(0.26);
    this.ambientGfx = this.add.graphics().setDepth(1);
    this.logoGfx  = this.add.graphics().setDepth(4);
    this.drawBG(0);
    this.drawClouds(0);

    // Apply persisted audio volumes immediately
    soundSynth.setSfxVol(SaveManager.getSfxVol());
    soundSynth.setMusicVol(SaveManager.getMusicVol());

    // Background ember particles
    this.add.particles(0, 0, '__WHITE', {
      x: { min: 0, max: w }, y: h + 10,
      speedY: { min: -60, max: -20 },
      speedX: { min: -8, max: 8 },
      scale: { start: 0.12, end: 0 },
      lifespan: { min: 3000, max: 5500 },
      quantity: 0.25, frequency: 90,
      tint: [0xff6a00, 0xffd700, 0xff9500, 0xff3300],
    }).setDepth(3);

    // ── Hero character container ──────────────────────────────────────────────
    const charY = Math.round(h * 0.38);
    this.charContainer = this.add.container(w / 2, charY).setDepth(6);
    this.charGfx  = this.add.graphics();
    this.windGfx  = this.add.graphics();
    this.charContainer.add([this.windGfx, this.charGfx]);

    // Seed wind particles
    for (let i = 0; i < 14; i++) {
      this.windParts.push({
        x: (Math.random() - 0.5) * M_W * 2.4,
        y: (Math.random() - 0.5) * M_H * 1.6,
        vy: -(1.2 + Math.random() * 2.0),
        a: 0.07 + Math.random() * 0.10,
        len: 8 + Math.random() * 18,
      });
    }

    // ── ICARUS Logo ───────────────────────────────────────────────────────────
    const titleY = Math.round(h * 0.16);

    const title = this.add.text(w / 2, titleY, 'ICARUS', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '34px',
      color: '#ff7700',
      stroke: '#1a0000',
      strokeThickness: 7,
      shadow: {
        offsetX: 0, offsetY: 0,
        color: '#ff4400', blur: 18, fill: true,
      },
    }).setOrigin(0.5, 0.5).setDepth(7).setAlpha(0);

    const tagline = this.add.text(w / 2, Math.round(h * 0.245), 'F A L L   F O R E V E R', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#664422',
    }).setOrigin(0.5, 0.5).setDepth(7).setAlpha(0);

    // Entry animations
    this.tweens.add({ targets: title,   alpha: 1, y: titleY - 4, duration: 700, ease: 'Back.easeOut', delay: 80 });
    this.tweens.add({ targets: tagline, alpha: 1, duration: 900, delay: 450 });
    // Breathing pulse on title
    this.tweens.add({ targets: title, scaleX: 1.035, scaleY: 1.035, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 900 });

    // ── Player / score info ───────────────────────────────────────────────────
    const infoY = Math.round(h * 0.515);
    const currentPlayer = PlayerManager.getCurrent();
    const best = currentPlayer ? currentPlayer.bestScore : SaveManager.getBestScore();

    if (currentPlayer) {
      this.add.text(w / 2, infoY, `PILOT: ${currentPlayer.name}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: '#557799',
      }).setOrigin(0.5, 0.5).setDepth(7);
    }
    if (best > 0) {
      this.add.text(w / 2, infoY + 28, `BEST: ${best.toLocaleString()}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px',
        color: '#cc8800',
      }).setOrigin(0.5, 0.5).setDepth(7);
    }

    // Divider
    const divY = infoY + 56;
    const divGfx = this.add.graphics().setDepth(7);
    divGfx.lineStyle(1, 0x332211, 0.55);
    divGfx.lineBetween(w * 0.15, divY, w * 0.85, divY);

    // ── Difficulty selector ───────────────────────────────────────────────────
    const diffLabelY = Math.round(h * 0.63);
    this.add.text(w / 2, diffLabelY, 'SELECT DIFFICULTY', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: '#554433',
    }).setOrigin(0.5, 0.5).setDepth(7);

    const diffLabels  = ['CASUAL', 'PILOT', 'ICARUS'];
    const diffColors  = [0x00aa44, 0xff9500, 0xe74c3c];
    const diffSpacing = 88;
    const diffStartX  = w / 2 - diffSpacing;
    const diffBtnY    = Math.round(h * 0.68);

    diffLabels.forEach((lbl, i) => {
      const x   = diffStartX + i * diffSpacing;
      const btn = this.createDiffBtn(x, diffBtnY, lbl, diffColors[i], i === this.selectedDifficulty);
      this.diffBtns.push(btn);
      btn.setInteractive(new Phaser.Geom.Rectangle(-42, -20, 84, 40), Phaser.Geom.Rectangle.Contains);
      btn.on('pointerdown', () => {
        this.selectedDifficulty = i as Difficulty;
        SaveManager.setDifficulty(this.selectedDifficulty);
        soundSynth.playMenuSelect();
        this.refreshDiffBtns(diffColors);
      });
    });

    // ── PLAY button ───────────────────────────────────────────────────────────
    this.createPlayButton(w / 2, Math.round(h * 0.78));

    // ── Biome picker ──────────────────────────────────────────────────────────
    this.createBiomePickerBtn(w / 2, Math.round(h * 0.845));

    // ── Settings ─────────────────────────────────────────────────────────────
    const settingsBtn = this.add.text(w / 2, Math.round(h * 0.875), '⚙  SETTINGS', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#444444',
    }).setOrigin(0.5, 0.5).setDepth(7).setInteractive();
    settingsBtn.on('pointerover', () => settingsBtn.setColor('#ff9900'));
    settingsBtn.on('pointerout',  () => settingsBtn.setColor('#444444'));
    settingsBtn.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      this.scene.launch('SettingsScene');
    });

    // ── Brand ─────────────────────────────────────────────────────────────────
    this.add.text(w / 2, h - 12, 'by KRINC', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '5px',
      color: '#222222',
    }).setOrigin(0.5, 0.5).setDepth(7);

    // Pick a random starting biome every visit so no two sessions feel the same
    this.menuBiomeIdx = Math.floor(Math.random() * MENU_BIOMES.length);

    // ── Biome indicator (bottom-left) ─────────────────────────────────────────
    this.biomeLabelText = this.add.text(12, h - 22, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: MENU_BIOMES[this.menuBiomeIdx].labelCol,
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0, 0.5).setDepth(8);
    this.showBiomeLabel();

    // Start ambient music for the chosen biome
    soundSynth.playMusic(MENU_BIOMES[this.menuBiomeIdx].musicKey);
  }

  // ── Animated background (biome-aware) ────────────────────────────────────────
  private drawBG(frame: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const g = this.bgGfx;
    g.clear();

    const bm = MENU_BIOMES[this.menuBiomeIdx];

    // ── Sky gradient (3-stop: top → mid → bottom) ─────────────────────────────
    const strips = 16;
    for (let i = 0; i < strips; i++) {
      const t   = i / (strips - 1);
      const col = t < 0.55
        ? lerpC(bm.gradTop, bm.gradMid, t / 0.55)
        : lerpC(bm.gradMid, bm.gradBot, (t - 0.55) / 0.45);
      g.fillStyle(col, 1);
      g.fillRect(0, (h / strips) * i, w, Math.ceil(h / strips) + 1);
    }

    // ── Biome-specific atmosphere ──────────────────────────────────────────────
    const id = bm.id;

    if (id === 'morning_sky') {
      // Rising sun at bottom-centre
      const sunY = h * 0.88;
      for (let r = 4; r >= 0; r--) {
        g.fillStyle(0xff6600, (0.18 - r * 0.032));
        g.fillEllipse(w / 2, sunY, 80 + r * 30, 28 + r * 18);
      }
      g.fillStyle(0xffcc44, 0.90);
      g.fillCircle(w / 2, sunY, 14);
      // Sun rays
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI + frame * 0.004;
        const len = 28 + Math.sin(frame * 0.035 + i) * 6;
        g.lineStyle(1, 0xffcc44, 0.12);
        g.lineBetween(w / 2, sunY, w / 2 + Math.cos(a) * len, sunY + Math.sin(a) * len);
      }
      // Warm horizon band
      g.fillStyle(0xff8833, 0.07);
      g.fillRect(0, h * 0.80, w, h * 0.20);
      // Stars (fading)
      for (let i = 0; i < 40; i++) {
        const sx = (i * 277) % w;
        const sy = (i * 151) % (h * 0.55);
        g.fillStyle(0xffffff, 0.14 + Math.sin(frame * 0.02 + i) * 0.06);
        g.fillRect(sx, sy, 1, 1);
      }
    }

    else if (id === 'evening_sky') {
      // Large sunset sun near horizon
      const sunY = h * 0.78;
      for (let r = 5; r >= 0; r--) {
        g.fillStyle(0xff4411, (0.14 - r * 0.022));
        g.fillEllipse(w * 0.72, sunY, 90 + r * 35, 40 + r * 20);
      }
      g.fillStyle(0xff8833, 0.95);
      g.fillCircle(w * 0.72, sunY, 18);
      // Horizontal colour bands
      for (let b = 0; b < 4; b++) {
        const by = h * 0.65 + b * h * 0.08;
        g.fillStyle(lerpC(0xff4411, 0x9b59b6, b / 3), 0.055 - b * 0.01);
        g.fillRect(0, by, w, h * 0.09);
      }
      // Bird silhouettes (M-shapes)
      g.lineStyle(1, 0x220018, 0.55);
      for (let i = 0; i < 5; i++) {
        const bx = ((i * 71 + frame * 0.18) % (w + 30)) - 15;
        const by = h * 0.35 + i * h * 0.055;
        const ws = 7 + i * 2;
        g.lineBetween(bx - ws, by, bx, by - 3);
        g.lineBetween(bx, by - 3, bx + ws, by);
      }
      // Stars (upper portion)
      for (let i = 0; i < 30; i++) {
        const sx = (i * 317) % w;
        const sy = (i * 173) % (h * 0.40);
        g.fillStyle(0xffffff, 0.18 + Math.sin(frame * 0.025 + i * 0.9) * 0.08);
        g.fillRect(sx, sy, 1, 1);
      }
    }

    else if (id === 'night_sky') {
      // Dense starfield
      for (let i = 0; i < 100; i++) {
        const sx = (i * 233) % w;
        const sy = (i * 137) % (h * 0.82);
        const blink = Math.sin(frame * 0.022 + i * 0.7) > 0.55;
        g.fillStyle(0xffffff, blink ? 0.72 : 0.24);
        g.fillRect(sx, sy, 1, 1);
      }
      // Larger cross-shaped stars
      for (let i = 0; i < 12; i++) {
        const sx = (i * 389 + 17) % w;
        const sy = (i * 211 + 31) % (h * 0.65);
        const br = 0.40 + Math.sin(frame * 0.04 + i * 1.3) * 0.25;
        g.fillStyle(0xffffff, br);
        g.fillRect(sx - 1, sy, 3, 1);
        g.fillRect(sx, sy - 1, 1, 3);
      }
      // Crescent moon (upper-right)
      const mx = w * 0.78, my = h * 0.12;
      g.fillStyle(0xfff4cc, 0.92); g.fillCircle(mx, my, 11);
      g.fillStyle(0x030610, 1);    g.fillCircle(mx + 7, my - 3, 9);
      // City silhouette at bottom
      g.fillStyle(0x060c18, 1);
      const buildW = [18, 26, 14, 32, 22, 12, 28, 16, 20, 24, 15];
      let bx2 = 0;
      for (const bwx of buildW) {
        const bHeight = 28 + ((bx2 * 17 + 7) % 44);
        g.fillRect(bx2, h - bHeight, bwx - 1, bHeight);
        // Window lights
        g.fillStyle(0xffee88, 0.30);
        for (let wr = 0; wr < 3; wr++) {
          for (let wc = 0; wc < 2; wc++) {
            if ((bx2 + wr + wc + frame / 120 | 0) % 3 !== 0) {
              g.fillRect(bx2 + 3 + wc * 6, h - bHeight + 6 + wr * 8, 3, 4);
            }
          }
        }
        g.fillStyle(0x060c18, 1);
        bx2 += bwx + 2;
        if (bx2 > w) break;
      }
    }

    else if (id === 'hell_sky') {
      // Lava/fire glow at bottom
      for (let r = 0; r < 5; r++) {
        g.fillStyle(0xff2200, (0.18 - r * 0.03));
        g.fillEllipse(w / 2, h * 0.95, w * (0.9 + r * 0.22), 50 + r * 30);
      }
      // Dark storm cloud mass
      g.fillStyle(0x110000, 0.60);
      for (let c = 0; c < 4; c++) {
        const cx = w * (0.15 + c * 0.25);
        g.fillEllipse(cx, h * 0.22, 110 + c * 20, 38 + c * 8);
      }
      // ── Volcano silhouettes ──────────────────────────────────────────────
      const vp1x = w * 0.28, vp1y = h * 0.55;   // volcano 1 peak
      const vp2x = w * 0.78, vp2y = h * 0.60;   // volcano 2 peak
      g.fillStyle(0x0f0000, 0.88);
      g.fillTriangle(0, h, vp1x, vp1y, w * 0.52, h);
      g.fillStyle(0x0f0000, 0.80);
      g.fillTriangle(w * 0.54, h, vp2x, vp2y, w, h);

      // ── Lava flows: drip DOWN the slopes, don't shoot up ─────────────────
      const lavaPulse = Math.sin(frame * 0.04) * 0.05;

      // Helper: draw a tapered lava stream from peak toward base along a slope
      const drawLavaFlow = (px: number, py: number, bx: number, by: number, frac: number, w1: number): void => {
        const ex = px + (bx - px) * frac, ey = py + (by - py) * frac;
        const dx = bx - px, dy = by - py;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = -dy / len, ny = dx / len;  // perpendicular
        // Outer glow (orange)
        g.fillStyle(0xff4400, 0.36 + lavaPulse);
        g.fillTriangle(px - nx * w1, py - ny * w1, px + nx * w1, py + ny * w1, ex, ey);
        // Bright core (yellow-orange)
        g.fillStyle(0xffaa00, 0.52 + lavaPulse);
        g.fillTriangle(px - nx * (w1 * 0.45), py - ny * (w1 * 0.45),
                       px + nx * (w1 * 0.45), py + ny * (w1 * 0.45), ex, ey);
        // Hot centre (yellow)
        g.fillStyle(0xffdd00, 0.38 + lavaPulse);
        g.fillTriangle(px - nx * (w1 * 0.18), py - ny * (w1 * 0.18),
                       px + nx * (w1 * 0.18), py + ny * (w1 * 0.18),
                       px + (ex - px) * 0.55, py + (ey - py) * 0.55);
        // Pooling glow where flow ends
        g.fillStyle(0xff6600, 0.28 + lavaPulse);
        g.fillEllipse(ex, ey, w1 * 2.4, w1 * 0.9);
      };

      // Volcano 1 — two flows (right slope + left slope)
      drawLavaFlow(vp1x, vp1y, w * 0.52, h, 0.62, 7);
      drawLavaFlow(vp1x, vp1y, 0,         h, 0.48, 5);
      // Secondary smaller flow on right slope of volcano 1
      drawLavaFlow(vp1x - 5, vp1y + 12, w * 0.52, h, 0.38, 3.5);

      // Volcano 2 — two flows
      drawLavaFlow(vp2x, vp2y, w,         h, 0.58, 7);
      drawLavaFlow(vp2x, vp2y, w * 0.54,  h, 0.44, 5);

      // Caldera glow at summit (now drawn ON TOP of flows, not instead of them)
      g.fillStyle(0xff2200, 0.30 + lavaPulse);
      g.fillEllipse(vp1x, vp1y - 2, 26, 10);
      g.fillStyle(0xffcc00, 0.25 + lavaPulse);
      g.fillEllipse(vp1x, vp1y - 3, 10, 5);
      g.fillStyle(0xff2200, 0.26 + lavaPulse);
      g.fillEllipse(vp2x, vp2y - 2, 22, 9);
      g.fillStyle(0xffcc00, 0.22 + lavaPulse);
      g.fillEllipse(vp2x, vp2y - 3, 9, 4);
      // Lightning — multi-bolt, randomised position, branching, rare flicker
      const ltPhase = frame % 220;
      if (ltPhase < 6) {
        // Randomise bolt origin using frame as seed so it differs each strike
        const seed  = Math.floor(frame / 220);
        const lx    = w * (0.20 + (seed * 137 % 100) / 160); // drifts across sky
        const branchX = lx + (seed % 2 === 0 ? -12 : 14);

        // Main bolt (jagged, 4 segments)
        g.lineStyle(2, 0xff9922, 0.92);
        const seg1y = h * 0.12, seg2y = h * 0.28, seg3y = h * 0.42, seg4y = h * 0.58;
        const jag1  = (seed * 7 % 20) - 10;
        const jag2  = (seed * 13 % 24) - 12;
        g.lineBetween(lx,          seg1y, lx + jag1,      seg2y);
        g.lineBetween(lx + jag1,   seg2y, lx + jag1 + jag2, seg3y);
        g.lineBetween(lx + jag1 + jag2, seg3y, lx + jag2,  seg4y);

        // Bright white core
        g.lineStyle(1, 0xffffff, 0.75);
        g.lineBetween(lx,          seg1y, lx + jag1,      seg2y);
        g.lineBetween(lx + jag1,   seg2y, lx + jag1 + jag2, seg3y);

        // Branch bolt (splits at seg2)
        g.lineStyle(1, 0xff9922, 0.55);
        g.lineBetween(lx + jag1, seg2y, branchX, h * 0.46);
        g.lineBetween(branchX,   h * 0.46, branchX + 8, h * 0.56);

        // Secondary thinner bolt elsewhere
        if (seed % 3 === 0) {
          const lx2 = w * (0.65 + (seed * 41 % 100) / 330);
          g.lineStyle(1, 0xffcc44, 0.50);
          g.lineBetween(lx2, h * 0.10, lx2 - 8, h * 0.30);
          g.lineBetween(lx2 - 8, h * 0.30, lx2 + 5, h * 0.44);
        }

        // Flash the whole sky (dims with distance from bolt)
        const flashA = ltPhase < 2 ? 0.18 : 0.07;
        g.fillStyle(0xff6600, flashA);
        g.fillRect(0, 0, w, h);
      }
    }

    else if (id === 'angel_sky') {
      // Divine light pillar (centre)
      for (let s = 0; s < 6; s++) {
        const wa = (0.22 - s * 0.032) * (0.8 + Math.sin(frame * 0.04) * 0.12);
        g.fillStyle(0xffffff, wa);
        g.fillRect(w / 2 - 14 - s * 10, 0, 28 + s * 20, h);
      }
      // Radiating beams
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + frame * 0.005;
        const beamLen = h * 0.65;
        g.fillStyle(0xffd700, 0.04 + Math.sin(frame * 0.04 + i) * 0.015);
        g.fillTriangle(
          w / 2, 0,
          w / 2 + Math.cos(a - 0.08) * beamLen, Math.sin(a - 0.08) * beamLen,
          w / 2 + Math.cos(a + 0.08) * beamLen, Math.sin(a + 0.08) * beamLen,
        );
      }
      // Fluffy white clouds (lower)
      g.fillStyle(0xffffff, 0.70);
      for (let c = 0; c < 3; c++) {
        const cx = w * (0.18 + c * 0.32);
        const cy = h * (0.72 + c * 0.05);
        g.fillEllipse(cx,       cy,       80, 22);
        g.fillEllipse(cx + 24,  cy - 8,   54, 18);
        g.fillEllipse(cx - 20,  cy - 6,   44, 16);
      }
      // Gold shimmer particles
      for (let p = 0; p < 18; p++) {
        const px = (p * 277 + frame * 0.5) % w;
        const py = (p * 131 + frame * 0.3) % (h * 0.75);
        g.fillStyle(0xffd700, 0.30 + Math.sin(frame * 0.06 + p) * 0.18);
        g.fillRect(px, py, 2, 2);
      }
    }
  }

  // ── Animated clouds ────────────────────────────────────────────────────────
  // NOTE: cloudGfx has setAlpha(0.26) so all fills use alpha=1.0 here.
  // Overlapping solid puffs within a cloud merge cleanly into one uniform mass —
  // no visible ellipse-edge artefacts.
  private drawClouds(_frame: number): void {
    const w  = this.scale.width;
    const h  = this.scale.height;
    const g  = this.cloudGfx;
    g.clear();

    const bm       = MENU_BIOMES[this.menuBiomeIdx];
    const isHell   = bm.id === 'hell_sky';
    const isAngel  = bm.id === 'angel_sky';
    const puffCol  = isHell ? 0x180000 : 0xffffff;
    const shadeCol = isHell ? 0x0a0000 : (isAngel ? 0xbecfdf : 0x9eb8cc);

    // ── Far cloud layer (slow drift) ─────────────────────────────────────────
    for (let c = 0; c < 5; c++) {
      const cx = ((c * 210 + this.cloudOff1) % (w + 260)) - 130;
      const cy = h * 0.20 + c * (h * 0.09);
      const cw = 175 + c * 38, ch = 24 + c * 5;
      // Dark underside (depth / shadow)
      g.fillStyle(shadeCol, 1);
      g.fillEllipse(cx, cy + ch * 0.28, cw * 0.85, ch * 0.55);
      // Main cloud puffs — solid; overlaps merge seamlessly
      g.fillStyle(puffCol, 1);
      g.fillEllipse(cx,        cy,        cw,        ch);
      g.fillEllipse(cx + 42,   cy - 9,    cw * 0.64, ch * 0.82);
      g.fillEllipse(cx - 32,   cy - 7,    cw * 0.50, ch * 0.78);
      g.fillEllipse(cx + 14,   cy - 13,   cw * 0.42, ch * 0.72);
    }

    // ── Near cloud layer (faster drift) ──────────────────────────────────────
    for (let c = 0; c < 5; c++) {
      const cx = ((c * 155 + this.cloudOff2) % (w + 200)) - 100;
      const cy = h * 0.31 + c * (h * 0.08);
      const cw = 125 + c * 28, ch = 20 + c * 4;
      g.fillStyle(shadeCol, 1);
      g.fillEllipse(cx, cy + ch * 0.28, cw * 0.82, ch * 0.50);
      g.fillStyle(puffCol, 1);
      g.fillEllipse(cx,        cy,        cw,        ch);
      g.fillEllipse(cx + 28,   cy - 7,    cw * 0.62, ch * 0.80);
      g.fillEllipse(cx - 22,   cy - 5,    cw * 0.50, ch * 0.75);
    }
  }

  // ── Logo sunburst ─────────────────────────────────────────────────────────
  private drawLogoGlow(frame: number): void {
    const w   = this.scale.width;
    const h   = this.scale.height;
    const g   = this.logoGfx;
    const cx  = w / 2;
    const cy  = Math.round(h * 0.16);
    g.clear();

    // Rotating sunburst rays
    const numRays = 10;
    for (let i = 0; i < numRays; i++) {
      const angle  = (i / numRays) * Math.PI * 2 + frame * 0.008;
      const innerR = 28;
      const outerR = 55 + Math.sin(frame * 0.04 + i) * 8;
      const halfW  = 0.12; // half-angle of each ray in radians
      const x1 = cx + Math.cos(angle - halfW) * innerR;
      const y1 = cy + Math.sin(angle - halfW) * innerR;
      const x2 = cx + Math.cos(angle + halfW) * innerR;
      const y2 = cy + Math.sin(angle + halfW) * innerR;
      const tx  = cx + Math.cos(angle) * outerR;
      const ty  = cy + Math.sin(angle) * outerR;
      g.fillStyle(0xff6a00, 0.07 + Math.sin(frame * 0.05 + i * 0.6) * 0.03);
      g.fillTriangle(x1, y1, x2, y2, tx, ty);
    }

    // Glow rings around logo origin
    const pulse = 0.7 + Math.sin(frame * 0.05) * 0.15;
    for (let r = 0; r < 4; r++) {
      g.fillStyle(0xff5500, (0.10 - r * 0.022) * pulse);
      g.fillCircle(cx, cy, 22 + r * 14);
    }
  }

  // ── Hero character draw ───────────────────────────────────────────────────
  private drawHeroChar(frame: number): void {
    const g   = this.charGfx;
    const wg  = this.windGfx;
    const ox  = -M_W / 2;
    const oy  = -M_H / 2;

    g.clear();
    wg.clear();

    // Orange body glow (drawn behind pixels)
    g.fillStyle(0xff6a00, 0.12);
    g.fillEllipse(0, 0, M_W * 1.3, M_H * 0.9);

    // Character pixels
    for (let ry = 0; ry < HERO_FRAME.length; ry++) {
      const row = HERO_FRAME[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch  = row[rx];
        if (ch === '.' || ch === ' ') continue;
        const col = MPAL[ch];
        if (col == null) continue;
        g.fillStyle(col, 1);
        g.fillRect(ox + rx * M_PS, oy + ry * M_PS, M_PS, M_PS);
      }
    }

    // Wind streaks rushing upward past the diver
    for (const wp of this.windParts) {
      wp.y += wp.vy;
      if (wp.y < -M_H) {
        wp.y   = M_H * 0.55 + Math.random() * 10;
        wp.x   = (Math.random() - 0.5) * M_W * 2.5;
        wp.len = 8 + Math.random() * 18;
        wp.a   = 0.06 + Math.random() * 0.09;
      }
      wg.lineStyle(1, 0xccddff, wp.a);
      wg.lineBetween(wp.x, wp.y, wp.x + 1, wp.y - wp.len);
    }

    // Small shadow/trail beneath head (inverted → head at bottom)
    const headY = M_H * 0.38;
    for (let t = 0; t < 6; t++) {
      const a = (1 - t / 6) * 0.22;
      g.fillStyle(0xff5500, a);
      g.fillCircle(0, headY + t * 4, 5 - t * 0.5);
    }
  }

  // ── Biome cycle helper ────────────────────────────────────────────────────
  private showBiomeLabel(): void {
    const bm = MENU_BIOMES[this.menuBiomeIdx];
    // Always visible — just update text + colour, brief scale pop for feedback
    this.biomeLabelText.setText(bm.label).setColor(bm.labelCol).setAlpha(1);
    this.tweens.killTweensOf(this.biomeLabelText);
    this.tweens.add({ targets: this.biomeLabelText, scaleX: 1.2, scaleY: 1.2, duration: 180, yoyo: true, ease: 'Back.Out' });
  }

  // ── Diff button ───────────────────────────────────────────────────────────
  private createDiffBtn(x: number, y: number, label: string, color: number, selected: boolean): Phaser.GameObjects.Container {
    const c = this.add.container(x, y).setDepth(7);
    const g = this.add.graphics();
    g.fillStyle(selected ? color : 0x0d0d0d, 1);
    g.lineStyle(2, color, selected ? 1 : 0.28);
    g.fillRoundedRect(-42, -20, 84, 40, 6);
    g.strokeRoundedRect(-42, -20, 84, 40, 6);
    if (selected) {
      g.lineStyle(1, 0xffffff, 0.22);
      g.strokeRoundedRect(-40, -18, 80, 36, 5);
    }
    const t = this.add.text(0, 0, label, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: selected ? '#000000' : `#${color.toString(16).padStart(6, '0')}`,
    }).setOrigin(0.5, 0.5);
    c.add([g, t]);
    return c;
  }

  private refreshDiffBtns(colors: number[]): void {
    this.diffBtns.forEach(b => b.destroy());
    this.diffBtns = [];
    const diffLabels  = ['CASUAL', 'PILOT', 'ICARUS'];
    const w           = this.scale.width;
    const h           = this.scale.height;
    const diffSpacing = 88;
    const diffStartX  = w / 2 - diffSpacing;
    const diffBtnY    = Math.round(h * 0.68);
    diffLabels.forEach((lbl, i) => {
      const x   = diffStartX + i * diffSpacing;
      const btn = this.createDiffBtn(x, diffBtnY, lbl, colors[i], i === this.selectedDifficulty);
      this.diffBtns.push(btn);
      btn.setInteractive(new Phaser.Geom.Rectangle(-42, -20, 84, 40), Phaser.Geom.Rectangle.Contains);
      btn.on('pointerdown', () => {
        this.selectedDifficulty = i as Difficulty;
        SaveManager.setDifficulty(this.selectedDifficulty);
        soundSynth.playMenuSelect();
        this.refreshDiffBtns(colors);
      });
    });
  }

  // ── PLAY button ───────────────────────────────────────────────────────────
  private createPlayButton(x: number, y: number): Phaser.GameObjects.Container {
    const c   = this.add.container(x, y).setDepth(7);
    const bw  = 174;
    const bh  = 50;
    const g   = this.add.graphics();

    // Outer glow
    g.fillStyle(0xff6a00, 0.12);
    g.fillRoundedRect(-bw / 2 - 6, -bh / 2 - 6, bw + 12, bh + 12, 10);

    // Button body
    g.fillStyle(0xff6a00, 1);
    g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);
    // Highlight strip
    g.fillStyle(0xffffff, 0.14);
    g.fillRoundedRect(-bw / 2 + 3, -bh / 2 + 3, bw - 6, bh / 3, 4);
    // Border
    g.lineStyle(2, 0xffffff, 0.30);
    g.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 7);

    const label = this.add.text(0, 0, '▶  PLAY', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '16px',
      color: '#0a0000',
    }).setOrigin(0.5, 0.5);

    c.add([g, label]);
    c.setInteractive(new Phaser.Geom.Rectangle(-bw / 2, -bh / 2, bw, bh), Phaser.Geom.Rectangle.Contains);

    c.on('pointerover', () => {
      this.tweens.add({ targets: c, scaleX: 1.06, scaleY: 1.06, duration: 100 });
      label.setColor('#330000');
    });
    c.on('pointerout', () => {
      this.tweens.add({ targets: c, scaleX: 1, scaleY: 1, duration: 100 });
      label.setColor('#0a0000');
    });
    c.on('pointerdown', () => {
      soundSynth.resume();
      soundSynth.playMenuSelect();
      this.cameras.main.flash(240, 255, 120, 0, false);
      const diff         = this.selectedDifficulty;
      const startBiomeId = this.forcedStartBiomeId || MENU_BIOMES[this.menuBiomeIdx].id;
      this.time.delayedCall(180, () => {
        soundSynth.stopMusic();
        const hasPlayers = PlayerManager.getAll().length > 0;
        this.scene.launch('PlayerSelectScene', {
          mode: hasPlayers ? 'select' : 'create',
          onDone: () => { this.scene.start('GameScene', { difficulty: diff, startBiomeId }); },
        });
      });
    });

    // Breathing pulse
    this.tweens.add({ targets: c, scaleX: 1.03, scaleY: 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return c;
  }

  // ── Biome picker button ───────────────────────────────────────────────────
  private createBiomePickerBtn(x: number, y: number): void {
    const label = this.forcedStartBiomeId
      ? MENU_BIOMES.find(b => b.id === this.forcedStartBiomeId)?.label ?? 'RANDOM'
      : 'RANDOM';

    const btn = this.add.text(x, y, `\u2295  START BIOME: ${label}`, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: '#555555',
    }).setOrigin(0.5, 0.5).setDepth(7).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor('#ff9900'));
    btn.on('pointerout',  () => btn.setColor('#444444'));
    btn.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      this.openBiomePicker();
    });
  }

  private openBiomePicker(): void {
    if (this.biomePickerContainer) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const c = this.add.container(0, 0).setDepth(20);
    this.biomePickerContainer = c;

    // Dim overlay (blocks clicks on bg)
    const dimRect = this.add.rectangle(0, 0, w, h, 0x000000, 0.70).setOrigin(0, 0).setInteractive();
    dimRect.on('pointerdown', () => this.closeBiomePicker());

    // Panel dimensions
    const pw = Math.min(w - 24, 280);
    const rowH = 34;
    const rows = 6; // RANDOM + 5 biomes
    const ph = rows * rowH + 56;
    const px = w / 2;
    const py = h / 2;

    const panel = this.add.graphics();
    panel.fillStyle(0x0a0a0a, 0.97);
    panel.lineStyle(2, 0xff6a00, 1);
    panel.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 8);
    panel.strokeRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 8);

    const title = this.add.text(px, py - ph / 2 + 18, 'START BIOME', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px',
      color: '#ff6a00',
    }).setOrigin(0.5, 0.5);

    // Divider
    const dg = this.add.graphics();
    dg.lineStyle(1, 0xff6a00, 0.3);
    dg.lineBetween(px - pw / 2 + 12, py - ph / 2 + 32, px + pw / 2 - 12, py - ph / 2 + 32);

    c.add([dimRect, panel, dg, title]);

    // Options: RANDOM first, then each biome
    const options: Array<{ id: string; label: string; col: number }> = [
      { id: '', label: 'RANDOM', col: 0x888888 },
      ...MENU_BIOMES.map(b => ({ id: b.id, label: b.label, col: b.accent })),
    ];

    options.forEach((opt, i) => {
      const rowY = py - ph / 2 + 40 + i * rowH + rowH / 2;
      const selected = opt.id === this.forcedStartBiomeId;

      // Row bg highlight
      const rowBg = this.add.graphics();
      if (selected) {
        rowBg.lineStyle(1, 0xff6a00, 0.55);
        rowBg.strokeRoundedRect(px - pw / 2 + 8, rowY - rowH / 2 + 2, pw - 16, rowH - 4, 4);
      }

      // Colour dot
      const dot = this.add.graphics();
      dot.fillStyle(opt.col, 1);
      dot.fillCircle(px - pw / 2 + 24, rowY, 4);

      // Label
      const lbl = this.add.text(px - pw / 2 + 36, rowY, opt.label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: selected ? '#ff6a00' : '#666666',
      }).setOrigin(0, 0.5);

      // Checkmark if selected
      if (selected) {
        this.add.text(px + pw / 2 - 20, rowY, '\u2713', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '7px',
          color: '#ff6a00',
        }).setOrigin(0.5, 0.5);
      }

      // Hit area
      const hit = this.add.rectangle(px, rowY, pw - 16, rowH - 4, 0xffffff, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => lbl.setColor('#ffffff'));
      hit.on('pointerout',  () => lbl.setColor(selected ? '#ff6a00' : '#666666'));
      hit.on('pointerdown', () => {
        soundSynth.playMenuSelect();
        this.forcedStartBiomeId = opt.id;
        this.closeBiomePicker();
        // Restart the scene, passing the chosen biome through so it survives
        this.scene.restart({ forcedBiomeId: this.forcedStartBiomeId });
      });

      c.add([rowBg, dot, lbl, hit]);
    });

    // Close X button
    const closeX = this.add.text(px + pw / 2 - 8, py - ph / 2 + 18, '\u00d7', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#555555',
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    closeX.on('pointerover', () => closeX.setColor('#ffffff'));
    closeX.on('pointerout',  () => closeX.setColor('#555555'));
    closeX.on('pointerdown', () => this.closeBiomePicker());
    c.add(closeX);
  }

  private closeBiomePicker(): void {
    this.biomePickerContainer?.destroy();
    this.biomePickerContainer = null;
  }

  // ── Update loop ───────────────────────────────────────────────────────────
  update(_time: number, delta: number): void {
    this.frame++;

    // ── Biome cycle ────────────────────────────────────────────────────────
    this.menuBiomeTimer += delta;
    if (this.menuBiomeTimer >= this.BIOME_DURATION) {
      this.menuBiomeTimer = 0;
      // Pick any biome except the one currently showing
      let next = this.menuBiomeIdx;
      while (next === this.menuBiomeIdx) {
        next = Math.floor(Math.random() * MENU_BIOMES.length);
      }
      this.menuBiomeIdx = next;
      this.ambientParts = [];   // flush particles — new biome spawns its own
      // Subtle camera flash on biome switch (no music change — menu keeps one track)
      const bm = MENU_BIOMES[this.menuBiomeIdx];
      const ac = bm.accent;
      this.cameras.main.flash(380,
        (ac >> 16) & 0xff, (ac >> 8) & 0xff, ac & 0xff, false);
      // Update biome name label (always visible)
      this.showBiomeLabel();
    }

    // Scroll clouds
    this.cloudOff1 += 0.22;
    this.cloudOff2 += 0.45;

    // Redraw animated layers every 2 frames
    if (this.frame % 2 === 0) {
      this.drawBG(this.frame);
      this.drawClouds(this.frame);
      this.drawLogoGlow(this.frame);
    }

    // Bob + lean the character container
    const bob  = Math.sin(this.frame * 0.028) * 5;
    const lean = Math.sin(this.frame * 0.022) * 4;
    this.charContainer.y = this.scale.height * 0.38 + bob;
    this.charContainer.setAngle(lean);

    // Always redraw character (wind particles move every frame)
    this.drawHeroChar(this.frame);

    // Biome-specific ambient particles (every frame for smooth motion)
    this.updateAmbientParticles(delta);
  }

  // ── Biome ambient particles ───────────────────────────────────────────────
  private updateAmbientParticles(delta: number): void {
    const bidx = this.menuBiomeIdx;
    const bm   = MENU_BIOMES[bidx];
    const w    = this.scale.width;
    const h    = this.scale.height;

    // Reset on biome change
    if (bidx !== this.lastBiomeIdx) {
      this.ambientParts = [];
      this.lastBiomeIdx = bidx;
    }

    // Spawn — small count, slow rate → subtle ambient feel
    const maxCount    = 22;
    const spawnChance = bm.id === 'night_sky' ? 0.10 : 0.16;
    if (this.ambientParts.length < maxCount && Math.random() < spawnChance) {
      const p = this.spawnAmbientPart(bm.id, w, h);
      if (p) this.ambientParts.push(p);
    }

    // Update + draw
    const ag = this.ambientGfx;
    ag.clear();

    this.ambientParts = this.ambientParts.filter(p => {
      p.x  += p.vx;
      p.y  += p.vy;
      p.life -= delta;
      if (p.life <= 0) return false;

      const frac = p.life / p.maxLife;
      const a    = Math.sin(frac * Math.PI) * 0.55; // gentle fade-in and fade-out

      if (bm.id === 'night_sky') {
        // Fireflies: tiny pulsing dots, barely visible
        p.pulse += delta * 0.003;
        const pulse = 0.3 + Math.sin(p.pulse) * 0.7;
        ag.fillStyle(p.col, a * pulse);
        ag.fillCircle(p.x, p.y, p.sz);
        // Very faint halo
        ag.fillStyle(p.col, a * pulse * 0.07);
        ag.fillCircle(p.x, p.y, p.sz * 2.5);

      } else if (bm.id === 'hell_sky') {
        // Embers/ash: 1-2px specks drifting up
        ag.fillStyle(p.col, a * 0.75);
        ag.fillRect(p.x - p.sz * 0.5, p.y - p.sz * 0.5, p.sz, p.sz);
        ag.fillStyle(p.col, a * 0.09);
        ag.fillCircle(p.x, p.y, p.sz * 2);

      } else if (bm.id === 'angel_sky') {
        // Tiny gold/white motes drifting down
        p.pulse += delta * 0.0022;
        const shimmer = 0.5 + Math.sin(p.pulse) * 0.5;
        ag.fillStyle(p.col, a * shimmer * 0.55);
        ag.fillCircle(p.x, p.y, p.sz);

      } else {
        // morning / evening: faint dust specks
        p.pulse += delta * 0.0018;
        ag.fillStyle(p.col, a * 0.45);
        ag.fillCircle(p.x, p.y, p.sz);
      }
      return true;
    });
  }

  private spawnAmbientPart(biomeId: string, w: number, h: number):
      { x:number; y:number; vx:number; vy:number; life:number; maxLife:number; sz:number; col:number; pulse:number } | null {
    const r = Math.random;

    if (biomeId === 'hell_sky') {
      // Tiny ash + ember specks rising from volcano areas
      const srcX = r() < 0.5
        ? w * 0.28 + (r() - 0.5) * 120
        : w * 0.72 + (r() - 0.5) * 100;
      const isEmber = r() < 0.55;
      const ml = 2200 + r() * 3800;
      return { x: srcX,  y: h * 0.60 + r() * h * 0.35,
        vx: (r() - 0.5) * 0.4,  vy: -(0.2 + r() * 0.8),
        life: ml, maxLife: ml,
        sz:  isEmber ? 0.8 + r() * 0.8 : 0.5 + r() * 0.5,
        col: isEmber ? (r() < 0.55 ? 0xff5500 : 0xff9900) : 0x886655,
        pulse: r() * Math.PI * 2 };
    }

    if (biomeId === 'morning_sky') {
      const ml = 4000 + r() * 5000;
      return { x: r() * w, y: h * 0.35 + r() * h * 0.55,
        vx: (r() - 0.5) * 0.3, vy: -(0.10 + r() * 0.25),
        life: ml, maxLife: ml,
        sz:  0.5 + r() * 0.9,
        col: r() < 0.65 ? 0xffcc55 : 0xff9933,
        pulse: r() * Math.PI * 2 };
    }

    if (biomeId === 'evening_sky') {
      const ml = 2800 + r() * 3500;
      return { x: r() * w, y: h * 0.45 + r() * h * 0.45,
        vx: (r() - 0.5) * 0.45, vy: -(0.15 + r() * 0.45),
        life: ml, maxLife: ml,
        sz:  0.5 + r() * 1,
        col: r() < 0.5 ? 0xff5533 : 0xff8844,
        pulse: r() * Math.PI * 2 };
    }

    if (biomeId === 'night_sky') {
      const ml = 5000 + r() * 8000;
      return { x: r() * w, y: h * 0.22 + r() * h * 0.62,
        vx: (r() - 0.5) * 0.18, vy: (r() - 0.5) * 0.14,
        life: ml, maxLife: ml,
        sz:  0.8 + r() * 1.0,
        col: r() < 0.55 ? 0x88ff55 : 0xffee88,
        pulse: r() * Math.PI * 2 };
    }

    if (biomeId === 'angel_sky') {
      const ml = 6000 + r() * 7000;
      return { x: r() * w, y: -6,
        vx: (r() - 0.5) * 0.28, vy: 0.15 + r() * 0.35,
        life: ml, maxLife: ml,
        sz:  0.5 + r() * 1.2,
        col: r() < 0.55 ? 0xffffff : 0xffd700,
        pulse: r() * Math.PI * 2 };
    }

    return null;
  }
}
