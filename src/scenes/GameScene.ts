import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { ParallaxSystem } from '../systems/ParallaxSystem';
import { ScrollManager } from '../systems/ScrollManager';
import { ObstacleManager } from '../systems/ObstacleManager';
import { PowerUpManager } from '../systems/PowerUpManager';
import { ScoreManager } from '../systems/ScoreManager';
import { InputManager } from '../systems/InputManager';
import { AmbientManager } from '../systems/AmbientManager';
import { BiomeConfig, SKY_BIOMES, getRandomBiomePair } from '../data/BiomeData';
import { soundSynth } from '../utils/SoundSynth';
import { SaveManager } from '../utils/SaveManager';
import { PlayerManager } from '../utils/PlayerManager';
import {
  GameState, Difficulty,
  DEATH_SLOWMO_SCALE, DEATH_SLOWMO_DURATION, BIOME_TRANSITION_DURATION,
} from '../constants';
// Note: PLAYER_Y constant is intentionally not imported — player Y is dynamic (h * 0.38)
import { PowerUpType } from '../entities/PowerUp';

const BIOME_DEPTH_SKY = 4000;
const BIOME_DEPTH_CAVE = 4000;

export class GameScene extends Phaser.Scene {
  // Systems
  private parallax!: ParallaxSystem;
  private scroll!: ScrollManager;
  private obstacles!: ObstacleManager;
  private powerUps!: PowerUpManager;
  private scoreMan!: ScoreManager;
  private inputMan!: InputManager;
  private ambient!: AmbientManager;

  // Entities
  private player!: Player;

  // State
  private gameState = GameState.PLAYING;
  private difficulty!: Difficulty;
  private cycleCount = 0;
  private lastSkyBiome = '';
  private lastCaveBiome = '';
  private currentSkyBiome!: BiomeConfig;
  private currentCaveBiome!: BiomeConfig;
  private inCave = false;
  private depthInBiome = 0;
  private transitioning = false;
  private gameWidth = 360;

  // UI
  private biomeLabel!: Phaser.GameObjects.Text;
  private biomeLabelTimer = 0;
  private nearMissText!: Phaser.GameObjects.Text;
  private speedLines!: Phaser.GameObjects.Graphics;
  private speedLinesAlpha = 0;
  private cycleText!: Phaser.GameObjects.Text;

  // ESC key ref
  private escKey!: Phaser.Input.Keyboard.Key;

  constructor() { super({ key: 'GameScene' }); }

  private startBiomeId = '';

  init(data: { difficulty?: Difficulty; startBiomeId?: string }): void {
    this.difficulty   = data?.difficulty   ?? SaveManager.getDifficulty();
    this.startBiomeId = data?.startBiomeId ?? '';
    this.cycleCount = 0;
    this.inCave = false;
    this.depthInBiome = 0;
    this.transitioning = false;
    this.gameState = GameState.PLAYING;
  }

