import {
  NEAR_MISS_MULTIPLIER_STEP, MAX_MULTIPLIER,
  MULTIPLIER_DECAY_TIME, CYCLE_SCORE_BONUS,
} from '../constants';
import { SaveManager } from '../utils/SaveManager';

export class ScoreManager {
  private score = 0;
  private multiplier = 1.0;
  private nearMissCount = 0;
  private decayTimer = 0;
  private bestScore = 0;
  isNewBest = false;
  onMultiplierChange?: (m: number) => void;
  onNearMiss?: () => void;
  onScoreChange?: (s: number) => void;

  init(): void {
    this.bestScore = SaveManager.getBestScore();
    this.reset();
  }

  reset(): void {
    this.score = 0;
    this.multiplier = 1.0;
    this.nearMissCount = 0;
    this.decayTimer = 0;
    this.isNewBest = false;
  }

  update(delta: number, distanceDelta: number): void {
    // Add distance-based score
    const gained = distanceDelta * this.multiplier;
    this.score += gained;
    this.onScoreChange?.(this.score);

    // Decay multiplier if no near-miss
    if (this.multiplier > 1.0) {
      this.decayTimer += delta;
      if (this.decayTimer >= MULTIPLIER_DECAY_TIME) {
        this.multiplier = Math.max(1.0, this.multiplier - NEAR_MISS_MULTIPLIER_STEP);
        this.decayTimer = 0;
        this.onMultiplierChange?.(this.multiplier);
      }
    }
  }

  registerNearMiss(): void {
    this.nearMissCount++;
    this.decayTimer = 0;
    this.multiplier = Math.min(MAX_MULTIPLIER, this.multiplier + NEAR_MISS_MULTIPLIER_STEP);
    this.onMultiplierChange?.(this.multiplier);
    this.onNearMiss?.();
  }

  addCycleBonus(cycleNum: number): void {
    const bonus = CYCLE_SCORE_BONUS * cycleNum;
    this.score += bonus;
    this.onScoreChange?.(this.score);
  }

  getScore(): number { return Math.floor(this.score); }
  getMultiplier(): number { return this.multiplier; }
  getBestScore(): number { return this.bestScore; }

  save(): boolean {
    const s = this.getScore();
    if (s > this.bestScore) {
      this.bestScore = s;
      SaveManager.setBestScore(s);
      this.isNewBest = true;
      return true;
    }
    return false;
  }
}
