import Phaser from 'phaser';
import { PLAYER_LERP_SPEED, INVINCIBILITY_DURATION, DIFFICULTY_HP, Difficulty } from '../constants';

export type PlayerState = 'falling' | 'gliding' | 'hit' | 'dead';

// ── Colour palette ────────────────────────────────────────────────────────────
const PAL: Record<string, number | null> = {
  '.': null,
  'H': 0xFF7A20, 'h': 0xCC5500,
  'B': 0x334455, 'b': 0x223344,
  'V': 0x55BBFF, 'v': 0x2288CC,
  'S': 0xF5C878, 's': 0xD4A050,
  'W': 0xEEEEEE, 'w': 0xBBBBBB,
  'G': 0xFFCC00, 'g': 0xCC9900,
  'O': 0xFF6A00, 'o': 0xCC4400,
  'K': 0x222222, 'k': 0x444444,
  'L': 0x3355AA, 'l': 0x224488,
  'C': 0xFF4400, 'c': 0xCC2200,
  'E': 0x111111,
  'M': 0xFFFFFF, 'm': 0xDDDDDD,
};

// 22 cols × 20 rows
// Frames are defined HEAD-UP; FRAMES_INV reverses rows so head points DOWN (dive-first)
const FRAMES: Record<string, string[]> = {
  // ── standard fall frame A ─────────────────────────────────────────────
  fall_1: [
    '......EBBBBBBE......',   // helmet dome top
    '.....EBbBBBBbBE.....',   // helmet inner
    '....EBbBVVVVBbBE....',   // full visor
    '....EBbBvvvvBbBE....',   // visor tint
    '....EBbBBBBBBbBE....',   // chin plate
    '.....EbSSSSSSbE.....',   // neck / collar
    '..OOoEWWWWWWWeoOO...',   // arms out + white suit top — directly adj to suit
    '..OooEWGGgGGWeooO...',   // arm mid + gold chest
    '...OoEWGgggGWeoO....',   // arm taper + chest detail
    '...OoEWWWWWWWeoO....',   // arm lower + suit
    '....oEGGgGGGGeo.....',   // hip area (1px wrist, adj to suit)
    '....oELLLLLLLeo....',   // leg root
    '.....ELL...LLE.....',    // legs split
    '....ELL.....LLE....',    // legs
    '...ELL.......LLE...',    // legs spread
    '..ELL.........LLE..',    // legs wide
    '...ElL.......LlE...',    // boots
    '....ElL.....LlE....',    // boots
    '.....EKK...KKE.....',    // boot tips
    '......EKKKKKE......',    // feet
  ],
  // ── standard fall frame B — arms shifted ──────────────────────────────
  fall_2: [
    '......EBBBBBBE......',
    '.....EBbBBBBbBE.....',
    '....EBbBVVVVBbBE....',
    '....EBbBvvvvBbBE....',
    '....EBbBBBBBBbBE....',
    '.....EbSSSSSSbE.....',
    '...OoEWWWWWWWeoO....',
    '...OoEWGGgGGWeoO....',
    '....oEWGgggGWeo.....',
    '....oEWWWWWWWeo.....',
    '....oEGGgGGGGeo.....',
    '....oELLLLLLLeo....',
    '.....ELL...LLE.....',
    '....ELL.....LLE....',
    '...ELL.......LLE...',
    '..ELL.........LLE..',
    '...ElL.......LlE...',
    '....ElL.....LlE....',
    '.....EKK...KKE.....',
    '......EKKKKKE......',
  ],
  // ── glide / wingsuit — arms fully extended ────────────────────────────
  glide: [
    '......EBBBBBBE......',
    '.....EBbBBBBbBE.....',
    '....EBbBVVVVBbBE....',
    '....EBbBvvvvBbBE....',
    '....EBbBBBBBBbBE....',
    '.....EbSSSSSSbE.....',
    '..cOoEWWWWWWWeoOc...',
    '..cOoEWGGgGGWeoOc...',
    '..cOoEWGgggGWeoOc..',
    '..cOoEWWWWWWWeoOc...',
    '..cOoEGGgGGGGeoOc..',
    '....oELLLLLLLeo....',
    '.....EELL..LLE.....',
    '......ELL..LLE.....',
    '.......ELL.LLE.....',
    '........ELLLLLE....',
    '........ELL.LLE....',
    '.........ELLLE.....',
    '.........EKKKE.....',
    '..........EKKE.....',
  ],
  // ── hit — asymmetric tumble ────────────────────────────────────────────
  hit: [
    '......EBBBBBBE......',
    '.....EBbBBBBbBE.....',
    '....EBbBVVVVBbBE....',
    '....EBbBvvvvBbBE....',
    '....EBbBBBBBBbBE....',
    '.....EbSSSSSSbE.....',
    '...OOoEWWWWWWeOOO...',
    '..OOooEWGGgGGWeOOoo.',
    '..OoooEWGgggGWeoooO.',
    '..OOooEWWWWWWWeOOoo.',
    '...OOoEGGgGGGGEOOO.',
    '.....ELLLLLLLe.....',
    '....ELL.....LLE....',
    '...ELl.......LlE...',
    '..ELL.........LE...',
    '.ELl...........lE..',
    '..ELL.........LLE..',
    '...ElL.......LlE...',
    '....EKK.....KKE....',
    '.....EKKKKKE.......',
  ],
  // ── dead — limp, splayed ──────────────────────────────────────────────
  dead: [
    '..EBBBBBBE..........',
    '.EBbBBBBbBE.........',
    'EBbBVVVVBbBE........',
    'EBbBvvvvBbBE........',
    'EBbBBBBBBbBE........',
    '.EbSSSSSSbE.........',
    '..EWWWWWWWe.........',
    '..EWGGgGGWe.........',
    '..EWGgggGWe.........',
    '..EWWWWWWWe.........',
    '..EGGgGGGGe.........',
    '...ELLLLLLe.........',
    '...ELL..LLE.........',
    '....ELLE............',
    '.....ELE............',
    'OOOooO.EL...........',
    'Oooooo.EL...........',
    'Ooooo.ELE...........',
    '.OoooELLE...........',
    '.....EKE............',
    '......EE............',
  ],
};

