import Phaser from 'phaser';
import { BiomeConfig } from '../data/BiomeData';
import { PARALLAX_SPEEDS } from '../constants';

interface LayerData {
  gfx: Phaser.GameObjects.Graphics;
  speedMult: number;
  offsetY: number;
  drawFn: (g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, offset: number) => void;
}

// ── Colour helpers ─────────────────────────────────────────────────────────────
function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
function lerpColor(c1: number, c2: number, t: number): number {
  const r1 = (c1 >> 16) & 0xff, g1 = (c1 >> 8) & 0xff, b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff, g2 = (c2 >> 8) & 0xff, b2 = c2 & 0xff;
  const r  = Math.round(r1 + (r2 - r1) * t);
  const g  = Math.round(g1 + (g2 - g1) * t);
  const b  = Math.round(b1 + (b2 - b1) * t);
  return (r << 16) | (g << 8) | b;
}

// ── ═══════════════════════════════════════════════════════ ──
// ──  SKY  BACKGROUND                                        ──
// ── ═══════════════════════════════════════════════════════ ──

function drawSkyBg(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const ty = tileOy + tile * h;

    // 16-strip gradient — richer than 12
    for (let i = 0; i < 16; i++) {
      const t   = i / 15;
      const col = lerpColor(cfg.bgColor, cfg.bgColorBottom, t);
      g.fillStyle(col, 1);
      g.fillRect(0, ty + (h / 16) * i, w, h / 16 + 1);
    }

    // ── Biome-specific atmosphere ─────────────────────────────────────────────
    if (cfg.id === 'morning_sky') {
      // Sun disk + halo + volumetric rays — screen-fixed (tile===0 only), no parallax
      if (tile === 0) {
        const sunX = w * 0.72, sunY = h * 0.10;
        for (let r = 5; r >= 0; r--) {
          g.fillStyle(r === 0 ? 0xFFFFCC : r === 1 ? 0xFFEE66 : r === 2 ? 0xFFCC44 : 0xFFAA22, [0.9,0.4,0.18,0.09,0.05,0.025][r]);
          g.fillCircle(sunX, sunY, [18, 30, 46, 65, 88, 120][r]);
        }
        // Sun rays — long diagonal light shafts
        g.fillStyle(0xFFEE88, 0.04);
        for (let ri = 0; ri < 12; ri++) {
          const angle = (ri / 12) * Math.PI * 2 + frame * 0.003;
          const len   = 160 + Math.sin(frame * 0.02 + ri) * 30;
          g.fillTriangle(sunX, sunY, sunX + Math.cos(angle - 0.06) * len, sunY + Math.sin(angle - 0.06) * len, sunX + Math.cos(angle + 0.06) * len, sunY + Math.sin(angle + 0.06) * len);
        }
      }
      // Airplane contrail still tiles with ty
      const ctrX = (frame * 0.7) % (w + 200) - 100;
      g.lineStyle(1, 0xffffff, 0.22);
      g.lineBetween(ctrX, ty + h * 0.08, ctrX + 120, ty + h * 0.07);
      g.lineStyle(1, 0xffffff, 0.10);
      g.lineBetween(ctrX, ty + h * 0.09, ctrX + 110, ty + h * 0.085);
    }

    if (cfg.id === 'evening_sky') {
      // Large dramatic sunset sun low on horizon — screen-fixed (tile===0 only), no parallax
      if (tile === 0) {
        const sunX = w * 0.28, sunY = h * 0.80;
        g.fillStyle(0xFF4400, 0.55);
        g.fillCircle(sunX, sunY, 40);
        g.fillStyle(0xFF6600, 0.28);
        g.fillCircle(sunX, sunY, 64);
        g.fillStyle(0xFF9900, 0.14);
        g.fillCircle(sunX, sunY, 100);
        // Sunset horizon glow strip
        for (let i = 0; i < 5; i++) {
          g.fillStyle(lerpColor(0xFF4400, 0xFF9900, i / 4), 0.09 - i * 0.015);
          g.fillRect(0, sunY - 8 + i * 6, w, 10);
        }
      }
      // Silhouette birds still tile with ty
      for (let b = 0; b < 6; b++) {
        const bx = ((b * 127 + frame * 0.55) % (w + 40)) - 20;
        const by = ty + h * 0.62 + Math.sin(frame * 0.03 + b) * 8;
        g.lineStyle(1, 0x110000, 0.7);
        g.lineBetween(bx - 5, by, bx, by + 3);
        g.lineBetween(bx, by + 3, bx + 5, by);
      }
    }

    if (cfg.id === 'night_sky') {
      // Crescent moon — screen-fixed, no parallax, drawn once per frame
      if (tile === 0) {
        const moonX = w * 0.75, moonY = h * 0.09;
        g.fillStyle(0xE8F4FD, 0.70);
        g.fillCircle(moonX, moonY, 22);
        g.fillStyle(0x081218, 0.65);
        g.fillCircle(moonX + 12, moonY - 5, 19);
        // Moon craters
        g.fillStyle(0xd0e8f0, 0.18);
        g.fillCircle(moonX - 5, moonY + 6, 4);
        g.fillCircle(moonX - 2, moonY - 8, 3);
      }

      // Aurora borealis — wavy coloured bands near top
      for (let ai = 0; ai < 3; ai++) {
        const aAlpha = 0.06 + Math.sin(frame * 0.018 + ai * 1.5) * 0.025;
        const aCol   = [0x00FF88, 0x0088FF, 0xAA44FF][ai];
        const aY     = ty + h * (0.22 + ai * 0.04);
        g.lineStyle(3, aCol, aAlpha);
        for (let ax = 0; ax < w; ax += 8) {
          const wave = Math.sin(ax * 0.04 + frame * 0.02 + ai * 1.2) * 12;
          g.lineBetween(ax, aY + wave, ax + 8, aY + Math.sin((ax + 8) * 0.04 + frame * 0.02 + ai * 1.2) * 12);
        }
      }
      // Shooting star
      if ((frame % 280) < 18) {
        const ssX = (frame % 280) * 14;
        const ssY = ty + h * 0.15 + ssX * 0.2;
        g.lineStyle(2, 0xffffff, Math.max(0, 0.9 - (frame % 280) / 10));
        g.lineBetween(ssX, ssY, ssX - 30, ssY - 6);
      }
      // Dense star field
      for (let i = 0; i < 90; i++) {
        const sx = (i * 233) % w;
        const sy = (i * 157) % (h * 0.85);
        const blink = Math.sin(frame * 0.04 + i * 0.8) > 0.45;
        g.fillStyle(0xffffff, blink ? 0.80 : 0.28);
        g.fillRect(sx, ty + sy, 1, 1);
      }
      // Large bright stars (cross-shaped)
      for (let i = 0; i < 12; i++) {
        const sx = (i * 389 + 25) % w;
        const sy = (i * 211 + 40) % (h * 0.7);
        const br  = 0.4 + Math.sin(frame * 0.05 + i * 1.4) * 0.25;
        g.fillStyle(0xffffff, br);
        g.fillRect(sx, ty + sy, 3, 1);
        g.fillRect(sx + 1, ty + sy - 1, 1, 3);
      }
    }

    if (cfg.id === 'hell_sky') {
      // Thick dark storm clouds near top
      g.fillStyle(0x220000, 0.55);
      for (let cx = -30; cx < w + 60; cx += 80) {
        const cw = 100 + Math.sin(cx * 0.04) * 30;
        const coy = ty + h * 0.08 + Math.sin(cx * 0.03 + frame * 0.005) * 8;
        g.fillEllipse(cx, coy, cw, 28);
        g.fillEllipse(cx + 22, coy - 12, cw * 0.7, 20);
        g.fillEllipse(cx - 18, coy - 8, cw * 0.6, 18);
      }
      // Lava horizon megaglow
      for (let i = 0; i < 6; i++) {
        g.fillStyle(0xff2200, 0.07 - i * 0.01);
        g.fillEllipse(w / 2, ty + h * 0.88, w * (1.4 + i * 0.3), 70 + i * 30);
      }
      // Active volcano silhouettes
      g.fillStyle(0x110000, 0.72);
      for (let vx = 0; vx < w + 60; vx += 90) {
        const vh = 80 + Math.sin(vx * 0.04) * 30;
        g.fillTriangle(vx - 45, ty + h, vx, ty + h - vh, vx + 45, ty + h);
        // Lava flow
        g.fillStyle(0xFF3300, 0.22);
        g.fillTriangle(vx - 5, ty + h - vh + 5, vx, ty + h - vh, vx + 5, ty + h - vh + 5);
        g.fillRect(vx - 3, ty + h - vh + 5, 6, vh - 10);
        g.fillStyle(0x110000, 0.72);
      }
      // Fire columns erupting periodically
      const col1 = (frame % 120 < 60) ? 0xFF6600 : 0xFF2200;
      for (let fx = 30; fx < w; fx += 110) {
        const fPhase = Math.sin((frame + fx * 2) * 0.08);
        if (fPhase > 0.5) {
          const fh = (fPhase - 0.5) * 2 * 60;
          g.fillStyle(col1, 0.35);
          g.fillTriangle(fx - 8, ty + h, fx, ty + h - fh, fx + 8, ty + h);
          g.fillStyle(0xFF9900, 0.18);
          g.fillTriangle(fx - 4, ty + h, fx, ty + h - fh * 0.6, fx + 4, ty + h);
        }
      }
      // Lightning flashes
      if (frame % 180 < 3) {
        g.fillStyle(0xFFFF88, 0.08);
        g.fillRect(0, ty, w, h);
        const lx = w * 0.45;
        g.lineStyle(2, 0xFFFF88, 0.7);
        g.lineBetween(lx, ty + h * 0.05, lx - 6, ty + h * 0.18);
        g.lineBetween(lx - 6, ty + h * 0.18, lx + 4, ty + h * 0.28);
        g.lineBetween(lx + 4, ty + h * 0.28, lx - 2, ty + h * 0.4);
      }
    }

    if (cfg.id === 'angel_sky') {
      // Central divine light pillar
      g.fillStyle(0xFFFFCC, 0.06 + Math.sin(frame * 0.025) * 0.02);
      g.fillRect(w * 0.38, ty, w * 0.24, h);
      // Heavenly radiating beams from apex
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + frame * 0.004;
        const rayLen = 200 + Math.sin(frame * 0.03 + i) * 40;
        g.fillStyle(0xFFFFBB, 0.04 + Math.sin(frame * 0.04 + i * 0.8) * 0.015);
        g.fillTriangle(w / 2, ty + h * 0.05, w / 2 + Math.cos(angle - 0.05) * rayLen, ty + h * 0.05 + Math.sin(angle - 0.05) * rayLen, w / 2 + Math.cos(angle + 0.05) * rayLen, ty + h * 0.05 + Math.sin(angle + 0.05) * rayLen);
      }
      // Heaven gate arch outlines in far background
      for (let gx = -20; gx < w + 40; gx += 100) {
        const gp = 1 + Math.sin(gx * 0.06 + frame * 0.004) * 0.12;
        g.lineStyle(1, 0xFFEE99, 0.12 * gp);
        // Pillar left
        g.lineBetween(gx - 18, ty + h, gx - 18, ty + h * 0.40);
        // Arch
        g.strokeEllipse(gx, ty + h * 0.40, 36, 20);
        // Pillar right
        g.lineBetween(gx + 18, ty + h, gx + 18, ty + h * 0.40);
      }
      // Drifting feathers
      for (let f = 0; f < 8; f++) {
        const fx = ((f * 177 + frame * 0.6) % (w + 40)) - 20;
        const fy = ty + (f * 131 + frame * 0.25) % h;
        const angle = Math.sin(frame * 0.03 + f) * 0.4;
        g.lineStyle(1, 0xFFFFFF, 0.25);
        g.lineBetween(fx, fy, fx + Math.cos(angle) * 8, fy + Math.sin(angle) * 8);
        g.lineBetween(fx + Math.cos(angle) * 8, fy + Math.sin(angle) * 8, fx + Math.cos(angle) * 5, fy + Math.sin(angle) * 12);
      }
      // Rainbow stripe
      const rbY = ty + h * 0.55;
      const rbColors = [0xFF0000, 0xFF8800, 0xFFFF00, 0x00FF00, 0x0088FF, 0x8800FF];
      rbColors.forEach((rc, ri) => {
        g.fillStyle(rc, 0.04);
        g.fillRect(0, rbY + ri * 5, w, 5);
      });
    }
  }
}

