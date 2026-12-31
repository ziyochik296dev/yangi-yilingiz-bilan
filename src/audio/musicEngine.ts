class MusicEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private playing = false;
  private pausedByVisibility = false;
  private step = 0;
  private nextNoteTime = 0;
  private lookaheadTimer: number | null = null;

  private readonly melody = [
    659, 659, 659, 0, 659, 659, 659, 0,
    659, 784, 523, 587, 659, 0, 0, 0,
    698, 698, 698, 698, 698, 659, 659, 659,
    659, 587, 587, 659, 587, 0, 784, 0,
    659, 659, 659, 0, 659, 659, 659, 0,
    659, 784, 523, 587, 659, 0, 0, 0,
    698, 698, 698, 698, 698, 659, 659, 659,
    784, 784, 698, 587, 523, 0, 0, 0,
  ];

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.pausedByVisibility = true;
    } else {
      this.pausedByVisibility = false;
      if (this.ctx && this.playing) {
        this.nextNoteTime = this.ctx.currentTime + 0.08;
      }
    }
  };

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
  }

  public startMusic(): void {
    if (this.playing) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.playing = true;
    this.nextNoteTime = ctx.currentTime + 0.1;
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.lookaheadTimer = window.setInterval(() => {
      if (!this.playing || !this.ctx) return;
      if (this.pausedByVisibility) {
        this.nextNoteTime = this.ctx.currentTime + 0.1;
        return;
      }
      const scheduleAhead = 0.2;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        const freq = this.melody[this.step % this.melody.length];
        this.step++;
        if (!this.muted && freq > 0) {
          this.scheduleBellNote(freq, this.nextNoteTime, 0.24, 0.036);
        }
        this.nextNoteTime += 0.25;
      }
    }, 80);
  }

  public stopMusic(): void {
    this.playing = false;
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.lookaheadTimer !== null) {
      clearInterval(this.lookaheadTimer);
      this.lookaheadTimer = null;
    }
  }

  private scheduleBellNote(freq: number, startTime: number, dur: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }
}

export const musicEngine = new MusicEngine();
