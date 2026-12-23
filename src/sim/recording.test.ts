import { describe, expect, it } from 'vitest';
import { Recorder, Replayer } from './recording';
import { Session } from './drills/session';
import { DisciplineDrill, FlickDrill, TrackDrill, quantize } from './drills/drills';
import { DRILL_TICKS, SESSION_TICKS, TRACK_POINTS_PER_TICK } from './drills/constants';

const input = (tick: number) => ({ x: (tick * 17) % 1281 + 0.3, y: (tick * 11) % 721 + 0.2, down: tick % 7 === 0 });
describe('aim simulation', () => {
  it('only awards one flick hit per scheduled window', () => {
    const drill = new FlickDrill(42); const target = { ...drill.target };
    drill.step({ ...target, down: true });
    drill.step({ ...target, down: false }); drill.step({ ...target, down: true });
    expect(drill.hits).toBe(1); expect(drill.target).toEqual(target);
    while (drill.tick < 60) drill.step({ ...target, down: false });
    expect(drill.target).not.toEqual(target); expect(drill.visible).toBe(true);
  });
  it('shares every scheduled target across sessions with different inputs', () => {
    const a = new Session(42); const b = new Session(42);
    for (let tick = 0; tick < SESSION_TICKS; tick++) {
      expect(a.current.target).toEqual(b.current.target);
      a.step({ ...a.current.target, down: tick % 2 === 0 });
      b.step({ x: 0, y: 0, down: false });
    }
    expect(a.score).toBeGreaterThan(b.score);
  });
  it('produces identical sessions for the same seed and tick inputs', () => {
    const a = new Session(42); const b = new Session(42);
    for (let tick = 0; tick < SESSION_TICKS; tick++) { a.step(input(tick)); b.step(input(tick)); }
    expect(a).toEqual(b); expect(a.finished).toBe(true);
    expect(a.drills.map(d => d.tick)).toEqual([DRILL_TICKS, DRILL_TICKS, DRILL_TICKS]);
    const stats = a.stats; a.step(input(0)); expect(a.stats).toEqual(stats);
  });
  it('records quantized changes and replays identical scores and stats through JSON', () => {
    const recorder = new Recorder(42);
    expect(() => recorder.toRun('early', 0)).toThrow('unfinished');
    for (let tick = 0; tick < SESSION_TICKS; tick++) {
      const target = recorder.sim.current.target;
      recorder.step({ x: target.x, y: target.y, down: tick % 2 === 0 });
    }
    const run = recorder.toRun('Test', 0);
    const replay = new Replayer(JSON.parse(JSON.stringify(run)));
    for (let tick = 0; tick < SESSION_TICKS; tick++) replay.step();
    expect(replay.sim).toEqual(recorder.sim);
    expect(replay.sim.score).toBeGreaterThan(0);
    expect(replay.sim.stats).toEqual(run.stats);
    expect(run.events.every(e => Number.isInteger(e[1]) && Number.isInteger(e[2]))).toBe(true);
    for (const version of [1, 2, 3]) expect(() => new Replayer({ ...run, version })).toThrow('Unsupported');
  });
  it('records only changes after quantization', () => {
    const recorder = new Recorder(1);
    for (let i = 0; i < SESSION_TICKS; i++) recorder.step({ x: 640.1, y: 360.1, down: false });
    expect(recorder.toRun('Still', 0).events).toEqual([]);
    expect(quantize({ x: -20, y: 999, down: true })).toEqual({ x: 0, y: 720, down: true });
  });
  it('penalizes an ally by 300 and does not auto-fire a held button', () => {
    const drill = new DisciplineDrill(42);
    while (drill.target.kind !== 'ally' && !drill.finished) drill.step({ x: 0, y: 0, down: false });
    expect(drill.target.kind).toBe('ally');
    const misses = drill.misses;
    const { x, y } = drill.target;
    drill.step({ x, y, down: true }); expect(drill.score).toBe(-300);
    drill.step({ x, y, down: true }); expect(drill.score).toBe(-300);
    expect(drill.misses).toBe(misses + 1);
  });
  it('rewards a faster discipline run over a slower one', () => {
    const play = (delay: number) => {
      const drill = new DisciplineDrill(42);
      while (!drill.finished) {
        const { x, y, kind } = drill.target;
        drill.step({ x, y, down: kind === 'rival' && drill.tick % 60 === delay });
      }
      return drill;
    };
    const fast = play(15); const slow = play(40);
    expect(fast.hits).toBe(slow.hits);
    expect(fast.score).toBeGreaterThan(slow.score);
  });
  it('scores precise quick flicks and tracking without requiring a press', () => {
    const flick = new FlickDrill(1); flick.step({ ...flick.target, down: true });
    expect(flick.hits).toBe(1); expect(flick.stats.averageReactionMs).toBeCloseTo(1000 / 60);
    const track = new TrackDrill(1);
    for (let i = 0; i < DRILL_TICKS; i++) track.step({ ...track.target, down: false });
    expect(track.score).toBe(DRILL_TICKS * TRACK_POINTS_PER_TICK); expect(track.stats.timeOnTarget).toBe(20);
    expect(track.stats.accuracy).toBe(100);
  });
});