// ── Cloud layers — rich fluffy 3D-look ────────────────────────────────────────

function drawCloudPuff(g: Phaser.GameObjects.Graphics, cx: number, cy: number, cw: number, ch: number, col: number, alpha: number): void {
  g.fillStyle(col, alpha);
  g.fillEllipse(cx, cy, cw, ch);
  g.fillStyle(col, alpha * 0.85);
  g.fillEllipse(cx + cw * 0.28, cy - ch * 0.42, cw * 0.62, ch * 0.78);
  g.fillEllipse(cx - cw * 0.25, cy - ch * 0.32, cw * 0.52, ch * 0.65);
  g.fillStyle(col, alpha * 0.70);
  g.fillEllipse(cx + cw * 0.48, cy - ch * 0.18, cw * 0.40, ch * 0.55);
  g.fillEllipse(cx - cw * 0.42, cy - ch * 0.08, cw * 0.36, ch * 0.50);
  // Shadow underside
  g.fillStyle(0x000000, alpha * 0.08);
  g.fillEllipse(cx, cy + ch * 0.28, cw * 0.85, ch * 0.35);
}

function drawSkyFarClouds(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  // Hell: ash/smoke clouds
  if (cfg.id === 'hell_sky') {
    for (let tile = -1; tile <= 1; tile++) {
      for (let c = 0; c < 6; c++) {
        const cx = ((c * 190 + frame * 0.07) % (w + 260)) - 130;
        const cy = tileOy + tile * h + (c * 90 % h);
        drawCloudPuff(g, cx, cy, 160 + c * 35, 32, 0x331100, 0.18);
      }
    }
    return;
  }

  const baseAlpha = cfg.id === 'night_sky' ? 0.07 : cfg.id === 'angel_sky' ? 0.16 : 0.11;
  const baseCol   = cfg.id === 'night_sky' ? 0xaaccdd : cfg.id === 'angel_sky' ? 0xFFFFFF : 0xffffff;

  for (let tile = -1; tile <= 1; tile++) {
    for (let c = 0; c < 5; c++) {
      const cx = ((c * 200 + frame * 0.09) % (w + 280)) - 140;
      const cy = tileOy + tile * h + (c * 108 % h);
      drawCloudPuff(g, cx, cy, 165 + (c % 3) * 55, 30 + (c % 3) * 10, baseCol, baseAlpha);
    }
  }
}