// Inverted frames — rows reversed so the head is at the BOTTOM of the sprite.
// This gives a head-first diving silhouette as the player plunges downward.
const FRAMES_INV: Record<string, string[]> = {};
for (const key in FRAMES) {
  FRAMES_INV[key] = [...FRAMES[key]].reverse();
}

// ── Pixel renderer ─────────────────────────────────────────────────────────────
const PIXEL_SIZE = 3;
const CHAR_COLS   = 22;
const CHAR_ROWS   = 20;
const CHAR_W      = CHAR_COLS * PIXEL_SIZE; // 66 px
const CHAR_H      = CHAR_ROWS * PIXEL_SIZE; // 60 px

function renderFrame(g: Phaser.GameObjects.Graphics, frame: string[], ox: number, oy: number): void {
  g.clear();
  for (let ry = 0; ry < frame.length; ry++) {
    const row = frame[ry];
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === '.' || ch === ' ') continue;
      const col = PAL[ch];
      if (col == null) continue;
      g.fillStyle(col, 1);
      g.fillRect(ox + rx * PIXEL_SIZE, oy + ry * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
    }
  }
}

export class Player extends Phaser.GameObjects.Container {
  private charGfx!:    Phaser.GameObjects.Graphics;
  private trailGfx!:   Phaser.GameObjects.Graphics;
  private powerGfx!:   Phaser.GameObjects.Graphics; // behind character: wings, frost, sparks
  private shieldRing!: Phaser.GameObjects.Graphics; // in front: shield ring + parachute canopy
  private windGfx!:    Phaser.GameObjects.Graphics;

  private trailPoints: { x: number; y: number; a: number; col: number }[] = [];
  private windParts:   { x: number; y: number; vy: number; alpha: number; len: number }[] = [];

  private hp = 200;
  private maxHp = 200;
  private playerState: PlayerState = 'falling';
  private invincible = false;
  private invincibleTimer = 0;
  private flashTimer = 0;
  private flashVisible = true;

  // Power-up states
  private gliderActive      = false;
  private shieldActive      = false;
  private ghostActive       = false;
  private parachuteActive   = false;
  private wingsActive       = false;
  private slowTimeActive    = false;
  private doubleScoreActive = false;

  private leanAngle  = 0;
  private targetLean = 0;
  private animFrame  = 0;
  private sparkAngle = 0; // orbiting gold spark angle
  private frostPhase = 0; // ice crystal animation phase

