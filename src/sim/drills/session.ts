import { DisciplineDrill, FlickDrill, TrackDrill, quantize } from './drills';
import type { PointerInput } from './drills';
import { DRILL_TICKS, GAP_TICKS, SESSION_TICKS } from './constants';

export class Session {
  readonly drills: [FlickDrill, TrackDrill, DisciplineDrill];
  tick = 0;
  pointer: PointerInput = { x: 640, y: 360, down: false };
  constructor(seed: number) { this.drills = [new FlickDrill(seed), new TrackDrill(seed ^ 0x1234), new DisciplineDrill(seed ^ 0x5678)]; }
  get finished(): boolean { return this.tick >= SESSION_TICKS; }
  get finishTicks(): number | null { return this.finished ? this.tick : null; }
  get drillIndex(): number { return Math.min(2, Math.floor(this.tick / (DRILL_TICKS + GAP_TICKS))); }
  get inGap(): boolean { return !this.finished && this.tick % (DRILL_TICKS + GAP_TICKS) >= DRILL_TICKS; }
  get current() { return this.drills[this.drillIndex]; }
  get stats() { return this.drills.map(drill => drill.stats); }
  get score(): number { return this.drills.reduce((sum, drill) => sum + drill.score, 0); }
  step(raw: PointerInput): void {
    if (this.finished) return;
    this.pointer = quantize(raw);
    if (!this.inGap) this.current.step(this.pointer);
    this.tick++;
  }
}
