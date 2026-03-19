import { SAVE_KEYS, ControlScheme, Difficulty } from '../constants';

export class SaveManager {
  static getBestScore(): number {
    return parseInt(localStorage.getItem(SAVE_KEYS.BEST_SCORE) ?? '0', 10);
  }
  static setBestScore(score: number): void {
    localStorage.setItem(SAVE_KEYS.BEST_SCORE, String(score));
  }
  static getTotalCycles(): number {
    return parseInt(localStorage.getItem(SAVE_KEYS.TOTAL_CYCLES) ?? '0', 10);
  }
  static addCycle(): void {
    localStorage.setItem(SAVE_KEYS.TOTAL_CYCLES, String(this.getTotalCycles() + 1));
  }
  static getControlScheme(): ControlScheme {
    const saved = localStorage.getItem(SAVE_KEYS.CONTROL_SCHEME);
    if (saved !== null) return parseInt(saved, 10) as ControlScheme;
    // First run: DRAG for everyone — touch follows finger, desktop follows mouse/keyboard
    const scheme = ControlScheme.DRAG;
    localStorage.setItem(SAVE_KEYS.CONTROL_SCHEME, String(scheme));
    return scheme;
  }
  static setControlScheme(s: ControlScheme): void {
    localStorage.setItem(SAVE_KEYS.CONTROL_SCHEME, String(s));
  }
  static getDifficulty(): Difficulty {
    return parseInt(localStorage.getItem(SAVE_KEYS.DIFFICULTY) ?? '1', 10) as Difficulty;
  }
  static setDifficulty(d: Difficulty): void {
    localStorage.setItem(SAVE_KEYS.DIFFICULTY, String(d));
  }
  static getSfxVol(): number {
    return parseFloat(localStorage.getItem(SAVE_KEYS.SFX_VOL) ?? '0.8');
  }
  static setSfxVol(v: number): void {
    localStorage.setItem(SAVE_KEYS.SFX_VOL, String(v));
  }
  static getMusicVol(): number {
    return parseFloat(localStorage.getItem(SAVE_KEYS.MUSIC_VOL) ?? '0.5');
  }
  static setMusicVol(v: number): void {
    localStorage.setItem(SAVE_KEYS.MUSIC_VOL, String(v));
  }
  static isPremium(): boolean {
    return localStorage.getItem(SAVE_KEYS.PREMIUM) === '1';
  }
}