function drawSkyMidClouds(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  if (cfg.id === 'hell_sky') {
    // Dense smoke + ash
    for (let tile = -1; tile <= 1; tile++) {
      for (let c = 0; c < 7; c++) {
        const cx = ((c * 130 + frame * 0.18) % (w + 200)) - 100;
        const cy = tileOy + tile * h + (c * 72 % h);
        drawCloudPuff(g, cx, cy, 110 + c * 22, 28, 0x441100, 0.22);
      }
    }
    return;
  }

  const alpha = cfg.id === 'night_sky' ? 0.09 : cfg.id === 'angel_sky' ? 0.22 : 0.17;
  const col   = cfg.id === 'night_sky' ? 0x8899aa : cfg.id === 'angel_sky' ? 0xFFFFFF : 0xffffff;

  for (let tile = -1; tile <= 1; tile++) {
    for (let c = 0; c < 6; c++) {
      const cx = ((c * 150 + frame * 0.17) % (w + 220)) - 110;
      const cy = tileOy + tile * h + (c * 79 % h);
      drawCloudPuff(g, cx, cy, 115 + (c % 3) * 38, 34 + (c % 3) * 8, col, alpha);
    }
  }
}

function drawSkyNearClouds(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  if (cfg.id === 'hell_sky') {
    // Burning ember-streaked near clouds
    for (let tile = -1; tile <= 1; tile++) {
      for (let c = 0; c < 8; c++) {
        const cx = ((c * 110 + frame * 0.33) % (w + 180)) - 90;
        const cy = tileOy + tile * h + (c * 61 % h);
        drawCloudPuff(g, cx, cy, 85 + c * 18, 24, 0x551500, 0.28);
        // Ember sparks within cloud
        g.fillStyle(0xFF6600, 0.22);
        g.fillCircle(cx + 10, cy - 5, 2);
        g.fillCircle(cx - 8, cy + 2, 1.5);
      }
    }
    return;
  }

  const alpha = cfg.id === 'night_sky' ? 0.10 : cfg.id === 'angel_sky' ? 0.28 : 0.22;
  const col   = cfg.id === 'night_sky' ? 0x7788aa : cfg.id === 'angel_sky' ? 0xFFFFFF : 0xffffff;

  for (let tile = -1; tile <= 1; tile++) {
    for (let c = 0; c < 7; c++) {
      const cx = ((c * 120 + frame * 0.32) % (w + 180)) - 90;
      const cy = tileOy + tile * h + (c * 63 % h);
      drawCloudPuff(g, cx, cy, 92 + (c % 4) * 28, 28 + (c % 3) * 7, col, alpha);
    }
  }

  // Accent tint wisps
  g.lineStyle(1, cfg.accentColor, 0.06);
  for (let x = 0; x < w; x += 38) {
    g.lineBetween(x, tileOy + (x * 3 % h), x + 20, tileOy + (x * 3 % h) + 5);
  }
}

function drawSkySpeedLines(g: Phaser.GameObjects.Graphics, w: number, h: number, _cfg: BiomeConfig, frame: number, _oy: number): void {
  g.clear();
  g.lineStyle(1, 0xffffff, 0.052);
  for (let i = 0; i < 30; i++) {
    const x   = (i * 43 + frame * 0.13) % w;
    const len = 14 + Math.sin(x * 0.09 + frame * 0.015) * 6;
    g.lineBetween(x, 0, x + 2, len);
    g.lineBetween((x + w * 0.5) % w, 0, (x + w * 0.5) % w + 1, len * 0.7);
  }
}

// ── ═══════════════════════════════════════════════════════ ──
// ──  CAVE  LAYERS                                           ──
// ── ═══════════════════════════════════════════════════════ ──