  create(): void {
    this.gameWidth = this.scale.width;

    // ESC → pause
    this.escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    const h = this.scale.height;

    // White particle texture
    if (!this.textures.exists('__WHITE')) {
      const g = this.make.graphics({ x: 0, y: 0 } as any);
      g.fillStyle(0xffffff);
      g.fillRect(0, 0, 4, 4);
      g.generateTexture('__WHITE', 4, 4);
      g.destroy();
    }

    // ── Scroll & Score ───────────────────────────────────────────────────────
    this.scroll = new ScrollManager();
    this.scoreMan = new ScoreManager();
    this.scoreMan.init();

    // ── First biome pair ─────────────────────────────────────────────────────
    const pair = getRandomBiomePair('', '', 0);
    // If a specific starting biome was passed (e.g. from MenuScene), use it
    const requestedSky = this.startBiomeId
      ? SKY_BIOMES.find(b => b.id === this.startBiomeId)
      : undefined;
    this.currentSkyBiome  = requestedSky ?? pair.sky;
    this.currentCaveBiome = pair.cave;
    this.lastSkyBiome  = this.currentSkyBiome.id;
    this.lastCaveBiome = pair.cave.id;

    // ── Parallax ─────────────────────────────────────────────────────────────
    this.parallax = new ParallaxSystem(this);
    this.parallax.init(this.currentSkyBiome);

    // ── Ambient ──────────────────────────────────────────────────────────────
    this.ambient = new AmbientManager(this, this.gameWidth);
    this.ambient.setBiome(this.currentSkyBiome);

    // ── Player — position adaptive to screen aspect ratio ─────────────────────
    // On tall portrait screens (mobile) push the player slightly higher so
    // obstacles have more lead-in distance and the UI feels balanced.
    const isTallScreen = h > this.gameWidth * 1.8;
    const playerY = Math.round(h * (isTallScreen ? 0.30 : 0.38));
    this.player = new Player(this, this.gameWidth / 2, playerY, this.difficulty);
    this.player.setDepth(10);
    this.player.onDeath = () => this.onPlayerDeath();
    this.player.onHit = (hp, max) => {
      this.events.emit('hpChange', hp, max);
      soundSynth.playHit();
      // Red flash on low HP
      if (hp / max < 0.25) this.cameras.main.flash(200, 255, 0, 0, false);
    };

    // ── Obstacles ────────────────────────────────────────────────────────────
    this.obstacles = new ObstacleManager(this);
    this.obstacles.setGameWidth(this.gameWidth);
    this.obstacles.setPlayerRef(this.player);
    this.obstacles.setBiome(this.currentSkyBiome);
    this.obstacles.setDensity(this.getDensity());
    this.obstacles.setNearMissCallback(() => {
      this.scoreMan.registerNearMiss();
      this.showNearMiss();
      soundSynth.playNearMiss();
    });

    // ── Power-ups ────────────────────────────────────────────────────────────
    this.powerUps = new PowerUpManager(this);
    this.powerUps.setDifficulty(this.difficulty);
    this.powerUps.setGameWidth(this.gameWidth);
    this.powerUps.setMaxHp(this.player.getMaxHP());
    this.powerUps.onActivate  = (type, dur) => this.onPowerUpActivate(type, dur);
    this.powerUps.onExpire    = () => this.events.emit('powerUpExpire');
    this.powerUps.onClearAll  = () => { this.obstacles.clearAllWithEffect(); soundSynth.playPowerUp(); };
    this.powerUps.onHeal      = (amount: number) => {
      this.player.heal(amount);
      this.events.emit('hpChange', this.player.getHP(), this.player.getMaxHP());
    };
    this.powerUps.onDoubleScore = (active: boolean) => {
      this.events.emit('doubleScore', active);
      this.player.setDoubleScoreActive(active);
    };
    this.powerUps.onWings = (duration: number) => {
      // Wings: golden wing visuals + glide frame + speed boost
      this.player.activateWings(duration);
      const prevSpeed = this.scroll.getSpeed();
      this.scroll.setSpeed(prevSpeed * 1.25);
      this.time.delayedCall(duration, () => this.scroll.setSpeed(prevSpeed));
    };

    // ── Input ────────────────────────────────────────────────────────────────
    const scheme = SaveManager.getControlScheme();
    this.inputMan = new InputManager(this, scheme);

    // ── Score callbacks ──────────────────────────────────────────────────────
    this.scoreMan.onMultiplierChange = (m) => this.events.emit('multiplierChange', m);
    this.scoreMan.onScoreChange      = (s) => this.events.emit('scoreChange', Math.floor(s));
    this.scoreMan.onNearMiss         = () => {};

    // ── UI Elements ──────────────────────────────────────────────────────────
    this.biomeLabel = this.add.text(this.gameWidth / 2, h * 0.92, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(20).setAlpha(0);

    this.nearMissText = this.add.text(this.gameWidth / 2, playerY - 55, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#ffdd00',
    }).setOrigin(0.5, 0.5).setDepth(20).setAlpha(0);

    this.cycleText = this.add.text(this.gameWidth / 2, h / 2, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#ff6a00',
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(25).setAlpha(0);

    this.speedLines = this.add.graphics().setDepth(8).setAlpha(0);

    // Show biome name
    this.showBiomeLabel(this.currentSkyBiome);

    // Initial HUD broadcast (slight delay so HUD scene is ready)
    this.time.delayedCall(120, () => {
      this.events.emit('hpChange', this.player.getHP(), this.player.getMaxHP());
      this.events.emit('scoreChange', 0);
      this.events.emit('multiplierChange', 1.0);
      this.events.emit('doubleScore', false);
    });

    // Start music
    soundSynth.playMusic(this.currentSkyBiome.musicKey);

    // Restore game state when PauseScene resumes us
    this.events.on('resume', () => {
      this.gameState = GameState.PLAYING;
    });

    // Launch HUD
    this.scene.launch('HUDScene');
    this.scene.bringToTop('HUDScene');
  }

  private getDensity(): number {
    return [0.55, 0.85, 1.2][this.difficulty] ?? 0.85;
  }

  /** Called from HUDScene pause button or ESC key */
  pauseGame(): void {
    if (this.gameState !== GameState.PLAYING) return;
    this.gameState = GameState.PAUSED;
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene');
  }

  update(_time: number, delta: number): void {
    // ESC key check
    if (Phaser.Input.Keyboard.JustDown(this.escKey) && this.gameState === GameState.PLAYING) {
      this.pauseGame();
      return;
    }

    if (this.gameState !== GameState.PLAYING) return;

    const scaledDelta = delta * this.time.timeScale;

    // Scroll
    this.scroll.update(scaledDelta);
    const scrollDelta = this.scroll.getDelta(scaledDelta);

    // Input
    this.inputMan.update(delta);

    // Player movement
    this.player.update(delta, this.inputMan.getTargetX(), this.gameWidth);

    // Parallax + ambient
    this.parallax.update(scrollDelta);
    this.ambient.setSpeed(this.scroll.getSpeed() / 480); // normalise to 0-1
    this.ambient.update(scaledDelta, scrollDelta);

    // Obstacles
    this.obstacles.setPlayerRef({ x: this.player.x, y: this.player.y });
    this.obstacles.update(scaledDelta, scrollDelta, this.scroll.getSpeed());

    // Power-ups
    this.powerUps.update(scaledDelta, scrollDelta);
    this.powerUps.checkCollection(this.player.x, this.player.y);

    // Collisions — pass ghost flag so obstacles aren't cleared when phasing
    if (this.player.getState() !== 'dead') {
      const isGhost = this.player.isGhost();
      const { hit, dmg } = this.obstacles.checkCollisions(
        this.player.x, this.player.y,
        this.player.getMaxHP(),
        isGhost,
      );
      if (hit && !isGhost) {
        this.player.takeDamage(dmg);
      }
    }

    // Score
    this.scoreMan.update(scaledDelta, scrollDelta);

    // Biome depth tracking
    this.depthInBiome += scrollDelta;
    const biomeDepth = this.inCave ? BIOME_DEPTH_CAVE : BIOME_DEPTH_SKY;
    if (this.depthInBiome >= biomeDepth && !this.transitioning) {
      this.triggerBiomeTransition();
    }

    // Speed lines at high velocity
    this.updateSpeedLines(this.scroll.getSpeed());

    // Biome label fade-out
    if (this.biomeLabelTimer > 0) {
      this.biomeLabelTimer -= delta;
      if (this.biomeLabelTimer <= 0) {
        this.tweens.add({ targets: this.biomeLabel, alpha: 0, duration: 600 });
      }
    }
  }

  private async triggerBiomeTransition(): Promise<void> {
    if (this.transitioning) return;
    this.transitioning = true;

    this.obstacles.pause();
    this.powerUps.pause();

    // ── Cinematic entry shake ─────────────────────────────────────────────────
    soundSynth.playBiomeTransition();
    this.cameras.main.shake(500, 0.022);

    // Determine next biome so we can theme the flash colour
    const nextBiome = !this.inCave ? this.currentCaveBiome : this.currentSkyBiome;
    const fc = nextBiome.accentColor;
    const fr = (fc >> 16) & 0xff;
    const fg = (fc >> 8)  & 0xff;
    const fb =  fc        & 0xff;

    // Coloured flash themed to the arriving biome
    this.cameras.main.flash(280, fr, fg, fb, false);
    await new Promise(r => this.time.delayedCall(220, r));

    // Brief zoom-out to give a "portal opening" feel, then snap back
    this.cameras.main.zoomTo(0.92, 350, 'Power2');
    await new Promise(r => this.time.delayedCall(380, r));
    this.cameras.main.zoomTo(1.00, 500, 'Back.easeOut');

    if (!this.inCave) {
      // Sky → Cave
      this.inCave = true;
      this.parallax.transition(this.currentCaveBiome, BIOME_TRANSITION_DURATION);
      this.obstacles.setBiome(this.currentCaveBiome);
      this.ambient.setBiome(this.currentCaveBiome);
      soundSynth.crossfadeTo(this.currentCaveBiome.musicKey, 800);

      // Mid-transition rumble
      await new Promise(r => this.time.delayedCall(BIOME_TRANSITION_DURATION * 0.5, r));
      this.cameras.main.shake(250, 0.012);
      await new Promise(r => this.time.delayedCall(BIOME_TRANSITION_DURATION * 0.5, r));

      this.showBiomeLabel(this.currentCaveBiome);
    } else {
      // Cave → Sky (cycle complete)
      this.inCave = false;
      this.cycleCount++;
      SaveManager.addCycle();
      this.scoreMan.addCycleBonus(this.cycleCount);
      soundSynth.playCycleComplete();
      this.showCycleComplete(this.cycleCount);

      const pair = getRandomBiomePair(this.lastSkyBiome, this.lastCaveBiome, this.cycleCount);
      this.currentSkyBiome = pair.sky;
      this.currentCaveBiome = pair.cave;
      this.lastSkyBiome = pair.sky.id;
      this.lastCaveBiome = pair.cave.id;

      this.parallax.transition(this.currentSkyBiome, BIOME_TRANSITION_DURATION);
      this.obstacles.setBiome(this.currentSkyBiome);
      this.ambient.setBiome(this.currentSkyBiome);
      soundSynth.crossfadeTo(this.currentSkyBiome.musicKey, 800);

      await new Promise(r => this.time.delayedCall(BIOME_TRANSITION_DURATION * 0.5, r));
      this.cameras.main.shake(200, 0.010);
      await new Promise(r => this.time.delayedCall(BIOME_TRANSITION_DURATION * 0.5, r));

      this.showBiomeLabel(this.currentSkyBiome);
    }

    this.depthInBiome = 0;
    this.obstacles.resume();
    this.powerUps.resume();
    this.transitioning = false;
  }

  private onPlayerDeath(): void {
    if (this.gameState === GameState.DEAD) return;
    this.gameState = GameState.DEAD;

    // Save score to both SaveManager (global best) and PlayerManager (per-player)
    this.scoreMan.save();
    PlayerManager.updateScore(this.scoreMan.getScore(), this.cycleCount);

    // Slow-mo death effect
    this.time.timeScale = DEATH_SLOWMO_SCALE;
    this.time.delayedCall(DEATH_SLOWMO_DURATION * DEATH_SLOWMO_SCALE, () => {
      this.time.timeScale = 1;
      this.showDeathScreen();
    });

    soundSynth.stopMusic();
    soundSynth.playDeath();
    this.obstacles.pause();
    this.powerUps.pause();
    this.cameras.main.shake(500, 0.02);
  }

  private showDeathScreen(): void {
    const currentPlayer = PlayerManager.getCurrent();
    this.scene.launch('DeathScene', {
      score:       this.scoreMan.getScore(),
      bestScore:   this.scoreMan.getBestScore(),
      isNewBest:   this.scoreMan.isNewBest,
      cycles:      this.cycleCount,
      playerName:  currentPlayer?.name ?? 'PILOT',
    });
    this.scene.bringToTop('DeathScene');
    this.scene.sleep('HUDScene');
  }

  private onPowerUpActivate(type: PowerUpType, duration: number): void {
    soundSynth.playPowerUp();
    this.events.emit('powerUpActivate', type, duration);

    switch (type) {
      case 'parachute': {
        // Slow scroll smoothly — capture speed BEFORE slowing so we restore correctly
        this.player.activateParachute(duration);
        const prePara = this.scroll.getSpeed();
        // Slow to ~32% — still clearly moving, not stopped
        this.scroll.setSpeed(Math.max(55, prePara * 0.32));
        this.time.delayedCall(duration, () => {
          // Restore to exactly what the speed was before the slow — natural ramp continues from there
          this.scroll.setSpeed(prePara);
        });
        break;
      }
      case 'glider':
        this.player.activateGlider(duration);
        break;
      case 'shield':
        this.player.activateShield();
        break;
      case 'ghost':
        this.player.activateGhost(duration);
        break;
      case 'slowtime':
        this.player.activateSlowTime(duration);
        this.time.timeScale = 0.45;
        this.tweens.add({
          targets: { val: 0.45 },
          val: 1,
          duration,
          onUpdate: (tw) => { this.time.timeScale = (tw.targets[0] as any).val; },
          onComplete: () => { this.time.timeScale = 1; },
        });
        break;
      // wings handled via onWings callback on PowerUpManager
      // double_score handled via onDoubleScore callback
    }
  }

  private showNearMiss(): void {
    this.nearMissText.setText('NEAR MISS!').setAlpha(1).setY(this.player.y - 55);
    this.tweens.killTweensOf(this.nearMissText);
    this.tweens.add({
      targets: this.nearMissText,
      y: this.nearMissText.y - 30,
      alpha: 0,
      duration: 900,
      ease: 'Power2',
    });
    this.cameras.main.flash(80, 200, 200, 255, false);
  }

  private showBiomeLabel(biome: BiomeConfig): void {
    this.biomeLabel.setText(biome.label)
      .setColor(biome.labelColor)
      .setAlpha(1);
    this.biomeLabelTimer = 2500;
  }

  private showCycleComplete(cycle: number): void {
    this.cycleText
      .setText(`CYCLE ${cycle}\nCOMPLETE\n+${500 * cycle}`)
      .setAlpha(1)
      .setScale(0.5);
    this.tweens.add({
      targets: this.cycleText,
      scaleX: 1, scaleY: 1, alpha: 0,
      duration: 2000,
      ease: 'Power2',
    });
  }

  private updateSpeedLines(speed: number): void {
    const threshold = 400;
    const targetAlpha = speed > threshold ? Math.min(0.5, (speed - threshold) / 400) : 0;
    this.speedLinesAlpha += (targetAlpha - this.speedLinesAlpha) * 0.05;
    this.speedLines.setAlpha(this.speedLinesAlpha);
    if (this.speedLinesAlpha < 0.01) return;

    const g = this.speedLines;
    g.clear();
    g.lineStyle(1, 0xffffff, 0.55);
    const w = this.gameWidth;
    for (let i = 0; i < 22; i++) {
      const x = (i * 43 + this.time.now * 0.08) % w;
      const len = 18 + Math.random() * 36;
      g.lineBetween(x, 0, x + 2, len);
    }
  }

  // ── Public API (called by DeathScene) ────────────────────────────────────────
  restartGame(): void {
    this.gameState = GameState.PLAYING;
    this.depthInBiome = 0;
    this.cycleCount = 0;
    this.inCave = false;
    this.transitioning = false;
    this.time.timeScale = 1;

    this.scroll.reset();
    this.scoreMan.reset();

    const pair = getRandomBiomePair('', '', 0);
    this.currentSkyBiome = pair.sky;
    this.currentCaveBiome = pair.cave;
    this.lastSkyBiome = pair.sky.id;
    this.lastCaveBiome = pair.cave.id;

    this.player.reset(this.difficulty);
    this.player.setX(this.gameWidth / 2);

    this.parallax.cleanup();
    this.parallax.init(this.currentSkyBiome);

    this.ambient.reset(this.gameWidth);

    this.obstacles.setBiome(this.currentSkyBiome);
    this.obstacles.resume();

    this.powerUps.setMaxHp(this.player.getMaxHP());
    this.powerUps.reset();
    this.powerUps.resume();

    this.inputMan.setTargetX(0.5);
    soundSynth.playMusic(this.currentSkyBiome.musicKey);
    this.showBiomeLabel(this.currentSkyBiome);

    this.events.emit('hpChange', this.player.getHP(), this.player.getMaxHP());
    this.events.emit('scoreChange', 0);
    this.events.emit('multiplierChange', 1.0);
    this.events.emit('powerUpExpire');
    this.events.emit('doubleScore', false);
  }

  shutdown(): void {
    // Remove scene-level event listeners to prevent leaks across restarts
    this.events.off('resume');

    this.inputMan?.destroy();
    this.parallax?.cleanup();
    this.ambient?.cleanup();
    this.obstacles?.clearAll();
    this.powerUps?.clearAll();
    soundSynth.stopMusic();
  }
}
