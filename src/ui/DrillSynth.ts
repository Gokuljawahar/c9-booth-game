import type Phaser from 'phaser';

const MAX_VOICES = 10;

/** Original synthesized cues. Routed through Phaser's master output, so the game's mute applies. */
export class DrillSynth {
  private readonly voices = new Set<OscillatorNode>();
  private readonly context?: AudioContext;
  private readonly output?: AudioNode;
  constructor(scene: Phaser.Scene) {
    const manager = scene.sound;
    if ('context' in manager) { this.context = manager.context; this.output = manager.destination; }
  }
  private tone(from: number, to: number, duration: number, type: OscillatorType, volume = 0.06, delay = 0): void {
    const ctx = this.context;
    if (!ctx || !this.output || ctx.state !== 'running' || this.voices.size >= MAX_VOICES) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.output);
    this.voices.add(oscillator);
    oscillator.onended = () => { this.voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(start); oscillator.stop(start + duration + 0.02);
  }
  /** Pitch climbs with the streak. */
  hit(streak: number): void {
    const pitch = 620 * 2 ** (Math.min(streak, 12) / 12);
    this.tone(pitch, pitch * 1.5, 0.12, 'triangle', 0.12);
  }
  miss(): void { this.tone(150, 70, 0.1, 'triangle', 0.08); }
  ally(): void { this.tone(170, 85, 0.35, 'sawtooth', 0.07); this.tone(180, 90, 0.35, 'square', 0.03); }
  ghostHit(): void { this.tone(330, 250, 0.1, 'sine', 0.05); }
  streak(): void { [784, 988, 1175].forEach((f, i) => this.tone(f, f, 0.14, 'triangle', 0.07, i * 0.05)); }
  lead(taken: boolean): void {
    const notes = taken ? [440, 660] : [440, 294];
    notes.forEach((f, i) => this.tone(f, f, 0.18, 'sine', 0.09, i * 0.09));
  }
  countdown(go: boolean): void { this.tone(go ? 880 : 440, go ? 880 : 440, go ? 0.3 : 0.12, 'sine', 0.08); }
  finish(won: boolean): void {
    const notes = won ? [523, 659, 784, 1047] : [523, 494, 440, 392];
    notes.forEach((f, i) => this.tone(f, f, 0.4, 'triangle', 0.08, i * 0.12));
  }
  destroy(): void { for (const voice of this.voices) voice.stop(); }
}
