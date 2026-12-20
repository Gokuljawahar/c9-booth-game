import { describe, expect, it } from 'vitest';
import { RUN_VERSION, TICKS_PER_SECOND } from './constants';
import { Recorder, Replayer } from './recording';

describe('recording and replay', () => {
  it('records only changes, including tick zero and changes during stalls', () => {
    const recorder = new Recorder(42);
    expect(() => recorder.toRun('unfinished', 0)).toThrow('unfinished');
    // Alternate hold/release every second, independent of simulation state.
    const expected: [number, boolean][] = [];
    for (let tick = 0; tick < 300000 && !recorder.sim.finished; tick++) {
      const pressed = Math.floor(tick / TICKS_PER_SECOND) % 2 === 0;
      if (tick % TICKS_PER_SECOND === 0) expected.push([tick, pressed]);
      recorder.step(pressed);
    }
    expect(recorder.sim.finished).toBe(true);
    const run = recorder.toRun('Scripted pilot', 123456789);
    expect(run.events).toEqual(expected);
    expect(run.version).toBe(RUN_VERSION);
    expect(run.name).toBe('Scripted pilot');
    expect(run.createdAt).toBe(123456789);

    // Exercise the same JSON boundary used by storage/export.
    const replay = new Replayer(JSON.parse(JSON.stringify(run)));
    for (let tick = 0; tick < run.finishTicks; tick++) replay.step();
    expect(replay.sim.finished).toBe(true);
    expect(replay.sim.finishTicks).toBe(run.finishTicks);
    expect(replay.sim.x).toBe(recorder.sim.x);
    expect(replay.sim.y).toBe(recorder.sim.y);
    expect(replay.sim).toEqual(recorder.sim);
    replay.step();
    recorder.step(false);
    expect(recorder.toRun(run.name, run.createdAt)).toEqual(run);
    expect(replay.sim).toEqual(recorder.sim);
  });

  it('defaults to released input and rejects unsupported versions', () => {
    const recorder = new Recorder(1);
    for (let tick = 0; tick < 300000 && !recorder.sim.finished; tick++) {
      recorder.step(false);
    }
    const run = recorder.toRun('Released', 0);
    expect(run.events).toEqual([]);
    const replay = new Replayer(run);
    for (let tick = 0; tick < run.finishTicks; tick++) replay.step();
    expect(replay.sim).toEqual(recorder.sim);
    expect(() => new Replayer({ ...run, version: RUN_VERSION + 1 })).toThrow('version');
  });
});
