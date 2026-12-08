import type { GameState, HudSnapshot, GameStats } from './types';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicOn = false;

  ensure() {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.22;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.master);
    return this.ctx;
  }

  resume() {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') void ctx.resume();
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
    const ctx = this.ensure();
    if (!this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, filterFreq: number, delay = 0, sweepTo?: number) {
    const ctx = this.ensure();
    if (!this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo !== undefined) filt.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  slash() {
    this.noise(0.14, 0.5, 2400, 0, 500);
    this.tone(700, 0.08, 'square', 0.12, 220);
  }

  slashHit() {
    this.noise(0.1, 0.55, 1500, 0, 300);
    this.tone(180, 0.12, 'square', 0.3, 60);
    this.tone(1200, 0.06, 'sawtooth', 0.15, 400);
  }

  laser() {
    this.tone(880, 0.18, 'sawtooth', 0.18, 140);
  }

  deflect() {
    this.tone(1900, 0.22, 'sine', 0.3, 2600);
    this.tone(2600, 0.14, 'triangle', 0.2, 3400);
    this.noise(0.08, 0.25, 5000);
  }

  dash() {
    this.noise(0.22, 0.4, 700, 0, 3200);
  }

  jump() {
    this.tone(320, 0.14, 'square', 0.14, 640);
  }

  doubleJump() {
    this.tone(520, 0.16, 'triangle', 0.2, 1040);
    this.noise(0.1, 0.15, 3000);
  }

  chip() {
    this.tone(880, 0.1, 'sine', 0.25);
    this.tone(1320, 0.14, 'sine', 0.25, undefined, 0.08);
    this.tone(1760, 0.2, 'sine', 0.22, undefined, 0.16);
  }

  heal() {
    this.tone(440, 0.2, 'sine', 0.25, 880);
    this.tone(660, 0.24, 'triangle', 0.18, 1320, 0.06);
  }

  hurt() {
    this.tone(160, 0.25, 'sawtooth', 0.3, 55);
    this.noise(0.15, 0.3, 400);
  }

  parryReady() {
    this.tone(990, 0.09, 'square', 0.1);
  }

  ult() {
    this.tone(110, 1.2, 'sawtooth', 0.35, 55);
    this.noise(0.8, 0.35, 300, 0, 4000);
    this.tone(440, 0.5, 'sine', 0.2, 1760, 0.15);
  }

  bossSlam() {
    this.tone(70, 0.4, 'square', 0.4, 30);
    this.noise(0.35, 0.5, 200, 0, 60);
  }

  gameOver() {
    this.tone(300, 0.5, 'sawtooth', 0.3, 60);
    this.tone(200, 0.8, 'sawtooth', 0.25, 40, 0.3);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.25, undefined, i * 0.14));
  }

  startMusic() {
    const ctx = this.ensure();
    if (this.musicOn) return;
    this.musicOn = true;
    this.resume();
    const bpm = 140;
    const stepDur = (60 / bpm) / 4;
    const bassLine = [55, 55, 55, 55, 58.27, 58.27, 49, 49];
    const kotoScale = [311.1, 349.2, 466.2, 523.3, 587.3, 698.5, 933.2];
    let bar = 0;

    const tick = () => {
      if (!this.ctx || !this.musicGain || !this.musicOn) return;
      const t = this.ctx.currentTime;
      const step = this.musicStep % 16;
      const g = this.musicGain;

      if (step % 4 === 0) {
        const f = bassLine[Math.floor(step / 4) % 8] * (bar % 4 === 3 ? 0.75 : 1);
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 2, t);
        osc.frequency.exponentialRampToValueAtTime(f, t + 0.06);
        og.gain.setValueAtTime(0.5, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 3.6);
        osc.connect(og); og.connect(g);
        osc.start(t); osc.stop(t + stepDur * 4);
      }

      if (step === 4 || step === 12) {
        const len = Math.floor(this.ctx.sampleRate * 0.12);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'highpass';
        filt.frequency.value = 6000;
        const ng = this.ctx.createGain();
        ng.gain.value = 0.3;
        src.connect(filt); filt.connect(ng); ng.connect(g);
        src.start(t);
      }

      if (step === 0 || step === 10) {
        const len = Math.floor(this.ctx.sampleRate * 0.1);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 300;
        const ng = this.ctx.createGain();
        ng.gain.value = 0.7;
        src.connect(filt); filt.connect(ng); ng.connect(g);
        src.start(t);
      }

      if (step % 2 === 0 && Math.random() < 0.65) {
        const f = kotoScale[Math.floor(Math.random() * kotoScale.length)] * (Math.random() < 0.2 ? 2 : 1);
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        og.gain.setValueAtTime(0.16, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 1.8);
        osc.connect(og); og.connect(g);
        osc.start(t); osc.stop(t + stepDur * 2);
      }

      this.musicStep++;
      if (this.musicStep % 64 === 0) bar++;
      this.musicTimer = window.setTimeout(tick, stepDur * 1000);
    };
    tick();
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  setMuted(m: boolean) {
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
  }
}
