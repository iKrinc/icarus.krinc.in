export type BiomeType = 'sky' | 'cave';

export interface BiomeConfig {
  id: string;
  name: string;
  type: BiomeType;
  tier: number;
  bgColor: number;
  bgColorBottom: number;
  accentColor: number;
  dangerColor: number;
  particleColor: number;
  fogColor: number;
  fogAlpha: number;
  musicKey: string;
  obstacleIds: string[];
  spawnDensity: number;
  label: string;
  labelColor: string;
  ambientParticle: string;
}

export const SKY_BIOMES: BiomeConfig[] = [
  {
    id: 'morning_sky',
    name: 'MORNING SKY',
    type: 'sky',
    tier: 1,
    bgColor: 0x87ceeb,
    bgColorBottom: 0xfde68a,
    accentColor: 0xffd700,
    dangerColor: 0xff6a00,
    particleColor: 0xffffff,
    fogColor: 0xffffff,
    fogAlpha: 0.08,
    musicKey: 'music_sky_morning',
    obstacleIds: ['plane', 'bird', 'balloon', 'cloud_spike'],
    spawnDensity: 1.0,
    label: 'MORNING SKY',
    labelColor: '#1a6fa8',
    ambientParticle: 'cloud_wisp',
  },
  {
    id: 'night_sky',
    name: 'NIGHT SKY',
    type: 'sky',
    tier: 2,
    bgColor: 0x0d1b2a,
    bgColorBottom: 0x1a2a40,
    accentColor: 0xe8f4fd,
    dangerColor: 0xe74c3c,
    particleColor: 0xffffff,
    fogColor: 0x0d1b2a,
    fogAlpha: 0.15,
    musicKey: 'music_sky_night',
    obstacleIds: ['jet', 'satellite', 'ufo', 'bird'],
    spawnDensity: 1.1,
    label: 'NIGHT SKY',
    labelColor: '#6cb4e4',
    ambientParticle: 'star_streak',
  },
  {
    id: 'hell_sky',
    name: 'HELL SKY',
    type: 'sky',
    tier: 2,
    bgColor: 0x4a0000,
    bgColorBottom: 0x8b0000,
    accentColor: 0xff4500,
    dangerColor: 0xffd700,
    particleColor: 0xff6a00,
    fogColor: 0xff2200,
    fogAlpha: 0.1,
    musicKey: 'music_sky_hell',
    obstacleIds: ['fireball', 'chain', 'lava_rock', 'demon_wing'],
    spawnDensity: 1.3,
    label: 'HELL SKY',
    labelColor: '#ff4500',
    ambientParticle: 'ember',
  },
  {
    id: 'evening_sky',
    name: 'EVENING SKY',
    type: 'sky',
    tier: 2,
    bgColor: 0x1a0a2e,
    bgColorBottom: 0xff6b35,
    accentColor: 0x9b59b6,
    dangerColor: 0xc0392b,
    particleColor: 0xff6b35,
    fogColor: 0xff6b35,
    fogAlpha: 0.08,
    musicKey: 'music_sky_evening',
    obstacleIds: ['drone', 'bird', 'firework', 'plane'],
    spawnDensity: 1.05,
    label: 'EVENING SKY',
    labelColor: '#ff6b35',
    ambientParticle: 'ember',
  },
  {
    id: 'angel_sky',
    name: 'ANGEL SKY',
    type: 'sky',
    tier: 4,
    bgColor: 0xf0f8ff,
    bgColorBottom: 0xfffacd,
    accentColor: 0xffd700,
    dangerColor: 0xff69b4,
    particleColor: 0xffd700,
    fogColor: 0xffffff,
    fogAlpha: 0.2,
    musicKey: 'music_sky_angel',
    obstacleIds: ['angel_wing', 'light_beam', 'harp', 'cherub'],
    spawnDensity: 1.2,
    label: 'ANGEL SKY ✦',
    labelColor: '#ffd700',
    ambientParticle: 'feather',
  },
];