  onDeath?: () => void;
  onHit?:   (hp: number, maxHp: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, difficulty: Difficulty) {
    super(scene, x, y);
    this.maxHp = DIFFICULTY_HP[difficulty];
    this.hp    = this.maxHp;

    // Layer order: trail → wind → powerGfx (behind char) → charGfx → shieldRing (front)
    this.trailGfx  = scene.add.graphics();
    this.windGfx   = scene.add.graphics();
    this.powerGfx  = scene.add.graphics();
    this.charGfx   = scene.add.graphics();
    this.shieldRing= scene.add.graphics();
    this.add([this.trailGfx, this.windGfx, this.powerGfx, this.charGfx, this.shieldRing]);
    scene.add.existing(this);

    for (let i = 0; i < 14; i++) this.windParts.push(this.makeWindPart(true));
    this.renderChar();
  }

  private makeWindPart(placed = false): { x: number; y: number; vy: number; alpha: number; len: number } {
    return {
      x: (Math.random() - 0.5) * CHAR_W * 2.2,
      y: placed ? (Math.random() - 0.5) * CHAR_H * 1.5 : CHAR_H * 0.55,
      vy: -(1.5 + Math.random() * 2.5),
      alpha: 0.08 + Math.random() * 0.14,
      len:   6 + Math.random() * 14,
    };
  }

  // ── Power-up visual helpers ──────────────────────────────────────────────────

  /** Parachute dome above the player body.
   *  In the INVERTED sprite the feet are at the top of the container (y = -CHAR_H/2),
   *  so the canopy must appear even higher (more negative y). */
  private drawParachuteCanopy(g: Phaser.GameObjects.Graphics): void {
    const domeCY = -CHAR_H * 0.5 - 38; // ~-68  (above the feet)
    const domeRx = 28, domeRy = 15;

    // Soft glow
    g.fillStyle(0x00AAFF, 0.12);
    g.fillEllipse(0, domeCY, domeRx * 2.5, domeRy * 2.5);

    // Four alternating canopy panels
    const panelCols = [0x0088BB, 0x00CCFF, 0x006699, 0x00AADD];
    for (let i = 0; i < 4; i++) {
      const a1 = Math.PI + (i / 4) * Math.PI;
      const a2 = Math.PI + ((i + 1) / 4) * Math.PI;
      g.fillStyle(panelCols[i], 0.88);
      g.fillTriangle(
        0, domeCY,
        domeRx * Math.cos(a1), domeCY + domeRy * Math.sin(a1),
        domeRx * Math.cos(a2), domeCY + domeRy * Math.sin(a2),
      );
    }
    // Dome outline
    g.lineStyle(1, 0x88DDFF, 0.85);
    g.strokeEllipse(0, domeCY, domeRx * 2, domeRy * 2);
    // Vent hole at apex
    g.fillStyle(0x002244, 0.75);
    g.fillEllipse(0, domeCY - domeRy * 0.62, 7, 4);

    // Rope lines from dome bottom to body harness area
    const ropeY1 = domeCY + domeRy;
    const bodyY  = +4; // torso centre in inverted sprite
    g.lineStyle(1, 0xAADDFF, 0.75);
    g.lineBetween(-domeRx * 0.7, ropeY1, -9, bodyY);
    g.lineBetween(-domeRx * 0.28, ropeY1, -4, bodyY);
    g.lineBetween( domeRx * 0.28, ropeY1,  4, bodyY);
    g.lineBetween( domeRx * 0.7, ropeY1,  9, bodyY);
  }