function drawCaveBg(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const ty = tileOy + tile * h;
    // 12-strip gradient
    for (let i = 0; i < 12; i++) {
      const t   = i / 11;
      const col = lerpColor(cfg.bgColor, cfg.bgColorBottom, t);
      g.fillStyle(col, 1);
      g.fillRect(0, ty + (h / 12) * i, w, h / 12 + 1);
    }

    // ── Crystal cave: glowing vein networks ────────────────────────────────────
    if (cfg.id === 'crystal_cave') {
      // Deep background crystal veins
      for (let vi = 0; vi < 8; vi++) {
        const vx  = (vi * 97 + frame * 0.012) % (w + 60) - 30;
        const vy  = ty + (vi * 83) % h;
        g.lineStyle(1, cfg.accentColor, 0.12 + Math.sin(frame * 0.03 + vi) * 0.04);
        g.lineBetween(vx, vy, vx + 30 + Math.sin(vi * 1.3) * 15, vy + 40 + Math.cos(vi * 0.9) * 20);
        g.lineBetween(vx + 30, vy + 40, vx + 50 + Math.sin(vi * 2) * 10, vy + 20 + Math.cos(vi * 1.5) * 15);
      }
      // Glowing crystal cluster patches
      for (let ci = 0; ci < 6; ci++) {
        const cx = (ci * 137 + frame * 0.01) % (w + 40) - 20;
        const cy = ty + (ci * 97) % h;
        g.fillStyle(cfg.accentColor, 0.08 + Math.sin(frame * 0.04 + ci) * 0.03);
        g.fillEllipse(cx, cy, 45, 75);
      }
      // Bioluminescent mushrooms on floor
      for (let mi = 0; mi < 5; mi++) {
        const mx  = (mi * 180 + 30) % (w - 30);
        const glow = 0.15 + Math.sin(frame * 0.05 + mi * 1.2) * 0.06;
        g.fillStyle(cfg.accentColor, glow);
        g.fillEllipse(mx, ty + h - 8, 18, 12); // cap
        g.fillRect(mx - 2, ty + h - 4, 4, 8);  // stem
      }
    }

    // ── Lava cave: molten glow + underground heat ──────────────────────────────
    if (cfg.id === 'lava_cave') {
      const heatPulse = 0.06 + Math.sin(frame * 0.04) * 0.02;
      // Floor lava lake glow
      g.fillStyle(0xFF2200, heatPulse);
      g.fillRect(0, ty + h * 0.75, w, h * 0.25 + 1);
      g.fillStyle(0xFF6600, heatPulse * 0.6);
      g.fillRect(0, ty + h * 0.82, w, h * 0.18 + 1);
      // Lava bubble ripples on lake surface
      for (let bi = 0; bi < 6; bi++) {
        const bx   = (bi * 123 + frame * 0.25) % w;
        const bPhase = (frame + bi * 30) % 60;
        if (bPhase < 25) {
          const br = bPhase * 1.5;
          g.lineStyle(1, 0xFF8800, 0.4 - bPhase / 62);
          g.strokeCircle(bx, ty + h * 0.78, br);
        }
      }
      // Wall lava falls — glowing ribbons on sides
      for (let lx of [w * 0.15, w * 0.45, w * 0.78]) {
        const flowY = (frame * 1.2) % h;
        for (let seg = 0; seg < 3; seg++) {
          const sy = ty + (flowY + seg * (h / 3)) % h;
          g.fillStyle(0xFF4400, 0.30);
          g.fillRect(lx - 4, sy, 8, 28);
          g.fillStyle(0xFF8800, 0.18);
          g.fillRect(lx - 2, sy, 4, 28);
        }
      }
    }

    // ── Dark cave: miners and equipment ───────────────────────────────────────
    if (cfg.id === 'dark_cave') {
      // Mine cart track lines on floor
      g.lineStyle(1, 0x3a3020, 0.50);
      g.lineBetween(0, ty + h - 12, w, ty + h - 12); // rail
      g.lineBetween(0, ty + h - 16, w, ty + h - 16); // rail
      for (let tx = 0; tx < w; tx += 30) {
        g.lineBetween(tx, ty + h - 16, tx + 4, ty + h - 12); // sleeper
      }
      // Wooden support beams at intervals
      for (let bx = 0; bx < w; bx += 80) {
        g.lineStyle(2, 0x442200, 0.45);
        g.lineBetween(bx, ty, bx, ty + h);        // vertical
        g.lineBetween(bx - 20, ty + 5, bx + 20, ty + 5); // top beam
        g.lineStyle(1, 0x331800, 0.30);
        g.lineBetween(bx - 15, ty + 5, bx, ty + h * 0.4);  // diagonal brace
      }
      // Distant lantern glows
      for (let li = 0; li < 5; li++) {
        const lx = (li * 180 + 40) % (w - 40);
        const ll = 0.08 + Math.sin(frame * 0.05 + li * 0.7) * 0.03;
        g.fillStyle(0xFFAA22, ll);
        g.fillCircle(lx, ty + h * 0.5, 20 + Math.sin(frame * 0.04 + li) * 5);
        g.fillStyle(0xFFCC44, ll * 0.7);
        g.fillCircle(lx, ty + h * 0.5, 8);
        // Lantern body
        g.fillStyle(0x332200, 0.7);
        g.fillRect(lx - 4, ty + h * 0.5 - 6, 8, 12);
        g.lineStyle(1, 0x554400, 0.8);
        g.strokeRect(lx - 4, ty + h * 0.5 - 6, 8, 12);
      }
    }

    // ── Horror cave: blood + gothic horror ────────────────────────────────────
    if (cfg.id === 'horror_cave') {
      const pulse = 0.04 + Math.sin(frame * 0.04) * 0.018;
      // Pulsing blood-red ambient
      g.fillStyle(0x880000, pulse);
      g.fillRect(0, ty, w, h);
      // Chains hanging from ceiling
      for (let cx = 20; cx < w; cx += 55) {
        const chainLen = 40 + Math.sin(cx * 0.08) * 20;
        for (let cs = 0; cs < chainLen; cs += 8) {
          g.fillStyle(0x2a2020, 0.55);
          g.fillEllipse(cx + Math.sin(cs * 0.3) * 3, ty + cs, 5, 7);
        }
        // Glowing red eyes at chain end
        const eyeY = ty + chainLen;
        g.fillStyle(0xFF0000, 0.6 + Math.sin(frame * 0.08 + cx) * 0.2);
        g.fillCircle(cx - 4, eyeY, 3);
        g.fillCircle(cx + 4, eyeY, 3);
      }
      // Blood drips on walls
      for (let bi = 0; bi < 8; bi++) {
        const bx   = (bi * 137) % w;
        const blen = 20 + Math.sin(bi * 0.7 + frame * 0.006) * 10;
        g.lineStyle(2, 0x880000, 0.40);
        g.lineBetween(bx, ty, bx, ty + blen);
        g.fillStyle(0x880000, 0.55);
        g.fillEllipse(bx, ty + blen, 5, 7);
      }
    }

    // ── Neon cave: cyberpunk industrial ───────────────────────────────────────
    if (cfg.id === 'neon_cave') {
      // Neon floor reflections
      g.fillStyle(cfg.accentColor, 0.05);
      for (let nx = -30; nx < w + 30; nx += 60) {
        g.fillRect(nx, ty + h * 0.70, 50, h * 0.30);
      }
      // Holographic data panels on walls
      for (let px = 0; px < w; px += 100) {
        const flicker = Math.sin(frame * 0.12 + px * 0.05) > 0.2 ? 0.35 : 0.05;
        g.lineStyle(1, cfg.accentColor, flicker);
        g.strokeRect(px + 5, ty + h * 0.3, 35, 55);
        // Data lines
        for (let row = 0; row < 5; row++) {
          const rowA = Math.sin(frame * 0.08 + px * 0.04 + row * 0.9) > 0 ? flicker * 0.7 : 0.02;
          g.lineStyle(1, cfg.accentColor, rowA);
          g.lineBetween(px + 9, ty + h * 0.3 + 8 + row * 9, px + 36, ty + h * 0.3 + 8 + row * 9);
        }
      }
    }
  }
}

function drawCaveFarWalls(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const ty = tileOy + tile * h;
    // Stalactites from ceiling
    g.fillStyle(cfg.accentColor, 0.08);
    for (let x = 0; x < w + 60; x += 52) {
      const ht = 30 + Math.sin(x * 0.04 + frame * 0.002) * 16;
      g.fillTriangle(x - 24, ty, x, ty + ht, x + 24, ty);
      // Highlight
      g.fillStyle(lerpColor(cfg.accentColor, 0xffffff, 0.25), 0.04);
      g.fillTriangle(x - 8, ty, x, ty + ht, x + 8, ty);
      g.fillStyle(cfg.accentColor, 0.08);
    }
    // Stalagmites from floor
    g.fillStyle(cfg.accentColor, 0.07);
    for (let x = 18; x < w + 60; x += 44) {
      const ht = 24 + Math.sin(x * 0.05) * 12;
      const fy = ty + h;
      g.fillTriangle(x - 18, fy, x, fy - ht, x + 18, fy);
    }

    // Crystal cave: glowing crystal clusters on far wall
    if (cfg.id === 'crystal_cave') {
      for (let cx = 10; cx < w; cx += 60) {
        const ch = 25 + Math.sin(cx * 0.07) * 12;
        g.fillStyle(cfg.accentColor, 0.18 + Math.sin(frame * 0.04 + cx * 0.05) * 0.06);
        g.fillTriangle(cx - 8, ty, cx, ty + ch, cx + 8, ty);
        g.fillTriangle(cx + 6, ty, cx + 12, ty + ch * 0.7, cx + 18, ty);
        g.fillTriangle(cx - 12, ty, cx - 6, ty + ch * 0.8, cx, ty);
      }
    }

    // Lava cave: lava drips from ceiling
    if (cfg.id === 'lava_cave') {
      for (let dx = 18; dx < w; dx += 55) {
        const dripY = ty + (frame * 1.5 + dx * 3) % h;
        g.fillStyle(0xFF5500, 0.40);
        g.fillEllipse(dx, dripY, 4, 8);
        // Trail
        g.lineStyle(1, 0xFF3300, 0.20);
        g.lineBetween(dx, ty, dx, dripY);
      }
    }
  }
}

