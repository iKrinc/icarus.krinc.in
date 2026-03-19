export type ObstacleMoveType = 'static' | 'horizontal' | 'sine' | 'diagonal' | 'aimed';

export interface ObstacleConfig {
  id: string;
  width: number;
  height: number;
  damage: number;
  moveType: ObstacleMoveType;
  speed: number;       // extra horizontal speed (0 = none)
  color: number;
  accentColor: number;
  shape: 'rect' | 'triangle' | 'circle' | 'diamond' | 'cross' | 'wing';
  isInstakill: boolean;
  scoreZone: boolean;  // cyan = safe collect for bonus score
}

export const OBSTACLE_CONFIGS: Record<string, ObstacleConfig> = {
  // ── SKY OBSTACLES ───────────────────────────────────────────────────────────
  plane: {
    id: 'plane', width: 80, height: 22, damage: 2,
    moveType: 'horizontal', speed: 90,
    color: 0xd0d0d0, accentColor: 0x3a7abf,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  bird: {
    id: 'bird', width: 28, height: 14, damage: 1,
    moveType: 'sine', speed: 60,
    color: 0x333333, accentColor: 0x555555,
    shape: 'wing', isInstakill: false, scoreZone: false,
  },
  balloon: {
    id: 'balloon', width: 36, height: 52, damage: 1,
    moveType: 'sine', speed: 20,
    color: 0xff6b35, accentColor: 0xffd700,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  cloud_spike: {
    id: 'cloud_spike', width: 60, height: 30, damage: 1,
    moveType: 'static', speed: 0,
    color: 0xbbd4e8, accentColor: 0xffffff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  jet: {
    id: 'jet', width: 90, height: 18, damage: 2,
    moveType: 'horizontal', speed: 150,
    color: 0x445566, accentColor: 0x88bbdd,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  satellite: {
    id: 'satellite', width: 44, height: 22, damage: 1,
    moveType: 'horizontal', speed: 40,
    color: 0x778899, accentColor: 0xaaccee,
    shape: 'cross', isInstakill: false, scoreZone: false,
  },
  ufo: {
    id: 'ufo', width: 56, height: 24, damage: 2,
    moveType: 'sine', speed: 70,
    color: 0x445511, accentColor: 0x88ee44,
    shape: 'diamond', isInstakill: false, scoreZone: false,
  },
  drone: {
    id: 'drone', width: 32, height: 18, damage: 1,
    moveType: 'horizontal', speed: 80,
    color: 0x2c2c2c, accentColor: 0xff4500,
    shape: 'cross', isInstakill: false, scoreZone: false,
  },
  firework: {
    id: 'firework', width: 8, height: 8, damage: 2,
    moveType: 'diagonal', speed: 100,
    color: 0xff4500, accentColor: 0xffd700,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  fireball: {
    id: 'fireball', width: 26, height: 26, damage: 2,
    moveType: 'aimed', speed: 80,
    color: 0xff4500, accentColor: 0xffd700,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  chain: {
    id: 'chain', width: 14, height: 80, damage: 1,
    moveType: 'sine', speed: 30,
    color: 0x888888, accentColor: 0x555555,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  lava_rock: {
    id: 'lava_rock', width: 38, height: 34, damage: 2,
    moveType: 'diagonal', speed: 50,
    color: 0x8b2000, accentColor: 0xff4500,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  demon_wing: {
    id: 'demon_wing', width: 100, height: 30, damage: 2,
    moveType: 'horizontal', speed: 70,
    color: 0x880000, accentColor: 0xff0000,
    shape: 'wing', isInstakill: false, scoreZone: false,
  },
  angel_wing: {
    id: 'angel_wing', width: 110, height: 28, damage: 2,
    moveType: 'horizontal', speed: 60,
    color: 0xfff8dc, accentColor: 0xffd700,
    shape: 'wing', isInstakill: false, scoreZone: false,
  },
  light_beam: {
    id: 'light_beam', width: 16, height: 640, damage: 1,
    moveType: 'static', speed: 0,
    color: 0xffff99, accentColor: 0xffd700,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  harp: {
    id: 'harp', width: 30, height: 40, damage: 1,
    moveType: 'sine', speed: 40,
    color: 0xffd700, accentColor: 0xffffff,
    shape: 'diamond', isInstakill: false, scoreZone: false,
  },
  cherub: {
    id: 'cherub', width: 28, height: 28, damage: 1,
    moveType: 'sine', speed: 80,
    color: 0xffcc99, accentColor: 0xffd700,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },

  // ── CAVE OBSTACLES ──────────────────────────────────────────────────────────
  stalactite: {
    id: 'stalactite', width: 20, height: 60, damage: 1,
    moveType: 'static', speed: 0,
    color: 0x445566, accentColor: 0x223344,
    shape: 'triangle', isInstakill: false, scoreZone: false,
  },
  rock: {
    id: 'rock', width: 42, height: 38, damage: 2,
    moveType: 'static', speed: 0,
    color: 0x445555, accentColor: 0x334444,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  bat: {
    id: 'bat', width: 34, height: 16, damage: 1,
    moveType: 'sine', speed: 90,
    color: 0x1a0a2e, accentColor: 0x4a2a6e,
    shape: 'wing', isInstakill: false, scoreZone: false,
  },
  cave_spider: {
    id: 'cave_spider', width: 24, height: 24, damage: 1,
    moveType: 'aimed', speed: 40,
    color: 0x1a0505, accentColor: 0x880000,
    shape: 'cross', isInstakill: false, scoreZone: false,
  },
  crystal_shard: {
    id: 'crystal_shard', width: 18, height: 44, damage: 1,
    moveType: 'sine', speed: 50,
    color: 0xff0044, accentColor: 0xff88aa,
    shape: 'diamond', isInstakill: false, scoreZone: false,
  },
  crystal_pillar: {
    id: 'crystal_pillar', width: 26, height: 90, damage: 2,
    moveType: 'static', speed: 0,
    color: 0x0044aa, accentColor: 0x00aaff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  crystal_geyser: {
    id: 'crystal_geyser', width: 40, height: 20, damage: 2,
    moveType: 'static', speed: 0,
    color: 0x00ffff, accentColor: 0x88ffff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  spike: {
    id: 'spike', width: 16, height: 50, damage: 2,
    moveType: 'static', speed: 0,
    color: 0x888888, accentColor: 0xcccccc,
    shape: 'triangle', isInstakill: false, scoreZone: false,
  },
  lava_jet: {
    id: 'lava_jet', width: 50, height: 16, damage: 2,
    moveType: 'static', speed: 0,
    color: 0xff4500, accentColor: 0xff8800,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  saw_blade: {
    id: 'saw_blade', width: 44, height: 44, damage: 2,
    moveType: 'horizontal', speed: 70,
    color: 0x888888, accentColor: 0xffffff,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  falling_rock: {
    id: 'falling_rock', width: 34, height: 30, damage: 2,
    moveType: 'static', speed: 0,
    color: 0x554433, accentColor: 0x776655,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  wall_hand: {
    id: 'wall_hand', width: 50, height: 30, damage: 2,
    moveType: 'horizontal', speed: 120,
    color: 0x3a1a1a, accentColor: 0xaa4444,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  eyeball: {
    id: 'eyeball', width: 32, height: 32, damage: 1,
    moveType: 'aimed', speed: 100,
    color: 0xffffff, accentColor: 0xff0000,
    shape: 'circle', isInstakill: false, scoreZone: false,
  },
  skull_pile: {
    id: 'skull_pile', width: 54, height: 36, damage: 2,
    moveType: 'static', speed: 0,
    color: 0xcccccc, accentColor: 0x999999,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  laser_grid: {
    id: 'laser_grid', width: 360, height: 12, damage: 2,
    moveType: 'static', speed: 0,
    color: 0xff00ff, accentColor: 0xff88ff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  neon_sign: {
    id: 'neon_sign', width: 70, height: 30, damage: 1,
    moveType: 'static', speed: 0,
    color: 0x00ffff, accentColor: 0xff00ff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
  holo_drone: {
    id: 'holo_drone', width: 36, height: 20, damage: 1,
    moveType: 'sine', speed: 100,
    color: 0xff00ff, accentColor: 0x00ffff,
    shape: 'cross', isInstakill: false, scoreZone: false,
  },
  glitch_wall: {
    id: 'glitch_wall', width: 120, height: 20, damage: 2,
    moveType: 'horizontal', speed: 50,
    color: 0x0000ff, accentColor: 0xff00ff,
    shape: 'rect', isInstakill: false, scoreZone: false,
  },
};

// Reference constants used in type definitions above
const GAME_HEIGHT_REF = 640;
const GAME_WIDTH_REF = 360;