  /** Large golden wings sprouting from the arm/torso region.
   *  In the inverted sprite the arm rows are around y ≈ +6..+14 in container space. */
  private drawWings(g: Phaser.GameObjects.Graphics): void {
    const wy   = +8;
    const flap = Math.sin(this.animFrame * 0.12) * 5;

    // Left wing — main panel + secondary fold
    g.fillStyle(0xFFD700, 0.82);
    g.fillTriangle(-12, wy + 2, -56, wy - 10 + flap, -44, wy + 22);
    g.fillStyle(0xFFAA00, 0.55);
    g.fillTriangle(-20, wy + 10, -56, wy - 10 + flap, -44, wy + 22);
    // Feather veins
    g.lineStyle(1, 0xFFFF99, 0.5);
    g.lineBetween(-14, wy + 2, -54, wy - 8 + flap);
    g.lineBetween(-18, wy + 6, -50, wy + 0 + flap);
    g.lineBetween(-22, wy + 11, -46, wy + 8 + flap);
    // Leading edge glow
    g.lineStyle(2, 0xFFEE44, 0.28);
    g.lineBetween(-10, wy, -56, wy - 10 + flap);

    // Right wing (mirrored)
    g.fillStyle(0xFFD700, 0.82);
    g.fillTriangle(12, wy + 2, 56, wy - 10 + flap, 44, wy + 22);
    g.fillStyle(0xFFAA00, 0.55);
    g.fillTriangle(20, wy + 10, 56, wy - 10 + flap, 44, wy + 22);
    g.lineStyle(1, 0xFFFF99, 0.5);
    g.lineBetween(14, wy + 2, 54, wy - 8 + flap);
    g.lineBetween(18, wy + 6, 50, wy + 0 + flap);
    g.lineBetween(22, wy + 11, 46, wy + 8 + flap);
    g.lineStyle(2, 0xFFEE44, 0.28);
    g.lineBetween(10, wy, 56, wy - 10 + flap);
  }

  /** Ice-crystal frost aura for SLOWTIME. */
  private drawSlowTimeFrost(g: Phaser.GameObjects.Graphics): void {
    const ph = this.frostPhase;
    // Soft ice body glow
    g.fillStyle(0x88CCFF, 0.11);
    g.fillEllipse(0, 0, CHAR_W * 1.25, CHAR_H * 1.1);
    // 8 crystalline spike tips
    for (let i = 0; i < 8; i++) {
      const angle  = (i / 8) * Math.PI * 2;
      const wobble = Math.sin(ph * 1.5 + i * 0.9) * 0.06;
      const rx = CHAR_W * (0.44 + wobble);
      const ry = CHAR_H * (0.40 + wobble);
      const cx  = Math.cos(angle) * rx;
      const cy  = Math.sin(angle) * ry;
      const tip = 9 + Math.sin(ph + i) * 3;
      const tx  = Math.cos(angle) * (rx + tip);
      const ty  = Math.sin(angle) * (ry + tip);
      const px  = -Math.sin(angle) * 3;
      const py  =  Math.cos(angle) * 3;
      g.fillStyle(0x88EEFF, 0.48 + Math.sin(ph * 2 + i) * 0.14);
      g.fillTriangle(cx + px, cy + py, cx - px, cy - py, tx, ty);
    }
    // Thin frost ring
    g.lineStyle(1, 0xAAFFFF, 0.28);
    g.strokeEllipse(0, 0, CHAR_W * 0.9, CHAR_H * 0.85);
  }