function drawCaveMidWalls(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const baseY = tileOy + tile * h;
    // Left wall jagged edge
    g.fillStyle(cfg.accentColor, 0.13);
    for (let y = 0; y < h; y += 28) {
      const jut = 12 + Math.sin(y * 0.09 + frame * 0.006) * 8;
      g.fillTriangle(0, baseY + y, jut, baseY + y + 13, 0, baseY + y + 26);
    }
    // Right wall
    for (let y = 12; y < h; y += 28) {
      const jut = 12 + Math.cos(y * 0.08 + frame * 0.006) * 8;
      g.fillTriangle(w, baseY + y, w - jut, baseY + y + 13, w, baseY + y + 26);
    }
    // Mid stalactites
    g.fillStyle(cfg.accentColor, 0.15);
    for (let x = 8; x < w; x += 42) {
      const len = 26 + Math.sin(x * 0.06 + frame * 0.009) * 13;
      g.fillTriangle(x, baseY, x + 10, baseY + len, x + 20, baseY);
      g.fillStyle(lerpColor(cfg.accentColor, 0xffffff, 0.3), 0.06);
      g.fillTriangle(x + 2, baseY, x + 10, baseY + len, x + 18, baseY);
      g.fillStyle(cfg.accentColor, 0.15);
    }
    // Mineral dots
    if (cfg.id !== 'dark_cave' && cfg.id !== 'horror_cave') {
      g.fillStyle(cfg.accentColor, 0.38);
      for (let i = 0; i < 14; i++) {
        const dx = (i * 55 + frame * 0.14) % w;
        const dy = (tileOy + i * 41) % h;
        g.fillCircle(dx, dy, 2.5);
        g.fillStyle(lerpColor(cfg.accentColor, 0xffffff, 0.6), 0.25);
        g.fillCircle(dx - 0.5, dy - 0.5, 1);
        g.fillStyle(cfg.accentColor, 0.38);
      }
    }

    // Horror cave: gothic arches
    if (cfg.id === 'horror_cave') {
      for (let ax = 0; ax < w; ax += 70) {
        g.lineStyle(1, 0x3a1a1a, 0.45);
        g.lineBetween(ax, baseY + h, ax, baseY + h * 0.5);
        g.strokeEllipse(ax + 20, baseY + h * 0.5, 40, 25);
        g.lineBetween(ax + 40, baseY + h, ax + 40, baseY + h * 0.5);
      }
    }

    // Neon cave: large pipe runs on walls
    if (cfg.id === 'neon_cave') {
      g.lineStyle(3, cfg.accentColor, 0.22);
      g.lineBetween(12, baseY, 12, baseY + h);
      g.lineBetween(w - 12, baseY, w - 12, baseY + h);
      // Horizontal cross-pipes
      for (let py = 60; py < h; py += 80) {
        g.lineStyle(2, cfg.accentColor, 0.14);
        g.lineBetween(0, baseY + py, w, baseY + py);
        // Connectors
        for (let cx = 50; cx < w; cx += 80) {
          g.fillStyle(cfg.accentColor, 0.20);
          g.fillCircle(cx, baseY + py, 4);
        }
      }
    }
  }
}

function drawCaveNearWalls(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    // Crack lines
    g.lineStyle(1, cfg.accentColor, 0.22);
    for (let y = 0; y < h; y += 26) {
      const crack = 18 + Math.sin(y * 0.13) * 9;
      g.lineBetween(0, tileOy + tile * h + y, crack, tileOy + tile * h + y + 18);
      g.lineBetween(w, tileOy + tile * h + y + 6, w - crack * 0.85, tileOy + tile * h + y + 22);
    }

    // Cave dust / floating particles
    g.fillStyle(cfg.particleColor, 0.22);
    for (let i = 0; i < 24; i++) {
      const dx = (i * 37 + frame * 0.27) % w;
      const dy = (tileOy + tile * h + i * 51 + frame * 0.42) % h + tileOy + tile * h;
      g.fillRect(dx, dy, 2, 2);
    }

    // Crystal cave: glowing underground river
    if (cfg.id === 'crystal_cave') {
      const riverY = tileOy + tile * h + h * 0.68;
      g.lineStyle(4, cfg.accentColor, 0.18 + Math.sin(frame * 0.03) * 0.05);
      g.lineBetween(0, riverY, w, riverY + Math.sin(frame * 0.012) * 8);
      g.lineStyle(2, 0xffffff, 0.08);
      g.lineBetween(0, riverY - 2, w, riverY + Math.sin(frame * 0.012) * 8 - 2);
    }

    // Lava cave: steam vents
    if (cfg.id === 'lava_cave') {
      for (let vx = 30; vx < w; vx += 90) {
        const vPhase = (frame + vx * 2) % 120;
        if (vPhase < 60) {
          const vH = vPhase * 2;
          g.fillStyle(0xFFFFFF, 0.06 - vPhase / 1000);
          g.fillTriangle(vx - 6, tileOy + tile * h + h, vx, tileOy + tile * h + h - vH, vx + 6, tileOy + tile * h + h);
        }
      }
    }
  }
}

function drawCaveCloseDetails(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    // Large close stalactites
    g.fillStyle(cfg.accentColor, 0.20);
    for (let x = -12; x < w + 22; x += 32) {
      const len  = 38 + Math.sin(x * 0.07) * 19;
      const baseY = tileOy + tile * h;
      g.fillTriangle(x - 14, baseY, x, baseY + len, x + 14, baseY);
      g.fillStyle(lerpColor(cfg.accentColor, 0xffffff, 0.3), 0.09);
      g.fillTriangle(x - 5, baseY, x, baseY + len * 0.85, x + 5, baseY);
      g.fillStyle(cfg.accentColor, 0.20);
    }
    // Drip drops
    if (cfg.id === 'dark_cave' || cfg.id === 'sharp_cave' || cfg.id === 'crystal_cave') {
      for (let x = 22; x < w; x += 58) {
        const dropY  = ((frame * 0.9 + x * 3) % h) + tileOy + tile * h;
        const dropCol = cfg.id === 'crystal_cave' ? cfg.accentColor : 0x5588aa;
        const dA      = cfg.id === 'crystal_cave' ? 0.50 : 0.38;
        g.fillStyle(dropCol, dA);
        g.fillEllipse(x, dropY % h + tileOy + tile * h, 3, 5);
      }
    }

    // Lava cave: large lava drops
    if (cfg.id === 'lava_cave') {
      for (let x = 16; x < w; x += 48) {
        const dropY = ((frame * 1.8 + x * 4) % h) + tileOy + tile * h;
        g.fillStyle(0xFF5500, 0.55);
        g.fillEllipse(x, dropY % h + tileOy + tile * h, 5, 8);
        g.fillStyle(0xFFAA00, 0.35);
        g.fillEllipse(x, (dropY % h + tileOy + tile * h) - 1, 3, 5);
      }
    }

    // Horror cave: bones on close stalactites
    if (cfg.id === 'horror_cave') {
      for (let x = 10; x < w; x += 50) {
        g.fillStyle(0x3a2a2a, 0.45);
        g.fillCircle(x, tileOy + tile * h + 45, 4);
        g.fillRect(x - 1, tileOy + tile * h + 49, 2, 8);
      }
    }
  }
}

