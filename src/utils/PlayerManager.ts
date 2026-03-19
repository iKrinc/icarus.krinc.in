import { SAVE_KEYS } from '../constants';

export interface PlayerData {
  id: string;
  name: string;
  bestScore: number;
  totalGames: number;
  totalCycles: number;
  createdAt: number;
  lastPlayedAt: number;
}

export class PlayerManager {
  static getAll(): PlayerData[] {
    try {
      const raw = localStorage.getItem(SAVE_KEYS.PLAYERS);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  static save(players: PlayerData[]): void {
    localStorage.setItem(SAVE_KEYS.PLAYERS, JSON.stringify(players));
  }

  static getCurrent(): PlayerData | null {
    const id = localStorage.getItem(SAVE_KEYS.CURRENT_PLAYER);
    if (!id) return null;
    return this.getAll().find(p => p.id === id) ?? null;
  }

  static setCurrent(id: string): void {
    localStorage.setItem(SAVE_KEYS.CURRENT_PLAYER, id);
  }

  static create(name: string): PlayerData {
    const p: PlayerData = {
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().toUpperCase().slice(0, 12) || 'PILOT',
      bestScore: 0,
      totalGames: 0,
      totalCycles: 0,
      createdAt: Date.now(),
      lastPlayedAt: Date.now(),
    };
    const all = this.getAll();
    all.push(p);
    this.save(all);
    this.setCurrent(p.id);
    return p;
  }

  static updateScore(score: number, cycles: number): void {
    const id = localStorage.getItem(SAVE_KEYS.CURRENT_PLAYER);
    if (!id) return;
    const all = this.getAll();
    const idx = all.findIndex(p => p.id === id);
    if (idx < 0) return;
    const p = all[idx];
    p.totalGames++;
    p.totalCycles += cycles;
    p.lastPlayedAt = Date.now();
    if (score > p.bestScore) p.bestScore = score;
    all[idx] = p;
    this.save(all);
  }

  static getBestScore(): number {
    return this.getCurrent()?.bestScore ?? 0;
  }

  static delete(id: string): void {
    const all = this.getAll().filter(p => p.id !== id);
    this.save(all);
    if (localStorage.getItem(SAVE_KEYS.CURRENT_PLAYER) === id) {
      localStorage.removeItem(SAVE_KEYS.CURRENT_PLAYER);
    }
  }
}
