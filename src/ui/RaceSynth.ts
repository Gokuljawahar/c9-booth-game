/** Original synthesized cues, using Phaser's gesture-unlocked audio context. */
export class RaceSynth {
  private voices = new Set<OscillatorNode>();
  private readonly context?: AudioContext;
  constructor(context?: AudioContext) { this.context = context; }

  private tone(from: number, to: number, duration: number, type: OscillatorType, delay = 0): void {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || this.voices.size >= 8) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const start = ctx.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    filter.type = 'lowpass'; filter.frequency.value = 2400;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(filter).connect(gain).connect(ctx.destination);
    this.voices.add(oscillator);
    oscillator.onended = () => { this.voices.delete(oscillator); oscillator.disconnect(); filter.disconnect(); gain.disconnect(); };
    oscillator.start(start); oscillator.stop(start + duration + 0.02);
  }
  gate(): void { this.tone(180, 1600, 0.22, 'sawtooth'); this.tone(900, 220, 0.32, 'sine'); }
  hit(): void { this.tone(130, 35, 0.25, 'triangle'); }
  finish(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => this.tone(frequency, frequency, 0.4, 'sine', index * 0.12));
  }
  destroy(): void { for (const voice of this.voices) voice.stop(); }
}