// ── Landmark silhouettes (distant horizon / cave floor) ───────────────────────

function drawSkyLandmarks(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const baseY = tileOy + tile * h + h * 0.78;

    if (cfg.id === 'morning_sky' || cfg.id === 'evening_sky') {
      const groundCol = cfg.id === 'morning_sky' ? 0x224466 : 0x331144;
      // Far mountains
      g.fillStyle(cfg.id === 'morning_sky' ? 0x4488AA : 0x553366, 0.30);
      for (let mx = -30; mx < w + 30; mx += 55) {
        const mh = 44 + Math.sin(mx * 0.05) * 22;
        g.fillTriangle(mx - 30, baseY, mx + 28, baseY - mh, mx + 58, baseY);
      }
      // Near mountains
      g.fillStyle(groundCol, 0.55);
      for (let mx = 10; mx < w + 60; mx += 70) {
        const mh = 55 + Math.sin(mx * 0.04 + 1.2) * 28;
        g.fillTriangle(mx - 38, baseY, mx + 32, baseY - mh, mx + 68, baseY);
      }
      // Ground fill
      g.fillStyle(groundCol, 0.65);
      g.fillRect(0, baseY, w, h * 0.22 + 2);
      // Distant town buildings
      const winCol = cfg.id === 'morning_sky' ? 0xFFDD88 : 0xFF8844;
      for (let bx = 20; bx < w - 10; bx += 22) {
        const bh = 5 + (bx * 7 % 12);
        if (bx % 44 < 24) {
          g.fillStyle(lerpColor(groundCol, 0x000000, 0.3), 0.55);
          g.fillRect(bx, baseY - bh, 8, bh);
          g.fillStyle(winCol, 0.45);
          g.fillRect(bx + 1, baseY - bh + 2, 2, 2);
          if (bh > 8) g.fillRect(bx + 4, baseY - bh + 4, 2, 2);
        }
      }
    }

    if (cfg.id === 'night_sky' && tile === 0) {
      // SCREEN-ANCHORED city — always at bottom regardless of scroll
      const nightBase = h;
      g.fillStyle(0x060612, 0.80);
      g.fillRect(0, nightBase - 90, w, 90);
      // Buildings of varying heights
      for (let bx = 0; bx < w + 16; bx += 16) {
        const bh = 28 + (bx * 13 % 56);
        g.fillStyle([0x111122, 0x0d0d1a, 0x15152a][bx % 3], 0.92);
        g.fillRect(bx, nightBase - bh, 14, bh);
        // Lit windows
        for (let wy = 4; wy < bh - 4; wy += 8) {
          for (let wx = 2; wx < 12; wx += 5) {
            if (Math.sin(bx * 0.3 + wy * 0.7 + frame * 0.001) > 0.1) {
              g.fillStyle(0xFFFF88, 0.6);
              g.fillRect(bx + wx, nightBase - bh + wy, 3, 3);
            }
          }
        }
        // Blinking rooftop warning lights
        if (bh > 52) {
          g.fillStyle(0xFF4444, (frame % 90 < 45) ? 0.9 : 0.15);
          g.fillCircle(bx + 7, nightBase - bh - 2, 2);
        }
      }
      // Light pollution glow above skyline
      g.fillStyle(0x334455, 0.12);
      g.fillRect(0, nightBase - 40, w, 40);
    }

    if (cfg.id === 'hell_sky') {
      g.fillStyle(0x1a0500, 0.75);
      g.fillRect(0, baseY, w, h * 0.22 + 2);
      // Back volcanic peaks
      g.fillStyle(0x331100, 0.50);
      for (let mx = -20; mx < w + 40; mx += 64) {
        const mh = 60 + Math.sin(mx * 0.035) * 32;
        g.fillTriangle(mx - 32, baseY, mx + 32, baseY - mh, mx + 64, baseY);
        // Lava stream down mountain
        g.fillStyle(0xFF3300, 0.22);
        g.fillRect(mx + 20, baseY - mh + 5, 5, mh - 5);
        g.fillStyle(0xFF6600, 0.14);
        g.fillRect(mx + 21, baseY - mh + 5, 3, mh - 5);
        g.fillStyle(0x331100, 0.50);
      }
      // Near dark peaks with lava between
      g.fillStyle(0x220800, 0.70);
      for (let mx = 0; mx < w + 50; mx += 50) {
        const mh = 40 + Math.sin(mx * 0.06 + 1.5) * 20;
        g.fillTriangle(mx - 24, baseY, mx, baseY - mh, mx + 24, baseY);
      }
      // Lava lake on floor
      for (let lx = 12; lx < w; lx += 68) {
        g.fillStyle(0xFF4400, 0.18 + Math.sin(frame * 0.06 + lx * 0.02) * 0.04);
        g.fillEllipse(lx, baseY - 3, 40, 14);
        g.fillStyle(0xFF9900, 0.10);
        g.fillEllipse(lx, baseY - 3, 20, 7);
        // Lava fall from peak
        const fallX = lx + 22;
        g.fillStyle(0xFF4400, 0.22);
        for (let fy = 0; fy > -30; fy -= 4) {
          g.fillRect(fallX, baseY + fy - 3, 4, 5);
        }
      }
    }

    if (cfg.id === 'angel_sky') {
      // Heavenly base
      g.fillStyle(0xffffff, 0.18);
      g.fillRect(0, baseY, w, h * 0.22 + 2);
      // Cloud pillars
      for (let tx = -10; tx < w + 30; tx += 52) {
        const th = 72 + Math.sin(tx * 0.07) * 30;
        g.fillStyle(0xFFFFFF, 0.28);
        g.fillRect(tx - 14, baseY - th, 28, th);
        // Puffy tops
        g.fillStyle(0xFFFFFF, 0.38);
        g.fillEllipse(tx, baseY - th, 34, 22);
        g.fillEllipse(tx - 10, baseY - th + 9, 22, 18);
        g.fillEllipse(tx + 10, baseY - th + 9, 22, 18);
        // Golden rim glow
        g.lineStyle(1, 0xFFEE99, 0.20);
        g.strokeEllipse(tx, baseY - th, 38, 26);
      }
    }
  }
}