export const CAVE_BIOMES: BiomeConfig[] = [
  {
    id: 'dark_cave',
    name: 'DARK CAVE',
    type: 'cave',
    tier: 1,
    bgColor: 0x050810,
    bgColorBottom: 0x0a0f1e,
    accentColor: 0x1a3a5c,
    dangerColor: 0xe74c3c,
    particleColor: 0x1a3a5c,
    fogColor: 0x000000,
    fogAlpha: 0.6,
    musicKey: 'music_cave_dark',
    obstacleIds: ['stalactite', 'rock', 'bat', 'cave_spider'],
    spawnDensity: 1.0,
    label: 'DARK CAVE',
    labelColor: '#3a7abf',
    ambientParticle: 'drip',
  },
  {
    id: 'crystal_cave',
    name: 'CRYSTAL CAVE',
    type: 'cave',
    tier: 2,
    bgColor: 0x0d2137,
    bgColorBottom: 0x071525,
    accentColor: 0x00ffff,
    dangerColor: 0xff0044,
    particleColor: 0x00ffff,
    fogColor: 0x001a33,
    fogAlpha: 0.3,
    musicKey: 'music_cave_crystal',
    obstacleIds: ['crystal_shard', 'crystal_pillar', 'crystal_geyser'],
    spawnDensity: 1.1,
    label: 'CRYSTAL CAVE',
    labelColor: '#00ffff',
    ambientParticle: 'crystal_spark',
  },
  {
    id: 'sharp_cave',
    name: 'SHARP CAVE',
    type: 'cave',
    tier: 2,
    bgColor: 0x1a1a1a,
    bgColorBottom: 0x0f0f0f,
    accentColor: 0xff4500,
    dangerColor: 0xff4500,
    particleColor: 0xff8c00,
    fogColor: 0x000000,
    fogAlpha: 0.4,
    musicKey: 'music_cave_sharp',
    obstacleIds: ['spike', 'lava_jet', 'saw_blade', 'falling_rock'],
    spawnDensity: 1.2,
    label: 'SHARP CAVE',
    labelColor: '#ff4500',
    ambientParticle: 'spark',
  },
  {
    id: 'horror_cave',
    name: 'HORROR CAVE',
    type: 'cave',
    tier: 3,
    bgColor: 0x020005,
    bgColorBottom: 0x0a0005,
    accentColor: 0xff0000,
    dangerColor: 0x00ff44,
    particleColor: 0x880000,
    fogColor: 0x110000,
    fogAlpha: 0.7,
    musicKey: 'music_cave_horror',
    obstacleIds: ['wall_hand', 'eyeball', 'skull_pile', 'bat'],
    spawnDensity: 1.15,
    label: '⚠ HORROR CAVE',
    labelColor: '#ff0000',
    ambientParticle: 'blood_drip',
  },
  {
    id: 'neon_cave',
    name: 'NEON CAVE',
    type: 'cave',
    tier: 4,
    bgColor: 0x000010,
    bgColorBottom: 0x000818,
    accentColor: 0xff00ff,
    dangerColor: 0x00ffff,
    particleColor: 0xff00ff,
    fogColor: 0x000010,
    fogAlpha: 0.2,
    musicKey: 'music_cave_neon',
    obstacleIds: ['laser_grid', 'neon_sign', 'holo_drone', 'glitch_wall'],
    spawnDensity: 1.3,
    label: 'NEON CAVE ✦',
    labelColor: '#ff00ff',
    ambientParticle: 'neon_spark',
  },
];

export function getRandomBiomePair(
  lastSkyId: string,
  lastCaveId: string,
  cycleCount: number
): { sky: BiomeConfig; cave: BiomeConfig } {
  const availableSky = SKY_BIOMES.filter(b => {
    if (b.tier === 4) return cycleCount >= 5 && Math.random() < 0.15;
    if (b.tier === 3) return cycleCount >= 3;
    if (b.tier === 2) return cycleCount >= 1;
    return true;
  });

  const availableCave = CAVE_BIOMES.filter(b => {
    if (b.tier === 4) return cycleCount >= 5 && Math.random() < 0.15;
    if (b.tier === 3) return cycleCount >= 3;
    if (b.tier === 2) return cycleCount >= 1;
    return true;
  });

  const skyPool = availableSky.filter(b => b.id !== lastSkyId);
  const cavePool = availableCave.filter(b => b.id !== lastCaveId);

  const sky = skyPool[Math.floor(Math.random() * skyPool.length)] ?? availableSky[0];
  const cave = cavePool[Math.floor(Math.random() * cavePool.length)] ?? availableCave[0];

  return { sky, cave };
}
