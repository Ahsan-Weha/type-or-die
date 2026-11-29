"use client";

// Lightweight synthesized audio (Web Audio API). No audio files to download,
// zero dependencies, and works offline. The AudioContext is created lazily on
// the first user gesture to satisfy browser autoplay policies.

export type SfxName =
  | "type"
  | "mistake"
  | "kill"
  | "crit"
  | "hit"
  | "shield"
  | "powerup"
  | "levelup"
  | "boss"
  | "bossHit"
  | "bossDefeat"
  | "gameover"
  | "victory"
  | "countdown"
  | "go"
  | "click"
  | "bawk"
  | "groan"
  | "combo"
  | "tick"
  | "banner"
  | "pause";

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private soundOn = true;
  private musicOn = true;
  private volume = 0.7;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;
  private intensity = 0;
  private musicWanted = false;
  private lastType = 0;

  configure(opts: { sound: boolean; music: boolean; volume: number }) {
    this.soundOn = opts.sound;
    this.musicOn = opts.music;
    this.volume = opts.volume;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    if (this.sfxBus && this.ctx) this.sfxBus.gain.setTargetAtTime(this.soundOn ? 1 : 0, this.ctx.currentTime, 0.02);
    if (this.musicBus && this.ctx) this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.32 : 0, this.ctx.currentTime, 0.1);
    if (this.musicWanted && this.musicOn) this.startMusic();
    if (!this.musicOn) this.stopScheduler();
  }

  /** Call from a user gesture (click / keydown). Safe to call many times. */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.soundOn ? 1 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.32 : 0;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private tone(
    freq: number,
    dur: number,
    o: { type?: OscillatorType; vol?: number; slide?: number; delay?: number; attack?: number; bus?: GainNode | null } = {},
  ) {
    const ctx = this.ctx;
    const bus = o.bus ?? this.sfxBus;
    if (!ctx || !bus) return;
    const t = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? "square";
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    const vol = o.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseHit(dur: number, o: { vol?: number; freq?: number; type?: BiquadFilterType; delay?: number; bus?: GainNode | null; q?: number } = {}) {
    const ctx = this.ctx;
    const bus = o.bus ?? this.sfxBus;
    if (!ctx || !bus || !this.noise) return;
    const t = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? "lowpass";
    f.frequency.value = o.freq ?? 1200;
    f.Q.value = o.q ?? 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol ?? 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  play(name: SfxName, arg = 0) {
    if (!this.ctx || !this.soundOn) return;
    switch (name) {
      case "type": {
        const now = performance.now();
        if (now - this.lastType < 18) return;
        this.lastType = now;
        this.tone(700 + Math.random() * 260 + Math.min(arg, 30) * 12, 0.045, { type: "square", vol: 0.05 });
        this.noiseHit(0.025, { vol: 0.06, freq: 4000, type: "highpass" });
        break;
      }
      case "mistake":
        this.tone(140, 0.16, { type: "sawtooth", vol: 0.12, slide: 90 });
        this.tone(147, 0.16, { type: "square", vol: 0.06, slide: 95 });
        break;
      case "kill":
        this.noiseHit(0.18, { vol: 0.28, freq: 1800 });
        this.tone(520, 0.14, { type: "triangle", vol: 0.18, slide: 120 });
        this.tone(1040, 0.08, { type: "square", vol: 0.05, delay: 0.02 });
        break;
      case "crit":
        this.noiseHit(0.3, { vol: 0.35, freq: 2400 });
        this.tone(660, 0.2, { type: "square", vol: 0.12, slide: 1320 });
        this.tone(1320, 0.25, { type: "triangle", vol: 0.12, delay: 0.06 });
        this.tone(1980, 0.25, { type: "sine", vol: 0.08, delay: 0.1 });
        break;
      case "hit":
        this.tone(160, 0.3, { type: "sine", vol: 0.45, slide: 45 });
        this.noiseHit(0.25, { vol: 0.35, freq: 600 });
        break;
      case "shield":
        this.tone(880, 0.2, { type: "triangle", vol: 0.15, slide: 1760 });
        this.noiseHit(0.15, { vol: 0.15, freq: 5000, type: "highpass" });
        break;
      case "powerup":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, { type: "square", vol: 0.09, delay: i * 0.06 }));
        break;
      case "levelup":
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.16, { type: "triangle", vol: 0.14, delay: i * 0.08 }));
        break;
      case "combo":
        [784, 988, 1175].forEach((f, i) => this.tone(f, 0.1, { type: "square", vol: 0.07, delay: i * 0.05 }));
        break;
      case "boss":
        for (let i = 0; i < 3; i++) this.tone(220, 0.35, { type: "sawtooth", vol: 0.14, slide: 110, delay: i * 0.4 });
        this.tone(55, 1.2, { type: "sine", vol: 0.4, slide: 40 });
        break;
      case "bossHit":
        this.tone(110, 0.4, { type: "sawtooth", vol: 0.18, slide: 50 });
        this.noiseHit(0.35, { vol: 0.35, freq: 900 });
        break;
      case "bossDefeat":
        this.noiseHit(1.2, { vol: 0.5, freq: 700 });
        this.tone(80, 1.2, { type: "sine", vol: 0.5, slide: 30 });
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.25, { type: "square", vol: 0.1, delay: 0.5 + i * 0.1 }));
        break;
      case "gameover":
        // sad trombone: wah wah wah waaah
        [311, 294, 277].forEach((f, i) => this.tone(f, 0.38, { type: "sawtooth", vol: 0.13, delay: i * 0.42, slide: f * 0.97 }));
        this.tone(262, 1.1, { type: "sawtooth", vol: 0.13, delay: 1.26, slide: 240 });
        break;
      case "victory":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
          this.tone(f, 0.18, { type: i % 2 ? "triangle" : "square", vol: 0.12, delay: i * 0.11 }),
        );
        break;
      case "countdown":
        this.tone(440, 0.15, { type: "square", vol: 0.12 });
        break;
      case "go":
        this.tone(880, 0.35, { type: "square", vol: 0.14 });
        this.tone(1320, 0.35, { type: "triangle", vol: 0.08 });
        break;
      case "tick":
        this.tone(1200, 0.06, { type: "square", vol: 0.08 });
        break;
      case "click":
        this.tone(900, 0.04, { type: "triangle", vol: 0.1 });
        break;
      case "pause":
        this.tone(600, 0.1, { type: "triangle", vol: 0.1, slide: 300 });
        break;
      case "banner":
        this.tone(660, 0.12, { type: "triangle", vol: 0.1 });
        this.tone(990, 0.16, { type: "triangle", vol: 0.1, delay: 0.1 });
        break;
      case "bawk": {
        // frequency-modulated squawk
        const ctx = this.ctx;
        if (!ctx || !this.sfxBus) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(900, t);
        osc.frequency.exponentialRampToValueAtTime(1500, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(700, t + 0.2);
        lfo.frequency.value = 40;
        lg.gain.value = 180;
        lfo.connect(lg).connect(osc.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(g).connect(this.sfxBus);
        osc.start(t);
        lfo.start(t);
        osc.stop(t + 0.25);
        lfo.stop(t + 0.25);
        break;
      }
      case "groan":
        this.tone(110, 0.6, { type: "sawtooth", vol: 0.06, slide: 70, attack: 0.1 });
        this.tone(116, 0.6, { type: "sawtooth", vol: 0.04, slide: 74, attack: 0.1 });
        break;
    }
  }

  // ───────────────────────────── Music ─────────────────────────────

  setIntensity(level: number) {
    this.intensity = Math.max(0, Math.min(3, Math.floor((level - 1) / 2)));
  }

  startMusic() {
    this.musicWanted = true;
    if (!this.ctx || !this.musicOn || this.musicTimer) return;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    this.musicWanted = false;
    this.stopScheduler();
  }

  private stopScheduler() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const bpm = 124 + this.intensity * 6;
    const stepDur = 60 / bpm / 4; // 16th notes
    // A minor: Am - F - C - G
    const roots = [110, 87.31, 130.81, 98];
    while (this.nextNoteTime < ctx.currentTime + 0.12) {
      const step = this.musicStep % 64;
      const bar = Math.floor(step / 16);
      const s16 = step % 16;
      const t = this.nextNoteTime;
      const delay = Math.max(0, t - ctx.currentTime);
      const root = roots[bar];
      // bass on 8ths with octave bounce
      if (s16 % 2 === 0) {
        const f = s16 % 4 === 2 ? root * 2 : root;
        this.tone(f, stepDur * 1.8, { type: "sawtooth", vol: 0.09, delay, bus: this.musicBus });
      }
      // kick
      if (s16 % 4 === 0) this.tone(120, 0.18, { type: "sine", vol: 0.35, slide: 40, delay, bus: this.musicBus });
      // snare
      if (s16 === 4 || s16 === 12) this.noiseHit(0.12, { vol: 0.12, freq: 1800, type: "bandpass", delay, bus: this.musicBus });
      // hats
      if (s16 % 2 === 1 || (this.intensity >= 2 && s16 % 1 === 0)) {
        this.noiseHit(0.03, { vol: 0.05, freq: 7000, type: "highpass", delay, bus: this.musicBus });
      }
      // arpeggio lead once things heat up
      if (this.intensity >= 1 && s16 % 2 === 0) {
        const arp = [1, 1.5, 2, 1.5, 2.5, 2, 1.5, 3][(s16 / 2) % 8];
        this.tone(root * 4 * arp * 0.5, stepDur * 0.9, { type: "square", vol: 0.025, delay, bus: this.musicBus });
      }
      this.nextNoteTime += stepDur;
      this.musicStep++;
    }
  }
}

export const audio = new AudioEngine();
