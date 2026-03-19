export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 640;

export const PLAYER_X_DEFAULT = 0.5;
export const PLAYER_Y = 280;
export const PLAYER_LERP_SPEED = 0.10;

// Speed — starts faster, ramps up more aggressively
export const BASE_SCROLL_SPEED   = 130;
export const MAX_SCROLL_SPEED    = 640;
export const SPEED_RAMP_AMOUNT   = 6;
export const SPEED_RAMP_INTERVAL = 7000;

// Obstacles — spawn faster to match the increased speed
export const SPAWN_INTERVAL_BASE = 2000;
export const SPAWN_INTERVAL_MIN  = 500;
export const OBSTACLE_SPAWN_Y    = 700;
export const OBSTACLE_DESPAWN_Y  = -120;

// Near-miss
export const NEAR_MISS_THRESHOLD = 32;
export const NEAR_MISS_MULTIPLIER_STEP = 0.15;
export const MAX_MULTIPLIER = 3.0;
export const MULTIPLIER_DECAY_TIME = 6000;

// Health — large pool so 3-hit death is impossible
export const DIFFICULTY_HP: Record<number, number> = {
  0: 300,
  1: 200,
  2: 120,
};
export const INVINCIBILITY_DURATION = 1400;

// Death
export const DEATH_SLOWMO_SCALE    = 0.15;
export const DEATH_SLOWMO_DURATION = 700;

// Biome
export const BIOME_TRANSITION_DURATION = 2000;
export const PARALLAX_LAYERS = 6;
export const PARALLAX_SPEEDS = [0.04, 0.12, 0.28, 0.52, 1.0, 1.55];

export const CYCLE_SCORE_BONUS = 500;

// Obstacle damage as % of max HP — tuned for a meaningful challenge
export const OBSTACLE_DAMAGE_TABLE: Record<string, number> = {
  bird: 0.06,  balloon: 0.07,  cloud_spike: 0.07,  drone: 0.09,
  satellite: 0.08,  plane: 0.15,  jet: 0.18,  angel_wing: 0.15,
  harp: 0.09,  cherub: 0.08,  light_beam: 0.12,  firework: 0.17,
  fireball: 0.20,  demon_wing: 0.20,  lava_rock: 0.17,  chain: 0.12,
  ufo: 0.14,  bat: 0.08,  stalactite: 0.12,  rock: 0.17,
  cave_spider: 0.10,  crystal_shard: 0.12,  crystal_geyser: 0.17,
  crystal_pillar: 0.14,  spike: 0.20,  lava_jet: 0.20,  saw_blade: 0.22,
  falling_rock: 0.17,  wall_hand: 0.17,  eyeball: 0.12,  skull_pile: 0.17,
  laser_grid: 0.20,  neon_sign: 0.09,  holo_drone: 0.11,  glitch_wall: 0.20,
};

export enum ControlScheme { DRAG = 0, TAP = 1, SWIPE = 2 }
export enum Difficulty { CASUAL = 0, PILOT = 1, ICARUS = 2 }
export enum GameState { MENU, PLAYING, PAUSED, DEAD, RESTARTING }

export const DIFFICULTY_DENSITY: Record<number, number> = {
  0: 0.70, 1: 1.05, 2: 1.45,
};

export const SAVE_KEYS = {
  BEST_SCORE:     'ICARUS_BEST_SCORE',
  TOTAL_CYCLES:   'ICARUS_TOTAL_CYCLES',
  CONTROL_SCHEME: 'ICARUS_CONTROL',
  DIFFICULTY:     'ICARUS_DIFFICULTY',
  SFX_VOL:        'ICARUS_SFX_VOL',
  MUSIC_VOL:      'ICARUS_MUSIC_VOL',
  PREMIUM:        'ICARUS_PREMIUM',
  PLAYERS:        'ICARUS_PLAYERS',
  CURRENT_PLAYER: 'ICARUS_CURRENT_PLAYER',
};

export const COLORS = {
  ORANGE: 0xff6a00, ORANGE_BRIGHT: 0xff9500, WHITE: 0xffffff,
  BLACK: 0x000000, RED: 0xe74c3c, GOLD: 0xffd700, DARK_BG: 0x0a0a0a,
  GREY: 0x555555, CYAN: 0x00ffff, PURPLE: 0x9b59b6,
  GREEN: 0x00cc44, YELLOW: 0xffdd00,
};