  /** Orbiting gold star sparks for DOUBLE SCORE. */
  private drawDoubleScoreSparks(g: Phaser.GameObjects.Graphics): void {
    // Central golden glow
    g.fillStyle(0xFFAA00, 0.08);
    g.fillCircle(0, 0, CHAR_W * 0.75);

    const orx = CHAR_W * 0.68, ory = CHAR_H * 0.58;
    for (let i = 0; i < 6; i++) {
      const angle = this.sparkAngle + (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * orx;
      const y = Math.sin(angle) * ory;
      const pulse = 0.5 + Math.sin(this.sparkAngle * 4 + i * 1.1) * 0.35;
      // Square dot
      g.fillStyle(0xFFDD00, pulse);
      g.fillRect(x - 2, y - 2, 4, 4);
      // Star cross
      g.lineStyle(1, 0xFFFF99, pulse * 0.75);
      g.lineBetween(x - 5, y, x + 5, y);
      g.lineBetween(x, y - 5, x, y + 5);
    }
  }

  // ── Main character renderer ──────────────────────────────────────────────────
  private renderChar(): void {
    this.powerGfx.clear();
    this.shieldRing.clear();

    const dead = this.playerState === 'dead';
    if (dead) {
      renderFrame(this.charGfx, FRAMES_INV.dead, -CHAR_W / 2, -CHAR_H / 2);
      return;
    }

    // Choose animation frame
    let frameKey: string;
    if (this.gliderActive || this.parachuteActive || this.wingsActive) {
      frameKey = 'glide';
    } else if (this.playerState === 'hit') {
      frameKey = 'hit';
    } else {
      frameKey = Math.floor(this.animFrame / 12) % 2 === 0 ? 'fall_1' : 'fall_2';
    }

    const a = this.ghostActive ? 0.40 : (!this.flashVisible ? 0.07 : 1.0);
    this.charGfx.setAlpha(a);

    // ── Background power-up effects (powerGfx, rendered behind the character) ──
    const pg = this.powerGfx;
    if (this.wingsActive) {
      this.drawWings(pg);
    } else if (this.gliderActive) {
      // Subtle cyan wingsuit glow
      pg.fillStyle(0x00FFAA, 0.09);
      pg.fillEllipse(0, +6, CHAR_W * 1.55, CHAR_H * 0.52);
    }
    if (this.slowTimeActive)    this.drawSlowTimeFrost(pg);
    if (this.doubleScoreActive) this.drawDoubleScoreSparks(pg);

    // ── Character pixels ─────────────────────────────────────────────────────
    renderFrame(this.charGfx, FRAMES_INV[frameKey], -CHAR_W / 2, -CHAR_H / 2);

    // ── Foreground effects (shieldRing layer, in front of character) ──────────
    const sr = this.shieldRing;
    if (this.parachuteActive) this.drawParachuteCanopy(sr);

    if (this.shieldActive) {
      sr.lineStyle(3, 0x00aaff, 0.9);
      sr.strokeCircle(0, 0, CHAR_W * 0.65);
      sr.lineStyle(2, 0x44CCFF, 0.38);
      sr.strokeCircle(0, 0, CHAR_W * 0.73);
      sr.lineStyle(1, 0x88ddff, 0.18);
      sr.strokeCircle(0, 0, CHAR_W * 0.82);
    } else if (this.ghostActive) {
      sr.lineStyle(1, 0x8888ff, 0.35);
      sr.strokeCircle(0, 0, CHAR_W * 0.68);
    }
  }

  // ── Update loop ──────────────────────────────────────────────────────────────
  update(delta: number, targetNormX: number, gameWidth: number): void {
    if (this.playerState === 'dead') return;
    this.animFrame++;
    this.sparkAngle += delta * 0.0042;
    this.frostPhase  += delta * 0.0028;

    // Horizontal movement
    const targetX = targetNormX * gameWidth;
    const dx = targetX - this.x;
    this.x += dx * PLAYER_LERP_SPEED;
    this.x = Phaser.Math.Clamp(this.x, 28, gameWidth - 28);

    // Lean angle
    this.targetLean = Phaser.Math.Clamp(dx * 0.40, -20, 20);
    this.leanAngle += (this.targetLean - this.leanAngle) * 0.09;
    this.setAngle(this.leanAngle);

    // Invincibility flash
    if (this.invincible) {
      this.invincibleTimer -= delta;
      this.flashTimer -= delta;
      if (this.flashTimer <= 0) { this.flashTimer = 80; this.flashVisible = !this.flashVisible; }
      if (this.invincibleTimer <= 0) { this.invincible = false; this.flashVisible = true; }
    }

    // ── Body trail — originates at the head (now at bottom of inverted sprite) ──
    const trailCol = this.ghostActive ? 0x8888ff
                   : this.wingsActive ? 0xFFD700
                   : this.gliderActive ? 0x00aaff
                   : 0xff6a00;
    // Head in inverted sprite is at y ≈ +CHAR_H*0.38 in container coords
    this.trailPoints.unshift({ x: 0, y: CHAR_H * 0.38, a: 0.5, col: trailCol });
    this.trailPoints = this.trailPoints.slice(0, 14);
    this.trailPoints.forEach(pt => { pt.y -= 2.5; pt.a *= 0.76; });

    const tg = this.trailGfx;
    tg.clear();
    this.trailPoints.forEach(pt => {
      const sz = pt.a * 9 + 1;
      tg.fillStyle(pt.col, pt.a * 0.55);
      tg.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
    });

    // ── Wind streaks — rush upward from below the diving head ────────────────
    const wg = this.windGfx;
    wg.clear();
    const speed = 1 + Math.abs(dx) * 0.008;
    for (const wp of this.windParts) {
      wp.y += wp.vy * speed;
      if (wp.y < -CHAR_H) {
        // Reset just below head (inverted sprite bottom ≈ CHAR_H * 0.55)
        wp.y   = CHAR_H * 0.55 + Math.random() * 12;
        wp.x   = (Math.random() - 0.5) * CHAR_W * 2.5;
        wp.len = 6 + Math.random() * 14;
        wp.alpha = 0.06 + Math.random() * 0.12;
      }
      wg.lineStyle(1, 0xccddff, wp.alpha);
      wg.lineBetween(wp.x, wp.y, wp.x + 1, wp.y - wp.len);
    }

    this.renderChar();
  }

  // ── Damage ───────────────────────────────────────────────────────────────────
  takeDamage(dmg: number): boolean {
    if (this.invincible || this.playerState === 'dead' || this.ghostActive) return false;
    if (this.shieldActive) {
      this.shieldActive = false;
      this.scene.cameras.main.shake(150, 0.007);
      this.renderChar();
      return false;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.playerState = 'hit';
    this.invincible = true;
    this.invincibleTimer = INVINCIBILITY_DURATION;
    this.flashTimer = 80;
    this.flashVisible = false;
    this.onHit?.(this.hp, this.maxHp);
    this.scene.cameras.main.shake(200, Math.min(0.018, 0.005 * (dmg / 20)));
    this.scene.time.delayedCall(300, () => {
      if (this.playerState !== 'dead') this.playerState = 'falling';
    });
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }

  private die(): void {
    this.playerState = 'dead';
    this.invincible  = false;
    this.flashVisible = true;
    this.renderChar();
    this.scene.tweens.add({
      targets: this, angle: 900, scaleX: 0.04, scaleY: 0.04, alpha: 0,
      duration: 1000, ease: 'Power3',
      onComplete: () => this.onDeath?.(),
    });
    if (this.scene.textures.exists('__WHITE')) {
      const em = this.scene.add.particles(this.x, this.y, '__WHITE', {
        speed: { min: 70, max: 260 }, angle: { min: 0, max: 360 },
        scale: { start: 0.5, end: 0 }, lifespan: 800, quantity: 34,
        tint: [0xff6a00, 0xffd700, 0xffffff, 0xff3333],
      });
      this.scene.time.delayedCall(900, () => em.destroy());
    }
  }

  // ── Power-up activation methods ──────────────────────────────────────────────
  activateGlider(d: number)    { this.gliderActive    = true;  this.scene.time.delayedCall(d, () => { this.gliderActive    = false; }); }
  activateParachute(d: number) { this.parachuteActive = true;  this.scene.time.delayedCall(d, () => { this.parachuteActive = false; }); }
  activateShield()             { this.shieldActive    = true;  this.renderChar(); }
  activateGhost(d: number)     { this.ghostActive     = true;  this.scene.time.delayedCall(d, () => { this.ghostActive     = false; }); }

  /** Wings: golden wing visuals + glide frame for the full duration. */
  activateWings(d: number): void {
    this.wingsActive  = true;
    this.gliderActive = true;
    this.scene.time.delayedCall(d, () => {
      this.wingsActive  = false;
      this.gliderActive = false;
    });
  }

  /** SlowTime: ice-crystal frost aura. */
  activateSlowTime(d: number): void {
    this.slowTimeActive = true;
    this.scene.time.delayedCall(d, () => { this.slowTimeActive = false; });
  }

  /** Double Score: orbiting gold sparkles — driven by active boolean from PowerUpManager. */
  setDoubleScoreActive(active: boolean): void {
    this.doubleScoreActive = active;
  }

  // ── Accessors ────────────────────────────────────────────────────────────────
  isGhost()  { return this.ghostActive; }
  getHP()    { return this.hp; }
  getMaxHP() { return this.maxHp; }
  getState() { return this.playerState; }

  heal(amt: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amt);
    this.onHit?.(this.hp, this.maxHp);
  }

  reset(difficulty: Difficulty): void {
    this.maxHp = DIFFICULTY_HP[difficulty];
    this.hp    = this.maxHp;
    this.playerState      = 'falling';
    this.invincible       = false;
    this.gliderActive     = false;
    this.shieldActive     = false;
    this.ghostActive      = false;
    this.parachuteActive  = false;
    this.wingsActive      = false;
    this.slowTimeActive   = false;
    this.doubleScoreActive = false;
    this.leanAngle        = 0;
    this.animFrame        = 0;
    this.sparkAngle       = 0;
    this.frostPhase       = 0;
    this.trailPoints      = [];
    this.windParts        = [];
    for (let i = 0; i < 14; i++) this.windParts.push(this.makeWindPart(true));
    this.setAlpha(1).setScale(1).setAngle(0);
    this.charGfx.setAlpha(1);
    this.renderChar();
  }
}
