import {
  BASE_SCROLL_SPEED, MAX_SCROLL_SPEED,
  SPEED_RAMP_AMOUNT, SPEED_RAMP_INTERVAL,
} from '../constants';

export class ScrollManager {
  private speed = BASE_SCROLL_SPEED;
  private rampTimer = 0;
  private paused = false;
  private totalDistance = 0;

  reset(): void {
    this.speed = BASE_SCROLL_SPEED;
    this.rampTimer = 0;
    this.totalDistance = 0;
    this.paused = false;
  }

  pause(): void { this.paused = true; }
  resume(): void { this.paused = false; }

  update(delta: number): void {
    if (this.paused) return;
    this.rampTimer += delta;
    if (this.rampTimer >= SPEED_RAMP_INTERVAL) {
      this.rampTimer = 0;
      this.speed = Math.min(this.speed + SPEED_RAMP_AMOUNT, MAX_SCROLL_SPEED);
    }
    this.totalDistance += (this.speed * delta) / 1000;
  }

  /** How many px to move world objects this frame */
  getDelta(delta: number): number {
    if (this.paused) return 0;
    return (this.speed * delta) / 1000;
  }

  getSpeed(): number { return this.speed; }
  getScore(): number { return Math.floor(this.totalDistance); }
  setSpeed(s: number): void { this.speed = Math.min(s, MAX_SCROLL_SPEED); }
}