function drawCaveLandmarks(g: Phaser.GameObjects.Graphics, w: number, h: number, cfg: BiomeConfig, frame: number, oy: number): void {
  g.clear();
  const tileOy = oy % h;

  for (let tile = -1; tile <= 1; tile++) {
    const floorY = tileOy + tile * h + h * 0.82;

    // All caves: solid floor band
    g.fillStyle(lerpColor(cfg.bgColorBottom, 0x000000, 0.4), 0.70);
    g.fillRect(0, floorY, w, h * 0.18 + 2);

    if (cfg.id === 'crystal_cave') {
      for (let cx = 5; cx < w + 10; cx += 28) {
        const clH = 18 + Math.sin(cx * 0.09) * 12;
        g.fillStyle(cfg.accentColor, 0.60 + Math.sin(frame * 0.05 + cx * 0.08) * 0.12);
        g.fillTriangle(cx - 6, floorY, cx, floorY - clH, cx + 6, floorY);
        g.fillStyle(lerpColor(cfg.accentColor, 0xffffff, 0.45), 0.32);
        g.fillTriangle(cx - 2, floorY, cx, floorY - clH, cx + 2, floorY - clH * 0.28);
        g.fillStyle(cfg.accentColor, 0.42);
        g.fillTriangle(cx + 5, floorY, cx + 10, floorY - clH * 0.65, cx + 16, floorY);
        g.fillTriangle(cx - 14, floorY, cx - 8, floorY - clH * 0.50, cx - 3, floorY);
      }
      // Glowing underground river on floor
      g.fillStyle(cfg.accentColor, 0.25 + Math.sin(frame * 0.03) * 0.06);
      g.fillRect(0, floorY + 4, w, 8);
      g.fillStyle(0xffffff, 0.10);
      g.fillRect(0, floorY + 5, w, 3);
    }

    if (cfg.id === 'lava_cave') {
      // Lava lake — large glowing pool covering most of floor
      const lPulse = Math.sin(frame * 0.04) * 0.03;
      g.fillStyle(0xFF2200, 0.55 + lPulse);
      g.fillRect(0, floorY + 2, w, h * 0.16);
      g.fillStyle(0xFF6600, 0.38 + lPulse);
      g.fillRect(0, floorY + 5, w, h * 0.10);
      g.fillStyle(0xFFAA00, 0.20 + lPulse);
      g.fillRect(0, floorY + 8, w, h * 0.05);
      // Animated lava surface bubbles
      for (let bi = 0; bi < 7; bi++) {
        const bx    = (bi * 123 + frame * 0.35) % w;
        const bPh   = (frame + bi * 22) % 50;
        if (bPh < 22) {
          g.lineStyle(1, 0xFF8800, 0.5 - bPh / 44);
          g.strokeCircle(bx, floorY + 8, bPh * 1.2);
        }
      }
      // Lava falls on sides
      for (let side = 0; side < 3; side++) {
        const fx   = side === 0 ? w * 0.12 : side === 1 ? w * 0.5 : w * 0.85;
        const flowY = (frame * 1.4) % 40;
        for (let seg = 0; seg < 3; seg++) {
          g.fillStyle(0xFF4400, 0.38);
          g.fillRect(fx - 5, floorY - 40 + flowY + seg * 14, 10, 16);
          g.fillStyle(0xFF8800, 0.22);
          g.fillRect(fx - 3, floorY - 40 + flowY + seg * 14, 6, 16);
        }
      }
      // Rock spikes at base
      g.fillStyle(0x2a0800, 0.75);
      for (let rx = 8; rx < w; rx += 26) {
        const rh = 14 + Math.sin(rx * 0.11) * 8;
        g.fillTriangle(rx - 9, floorY, rx, floorY - rh, rx + 9, floorY);
      }
    }

    if (cfg.id === 'horror_cave') {
      // Skull protrusions
      for (let sx = 12; sx < w; sx += 48) {
        const bh = 9 + Math.sin(sx * 0.13) * 5;
        g.fillStyle(0x2a1818, 0.72);
        g.fillCircle(sx, floorY - bh - 4, 7);
        g.fillRect(sx - 5, floorY - bh - 4, 10, 8);
        g.fillStyle(0x880000, 0.48 + Math.sin(frame * 0.08 + sx) * 0.15);
        g.fillCircle(sx - 3, floorY - bh - 3, 2);
        g.fillCircle(sx + 3, floorY - bh - 3, 2);
        // Scattered bones
        g.fillStyle(0x3a2a2a, 0.50);
        g.fillRect(sx - 9, floorY - 3, 18, 3);
        g.fillRect(sx - 3, floorY - 8, 3, 8);
      }
    }

    if (cfg.id === 'neon_cave') {
      // Neon pipe runs
      g.lineStyle(2, cfg.accentColor, 0.38);
      g.lineBetween(0, floorY + 6, w, floorY + 6);
      for (let px = 18; px < w; px += 44) {
        g.fillStyle(0x111111, 0.82);
        g.fillRect(px - 4, floorY - 14, 8, 19);
        g.fillStyle(cfg.accentColor, 0.55);
        g.fillRect(px - 3, floorY - 13, 6, 3);
      }
      g.lineStyle(1, cfg.accentColor, 0.18);
      for (let cx = 0; cx < w; cx += 20) {
        g.lineBetween(cx, floorY + 3, cx + 10, floorY + 3);
      }
    }

    if (cfg.id === 'dark_cave' || cfg.id === 'sharp_cave') {
      // Jagged rock floor + mine cart track
      for (let rx = 0; rx < w + 22; rx += 20) {
        const rh = 10 + Math.sin(rx * 0.14) * 7;
        g.fillStyle(lerpColor(cfg.accentColor, 0x000000, 0.65), 0.55);
        g.fillTriangle(rx - 11, floorY, rx, floorY - rh, rx + 11, floorY);
      }
      // Mine rails
      if (cfg.id === 'dark_cave') {
        g.lineStyle(1, 0x3a3020, 0.45);
        g.lineBetween(0, floorY + 6, w, floorY + 6);
        g.lineBetween(0, floorY + 10, w, floorY + 10);
        for (let tx = 0; tx < w; tx += 28) {
          g.lineBetween(tx, floorY + 6, tx + 5, floorY + 10);
        }
        // Mine cart
        const cartX = (frame * 0.5) % (w + 80) - 40;
        g.fillStyle(0x2a2020, 0.70);
        g.fillRect(cartX, floorY - 2, 24, 14);
        g.lineStyle(1, 0x4a3030, 0.7);
        g.strokeRect(cartX, floorY - 2, 24, 14);
        g.fillStyle(0x664422, 0.5);
        g.fillRect(cartX + 2, floorY, 20, 8);  // cart interior
        // Wheels
        g.fillStyle(0x1a1010, 0.8);
        g.fillCircle(cartX + 5, floorY + 12, 4);
        g.fillCircle(cartX + 19, floorY + 12, 4);
      }
    }
  }
}

