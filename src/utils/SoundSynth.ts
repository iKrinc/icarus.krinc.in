// Procedural 8-bit / chiptune sound synthesis using Web Audio API
// No external audio files required

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private sfxGain!: GainNode;
  private musicGain!: GainNode;
  private musicNodes: AudioNode[] = [];
  private musicPlaying = false;
  private musicStopFn: (() => void) | null = null;

  private sfxVol = 0.8;
  private musicVol = 0.5;

  init() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol;
      this.musicGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn('Web Audio not supported');
    }
  }

  resume() { this.ctx?.resume(); }

  private osc(freq: number, type: OscillatorType, start: number, end: number,
    gain: number, gainEnd = 0, detune = 0): void {
    if (!this.ctx) return;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, start);
    g.gain.linearRampToValueAtTime(gainEnd, end);
    g.connect(this.sfxGain);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    o.connect(g);
    o.start(start);
    o.stop(end);
  }

  private noise(duration: number, gain = 0.3): void {
    if (!this.ctx) return;
    const bufSize = this.ctx.sampleRate * duration;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  playNearMiss(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.osc(800, 'square', t, t + 0.05, 0.15, 0, 0);
    this.osc(1200, 'square', t + 0.04, t + 0.09, 0.1, 0, 0);
  }

  playHit(): void {
    if (!this.ctx) return;
    this.noise(0.18, 0.5);
    const t = this.ctx.currentTime;
    this.osc(120, 'sawtooth', t, t + 0.15, 0.3, 0);
  }

  playDeath(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [440, 370, 294, 220, 165, 110];
    notes.forEach((freq, i) => {
      this.osc(freq, 'square', t + i * 0.12, t + i * 0.12 + 0.14, 0.25, 0);
    });
    this.noise(0.4, 0.3);
  }

  playPowerUp(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [261, 330, 392, 523];
    notes.forEach((freq, i) => {
      this.osc(freq, 'square', t + i * 0.07, t + i * 0.07 + 0.1, 0.2, 0);
    });
  }

  playCycleComplete(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const chord = [262, 330, 392, 523, 659];
    chord.forEach((freq, i) => {
      this.osc(freq, 'square', t + i * 0.05, t + 0.6, 0.15, 0);
    });
  }

  playMenuSelect(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.osc(440, 'square', t, t + 0.06, 0.2, 0);
    this.osc(660, 'square', t + 0.05, t + 0.1, 0.15, 0);
  }

  playBiomeTransition(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Sweep from low to high
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(80, t);
    o.frequency.linearRampToValueAtTime(2000, t + 0.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.1, t);
    g.gain.linearRampToValueAtTime(0, t + 0.8);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.8);
  }

  // ── Procedural chiptune music ──────────────────────────────────────────────

  private MELODIES: Record<string, number[][]> = {
    music_sky_morning: [
      [262,330,392,523,440,392,330,262],
      [294,370,440,587,523,440,370,294],
    ],
    music_sky_night: [
      [220,277,330,415,370,330,277,220],
      [196,247,294,370,330,294,247,196],
    ],
    music_sky_hell: [
      [175,220,262,175,233,220,196,175],
      [147,175,220,147,196,175,165,147],
    ],
    music_sky_evening: [
      [196,247,330,392,349,330,247,196],
      [220,277,370,440,392,370,277,220],
    ],
    music_sky_angel: [
      [523,659,784,1047,932,784,659,523],
      [587,740,880,1175,1047,880,740,587],
    ],
    music_cave_dark: [
      [110,131,147,165,147,131,110,98],
      [98,117,131,147,131,117,98,87],
    ],
    music_cave_crystal: [
      [330,415,494,622,554,494,415,330],
      [294,370,440,554,494,440,370,294],
    ],
    music_cave_sharp: [
      [175,196,220,233,220,196,175,165],
      [165,185,208,220,208,185,165,147],
    ],
    music_cave_horror: [
      [110,104,98,87,82,77,73,69],
      [98,92,87,82,77,73,69,65],
    ],
    music_cave_neon: [
      [440,554,659,880,784,659,554,440],
      [494,622,740,988,880,740,622,494],
    ],
  };

  playMusic(key: string): void {
    this.stopMusic();
    if (!this.ctx) return;
    const melody = this.MELODIES[key] ?? this.MELODIES['music_sky_morning'];
    let running = true;

    const loop = async () => {
      while (running) {
        for (const phrase of melody) {
          if (!running) break;
          for (let i = 0; i < phrase.length; i++) {
            if (!this.ctx || !running) break;
            const t = this.ctx.currentTime;
            const freq = phrase[i];
            const o = this.ctx.createOscillator();
            o.type = 'square';
            o.frequency.value = freq;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.08, t);
            g.gain.linearRampToValueAtTime(0, t + 0.18);
            o.connect(g);
            g.connect(this.musicGain);
            o.start(t);
            o.stop(t + 0.2);
            await new Promise(r => setTimeout(r, 200));
          }
        }
      }
    };

    this.musicStopFn = () => { running = false; };
    this.musicPlaying = true;
    loop();
  }

  /** Smooth crossfade to a new music track over `ms` milliseconds. */
  crossfadeTo(key: string, ms = 1200): void {
    if (!this.ctx) { this.playMusic(key); return; }

    const halfMs = ms / 2;
    const ctx    = this.ctx;
    const mgain  = this.musicGain;
    const vol    = this.musicVol;

    // Fade OUT current music
    mgain.gain.setValueAtTime(mgain.gain.value, ctx.currentTime);
    mgain.gain.linearRampToValueAtTime(0, ctx.currentTime + halfMs / 1000);

    // After fade-out: swap track, fade IN
    setTimeout(() => {
      this.stopMusic();
      if (!this.ctx) return;
      mgain.gain.setValueAtTime(0, ctx.currentTime);
      this.playMusic(key);
      mgain.gain.linearRampToValueAtTime(vol, ctx.currentTime + halfMs / 1000);
    }, halfMs);
  }

  stopMusic(): void {
    this.musicStopFn?.();
    this.musicStopFn = null;
    this.musicPlaying = false;
  }

  setMusicVol(v: number): void {
    this.musicVol = v;
    if (this.musicGain) this.musicGain.gain.value = v;
  }

  setSfxVol(v: number): void {
    this.sfxVol = v;
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }
}

export const soundSynth = new SoundSynth();
