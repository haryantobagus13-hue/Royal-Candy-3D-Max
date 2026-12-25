// 100% Procedural Web Audio API synthesizer for Aurea 3D

const PENTATONIC_RATIOS = [
  1, 9 / 8, 5 / 4, 3 / 2, 5 / 3,
  2, 9 / 4, 5 / 2, 3, 10 / 3,
  4, 9 / 2,
];

class AureaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playClick() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playPlace(isPerfect: boolean, combo: number, cutRatio: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = 220; // Warm A3
    const idx = Math.min(Math.max(combo, 0), PENTATONIC_RATIOS.length - 1);
    const freq = baseFreq * PENTATONIC_RATIOS[idx];

    // Warm Rhodes/stone chime body
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = isPerfect ? 'sine' : 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(isPerfect ? 0.16 : 0.11, now + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0008, now + (isPerfect ? 0.95 : 0.42));
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + (isPerfect ? 1.0 : 0.45));

    // Tactile low stone lock thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(isPerfect ? 135 : 105, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    thudGain.gain.setValueAtTime(isPerfect ? 0.2 : 0.14, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.13);

    if (isPerfect) {
      // Shimmering fifth & octave brass harmonic overtones
      const shimmerFreqs = combo >= 4 ? [freq * 1.5, freq * 2, freq * 3] : [freq * 1.5, freq * 2];
      shimmerFreqs.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.02);
        g.gain.setValueAtTime(0.001, now + i * 0.02);
        g.gain.linearRampToValueAtTime(0.055 / (i + 1), now + i * 0.02 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.75 + i * 0.15);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.02);
        o.stop(now + 0.95 + i * 0.15);
      });
    } else if (cutRatio > 0.05) {
      // Subtle crisp shear noise burst for sliced overhang
      const dur = 0.085;
      const sampleRate = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.8, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.06, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    }
  }

  public playGameOver() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [293.66, 261.63, 220, 164.81];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const t = now + i * 0.095;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.6);
    });
  }

  public playUnlock() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const t = now + i * 0.06;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.75);
    });
  }
}

export const audioEngine = new AureaAudioEngine();