// ── ═══════════════════════════════════════════════════════ ──
// ──  PARALLAX SYSTEM CLASS                                  ──
// ── ═══════════════════════════════════════════════════════ ──

export class ParallaxSystem {
  private scene: Phaser.Scene;
  private layers: LayerData[] = [];
  private currentBiome!: BiomeConfig;
  private frame = 0;
  private fogOverlay!: Phaser.GameObjects.Rectangle;
  private bgRect!:    Phaser.GameObjects.Rectangle;
  private landmarkGfx!:   Phaser.GameObjects.Graphics;
  private landmarkOffsetY = 0;

  constructor(scene: Phaser.Scene) { this.scene = scene; }

  init(biome: BiomeConfig): void {
    this.currentBiome = biome;
    this.cleanup();

    const w = this.scene.scale.width;
    const h = this.scene.scale.height;

    // Solid bg base (depth -10)
    this.bgRect = this.scene.add.rectangle(0, 0, w, h, biome.bgColor, 1)
      .setOrigin(0, 0).setDepth(-10);

    // 6 parallax layers
    const drawFns = biome.type === 'sky' ? [
      drawSkyBg,
      drawSkyFarClouds,
      drawSkyMidClouds,
      drawSkyNearClouds,
      drawSkySpeedLines,
      drawSkyNearClouds,
    ] : [
      drawCaveBg,
      drawCaveFarWalls,
      drawCaveMidWalls,
      drawCaveNearWalls,
      drawCaveCloseDetails,
      drawCaveCloseDetails,
    ];

    for (let i = 0; i < 6; i++) {
      const gfx = this.scene.add.graphics().setDepth(-9 + i);
      const layer: LayerData = { gfx, speedMult: PARALLAX_SPEEDS[i], offsetY: 0, drawFn: drawFns[i] };
      this.layers.push(layer);
      layer.drawFn(gfx, w, h, biome, 0, 0);
    }

    // Landmark horizon layer — depth -3, slower than near-clouds for distant feel
    this.landmarkOffsetY = 0;
    this.landmarkGfx = this.scene.add.graphics().setDepth(-3);
    const landmarkFn = biome.type === 'sky' ? drawSkyLandmarks : drawCaveLandmarks;
    landmarkFn(this.landmarkGfx, w, h, biome, 0, 0);

    this.fogOverlay = this.scene.add.rectangle(0, 0, w, h, biome.fogColor, biome.fogAlpha)
      .setOrigin(0, 0).setDepth(0);
  }

  update(scrollDelta: number): void {
    this.frame++;
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    for (const layer of this.layers) {
      layer.offsetY -= scrollDelta * layer.speedMult;
      // Redraw every 2 frames for performance
      if (this.frame % 2 === 0) {
        layer.drawFn(layer.gfx, w, h, this.currentBiome, this.frame, layer.offsetY);
      }
    }
    // Landmark layer — very slow scroll (0.028 of scrollDelta = extreme distance feel)
    this.landmarkOffsetY -= scrollDelta * 0.028;
    if (this.frame % 2 === 0) {
      const landmarkFn = this.currentBiome.type === 'sky' ? drawSkyLandmarks : drawCaveLandmarks;
      landmarkFn(this.landmarkGfx, w, h, this.currentBiome, this.frame, this.landmarkOffsetY);
    }
  }

  /** Terraria-style wipe transition: new biome sweeps in from below */
  async transition(nextBiome: BiomeConfig, duration: number): Promise<void> {
    const scene = this.scene;
    const w = scene.scale.width;
    const h = scene.scale.height;

    const wipeGfx = scene.add.graphics().setDepth(45);
    const newBg   = scene.add.rectangle(0, 0, w, h, nextBiome.bgColor, 0)
      .setOrigin(0, 0).setDepth(-11);

    const startMs = Date.now();
    const halfDur = duration * 0.5;

    // Phase 1: sweep wipe band from bottom to top
    await new Promise<void>(resolve => {
      const tick = scene.time.addEvent({
        delay: 16, loop: true,
        callback: () => {
          const elapsed = Date.now() - startMs;
          const t = Math.min(elapsed / halfDur, 1);
          const wipeY = h + 60 - (h + 140) * t;

          wipeGfx.clear();
          newBg.setAlpha(t);

          // Glowing leading edge
          const edgeH = 44;
          for (let row = 0; row < edgeH; row++) {
            const rowT     = row / edgeH;
            const edgeAlpha = (1 - rowT) * 0.72;
            const col = lerpColor(nextBiome.accentColor, nextBiome.bgColor, rowT);
            wipeGfx.fillStyle(col, edgeAlpha);
            wipeGfx.fillRect(0, wipeY + row * 2, w, 2);
          }
          // Particle sparks
          for (let i = 0; i < 7; i++) {
            const px = (i * 163 + elapsed * 0.22) % (w + 20);
            const py = wipeY + Math.sin(elapsed * 0.005 + i) * 9;
            wipeGfx.fillStyle(nextBiome.accentColor, 0.85);
            wipeGfx.fillCircle(px, py, 2 + Math.random() * 2);
          }
          if (t >= 1) { tick.destroy(); resolve(); }
        },
      });
    });

    // Phase 2: switch all layers to new biome
    wipeGfx.destroy();
    newBg.destroy();

    this.currentBiome = nextBiome;
    this.bgRect.setFillStyle(nextBiome.bgColor);
    this.fogOverlay.setFillStyle(nextBiome.fogColor, nextBiome.fogAlpha);

    const newDrawFns = nextBiome.type === 'sky' ? [
      drawSkyBg, drawSkyFarClouds, drawSkyMidClouds,
      drawSkyNearClouds, drawSkySpeedLines, drawSkyNearClouds,
    ] : [
      drawCaveBg, drawCaveFarWalls, drawCaveMidWalls,
      drawCaveNearWalls, drawCaveCloseDetails, drawCaveCloseDetails,
    ];

    for (let i = 0; i < this.layers.length; i++) {
      this.layers[i].drawFn = newDrawFns[i];
      this.layers[i].gfx.setAlpha(0);
      newDrawFns[i](this.layers[i].gfx, w, h, nextBiome, this.frame, this.layers[i].offsetY);
    }

    // Update landmark layer to new biome
    const newLandmarkFn = nextBiome.type === 'sky' ? drawSkyLandmarks : drawCaveLandmarks;
    this.landmarkGfx.setAlpha(0);
    newLandmarkFn(this.landmarkGfx, w, h, nextBiome, this.frame, this.landmarkOffsetY);

    // Phase 3: fade layers + landmark back in
    const allGfx = [...this.layers.map(l => l.gfx), this.landmarkGfx];
    await new Promise<void>(resolve => {
      scene.tweens.add({
        targets: allGfx, alpha: 1, duration: halfDur,
        ease: 'Power2', onComplete: () => resolve(),
      });
    });
  }

  cleanup(): void {
    this.layers.forEach(l => l.gfx.destroy());
    this.layers = [];
    this.bgRect?.destroy();
    this.fogOverlay?.destroy();
    this.landmarkGfx?.destroy();
  }
}
