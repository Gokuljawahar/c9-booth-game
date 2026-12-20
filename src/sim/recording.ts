import { RUN_VERSION } from './constants';
import { Sim } from './sim';

/** Zero-based tick: apply the change before calling Sim.step at this tick. */
export type InputEvent = readonly [tick: number, pressed: boolean];

export interface Run {
  readonly version: number;
  readonly seed: number;
  readonly name: string;
  readonly events: readonly InputEvent[];
  readonly finishTicks: number;
  /** Unix milliseconds, supplied by the caller so the simulation needs no clock. */
  readonly createdAt: number;
}

export class Recorder {
  readonly sim: Sim;
  readonly seed: number;
  private readonly changes: InputEvent[] = [];
  private pressed = false;

  constructor(seed: number) {
    this.seed = seed;
    this.sim = new Sim(seed);
  }

  step(pressed: boolean): void {
    if (this.sim.finished) return;
    if (pressed !== this.pressed) {
      this.changes.push([this.sim.tick, pressed]);
      this.pressed = pressed;
    }
    this.sim.step(pressed);
  }

  /** Export a detached snapshot only after the run has finished. */
  toRun(name: string, createdAt: number): Run {
    if (this.sim.finishTicks === null) {
      throw new Error('Cannot export an unfinished run');
    }
    return {
      version: RUN_VERSION,
      seed: this.seed,
      name,
      events: this.changes.map(([tick, pressed]) => [tick, pressed]),
      finishTicks: this.sim.finishTicks,
      createdAt,
    };
  }
}

export class Replayer {
  readonly sim: Sim;
  private readonly events: InputEvent[];
  private nextEvent = 0;
  private pressed = false;

  constructor(run: Run) {
    if (run.version !== RUN_VERSION) {
      throw new Error(`Unsupported run version: ${run.version}`);
    }
    this.sim = new Sim(run.seed);
    this.events = run.events.map(([tick, pressed]) => [tick, pressed]);
  }

  step(): void {
    if (this.sim.finished) return;
    while (this.nextEvent < this.events.length
      && this.events[this.nextEvent][0] === this.sim.tick) {
      this.pressed = this.events[this.nextEvent][1];
      this.nextEvent++;
    }
    this.sim.step(this.pressed);
  }
}
