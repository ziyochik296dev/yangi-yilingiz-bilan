class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private windNode: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private lastStepTime = 0;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(m ? 0 : 0.0, this.ctx.currentTime, 0.15);
    }
  }

  public setStormWind(active: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (!this.windNode && active) {
      const bufSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.6;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.windNode = src;
      this.windGain = gain;
    }

    if (this.windGain) {
      const target = active && !this.muted ? 0.065 : 0;
      this.windGain.gain.setTargetAtTime(target, ctx.currentTime, 0.45);
    }
  }

  public playTone(
    freq: number,
    duration = 0.15,
    type: OscillatorType = 'triangle',
    vol = 0.06,
    delay = 0,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playSnowStep(sprinting = false): void {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastStepTime < (sprinting ? 230 : 340)) return;
    this.lastStepTime = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const len = Math.floor(ctx.sampleRate * 0.075);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950 + Math.random() * 350;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.value = sprinting ? 0.065 : 0.04;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public playWoodStep(): void {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastStepTime < 310) return;
    this.lastStepTime = now;
    this.playTone(125 + Math.random() * 30, 0.065, 'sine', 0.045);
  }

  public playPaperRustle(): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public playGiftPlaced(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, 0.22, 'triangle', 0.075, i * 0.07));
  }

  public playWrongGift(): void {
    this.playTone(230, 0.18, 'sawtooth', 0.055, 0);
    this.playTone(185, 0.24, 'sawtooth', 0.055, 0.14);
  }

  public playCollectGift(): void {
    [659, 880, 1175].forEach((f, i) => this.playTone(f, 0.18, 'triangle', 0.06, i * 0.06));
  }

  public playSnowballThrow(): void {
    this.playTone(320, 0.09, 'sine', 0.045, 0);
  }

  public playJump(): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playSnowballHit(): void {
    this.playTone(220, 0.11, 'square', 0.04, 0);
    this.playTone(540, 0.14, 'triangle', 0.05, 0.05);
  }

  public playCookieEat(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, 0.16, 'triangle', 0.07, i * 0.06));
  }

  public playSleighBells(): void {
    [1318, 1568, 1760].forEach((f, i) => this.playTone(f, 0.12, 'sine', 0.032, i * 0.04));
  }

  public playWakeAlert(): void {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.36);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playMorningReveal(): void {
    // Dawn bell chime + soft surprised chord
    [392, 494, 587, 784].forEach((f, i) => this.playTone(f, 0.65, 'triangle', 0.065, i * 0.12));
  }

  public playVictory(): void {
    const seq = [523, 659, 784, 1046, 784, 1046, 1318];
    seq.forEach((f, i) => this.playTone(f, 0.34, 'triangle', 0.075, i * 0.11));
  }

  public playHonk(): void {
    this.playTone(260, 0.18, 'sawtooth', 0.025, 0);
    this.playTone(320, 0.18, 'sawtooth', 0.025, 0);
  }

  public dispose(): void {
    try {
      this.windNode?.stop();
    } catch {
      // ignore
    }
    this.windNode = null;
    this.windGain = null;
  }
}

export const soundEngine = new SoundEngine();
