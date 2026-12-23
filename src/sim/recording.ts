import { RUN_VERSION } from './constants';
import { Session } from './drills/session';
import { quantize } from './drills/drills';
import type { PointerInput, DrillStats } from './drills/drills';

export type InputEvent = readonly [tick: number, x: number, y: number, down: boolean];
export interface Run {
  readonly version: number;
  readonly seed: number;
  readonly name: string;
  readonly events: readonly InputEvent[];
  readonly finishTicks: number;
  readonly score: number;
  readonly stats: readonly DrillStats[];
  readonly createdAt: number;
}
export class Recorder {
  readonly sim: Session;
  readonly seed: number;
  private readonly changes: InputEvent[] = [];
  private pointer: PointerInput = { x: 640, y: 360, down: false };
  constructor(seed: number) { this.seed = seed; this.sim = new Session(seed); }
  step(raw: PointerInput): void {
    if (this.sim.finished) return;
    const input = quantize(raw);
    if (input.x !== this.pointer.x || input.y !== this.pointer.y || input.down !== this.pointer.down) {
      this.changes.push([this.sim.tick, input.x, input.y, input.down]);
      this.pointer = input;
    }
    this.sim.step(input);
  }
  toRun(name: string, createdAt: number): Run {
    if (this.sim.finishTicks === null) throw new Error('Cannot export an unfinished run');
    return { version: RUN_VERSION, seed: this.seed, name, createdAt, finishTicks: this.sim.finishTicks,
      score: this.sim.score, stats: this.sim.stats, events: this.changes.map(event => [...event]) };
  }
}
export class Replayer {
  readonly sim: Session;
  private readonly events: InputEvent[];
  private nextEvent = 0;
  private pointer: PointerInput = { x: 640, y: 360, down: false };
  constructor(run: Run) {
    if (run.version !== RUN_VERSION) throw new Error(`Unsupported run version: ${run.version}; glider runs cannot be replayed`);
    this.sim = new Session(run.seed);
    this.events = run.events.map(event => [...event]);
  }
  step(): void {
    if (this.sim.finished) return;
    while (this.nextEvent < this.events.length && this.events[this.nextEvent][0] === this.sim.tick) {
      const [, x, y, down] = this.events[this.nextEvent++]; this.pointer = { x, y, down };
    }
    this.sim.step(this.pointer);
  }
}
