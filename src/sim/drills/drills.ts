import { Rng } from '../rng';
import { ALLY_PENALTY, DRILL_TICKS, FLICK_BASE, FLICK_PRECISION, FLICK_SPEED, HEIGHT, HZ, POPUP_TICKS, RADIUS,
  RIVAL_BASE, RIVAL_SPEED, TRACK_POINTS_PER_TICK, WIDTH } from './constants';

export interface PointerInput { x: number; y: number; down: boolean }
export interface Target { x: number; y: number; radius: number; kind: 'rival' | 'ally' }
export interface DrillStats { score: number; hits: number; misses: number; averageReactionMs: number; accuracy: number; timeOnTarget: number }
export function quantize(input: PointerInput): PointerInput {
  return { x: Math.round(Math.max(0, Math.min(WIDTH, Number.isFinite(input.x) ? input.x : 0))),
    y: Math.round(Math.max(0, Math.min(HEIGHT, Number.isFinite(input.y) ? input.y : 0))), down: Boolean(input.down) };
}
export abstract class Drill {
  tick = 0;
  score = 0;
  hits = 0;
  misses = 0;
  target!: Target;
  protected readonly rng: Rng;
  protected held = false;
  protected onTarget = 0;
  protected reactionTicks = 0;
  protected reactions = 0;
  protected spawned = 0;
  constructor(seed: number) { this.rng = new Rng(seed); }
  get finished(): boolean { return this.tick >= DRILL_TICKS; }
  get stats(): DrillStats {
    return { score: this.score, hits: this.hits, misses: this.misses,
      averageReactionMs: this.reactions ? this.reactionTicks / this.reactions * 1000 / HZ : 0,
      accuracy: this.hits + this.misses ? this.hits / (this.hits + this.misses) * 100 : 0,
      timeOnTarget: this.onTarget / HZ };
  }
  protected spawn(kind: Target['kind'] = 'rival'): void {
    this.target = { x: Math.round(this.rng.range(100, WIDTH - 100)), y: Math.round(this.rng.range(120, HEIGHT - 100)), radius: RADIUS, kind };
    this.spawned = this.tick;
  }
  protected inside(input: PointerInput): boolean {
    return (input.x - this.target.x) ** 2 + (input.y - this.target.y) ** 2 <= this.target.radius ** 2;
  }
  abstract step(input: PointerInput): void;
}
export class FlickDrill extends Drill {
  private resolved = false;
  get visible(): boolean { return !this.resolved; }
  constructor(seed: number) { super(seed); this.spawn(); }
  step(raw: PointerInput): void {
    if (this.finished) return;
    const input = quantize(raw);
    if (!this.resolved && this.inside(input)) this.onTarget++;
    if (input.down && !this.held) {
      if (!this.resolved && this.inside(input)) {
        const reaction = this.tick - this.spawned + 1;
        const precision = 1 - Math.hypot(input.x - this.target.x, input.y - this.target.y) / RADIUS;
        this.score += Math.round(FLICK_BASE + FLICK_PRECISION * precision + FLICK_SPEED / (1 + reaction / HZ));
        this.hits++; this.reactions++; this.reactionTicks += reaction;
        this.resolved = true;
      } else {
        this.misses++;
      }
    }
    this.held = input.down; this.tick++;
    if (this.tick % POPUP_TICKS === 0 && !this.finished) {
      this.spawn(); this.resolved = false;
    }
  }
}
export class TrackDrill extends Drill {
  private readonly phaseX: number;
  private readonly phaseY: number;
  private entered = false;
  constructor(seed: number) {
    super(seed); this.phaseX = this.rng.range(0, Math.PI * 2); this.phaseY = this.rng.range(0, Math.PI * 2); this.position();
  }
  private position(): void {
    const t = this.tick / HZ;
    const phase = t * 0.7 + t * t * 0.025;
    this.target = { x: WIDTH / 2 + Math.sin(phase + this.phaseX) * 440,
      y: HEIGHT / 2 + Math.sin(phase * 1.37 + this.phaseY) * 220, radius: RADIUS, kind: 'rival' };
  }
  step(raw: PointerInput): void {
    if (this.finished) return;
    const input = quantize(raw);
    if (this.inside(input)) {
      this.score += TRACK_POINTS_PER_TICK; this.onTarget++; this.hits++;
      if (!this.entered) { this.reactionTicks += this.tick + 1; this.reactions++; this.entered = true; }
    } else this.misses++;
    this.tick++; this.position();
  }
}
export class DisciplineDrill extends Drill {
  private resolved = false;
  constructor(seed: number) { super(seed); this.popup(); }
  private popup(): void { this.spawn(this.rng.next() < 0.35 ? 'ally' : 'rival'); this.resolved = false; }
  step(raw: PointerInput): void {
    if (this.finished) return;
    const input = quantize(raw);
    if (!this.resolved && this.inside(input)) this.onTarget++;
    if (input.down && !this.held) {
      if (!this.resolved && this.inside(input)) {
        if (this.target.kind === 'ally') { this.score -= ALLY_PENALTY; this.misses++; }
        else {
          const reaction = this.tick - this.spawned + 1;
          this.score += Math.round(RIVAL_BASE + RIVAL_SPEED * (1 - reaction / POPUP_TICKS));
          this.hits++; this.reactions++; this.reactionTicks += reaction;
        }
        this.resolved = true;
      } else this.misses++;
    }
    this.held = input.down; this.tick++;
    if (this.tick % POPUP_TICKS === 0) {
      if (!this.resolved && this.target.kind === 'rival') this.misses++;
      if (!this.finished) this.popup();
    }
  }
  get visible(): boolean { return !this.resolved; }
}
