import { describe, expect, it } from 'vitest';
import { Recorder } from './sim/recording';
import { BoothStorage } from './storage';
import { parseGhostFile } from './ghosts';
import { proAnalytics } from './analytics';

const recorder = new Recorder(42);
while (!recorder.sim.finished && recorder.sim.tick < 300000) {
  recorder.step(Math.floor(recorder.sim.tick / 60) % 2 === 0);
}
const run = recorder.toRun('Sample pro ghost 1', 1234);
const disk = () => ({ getItem: () => null, setItem: () => {} });

describe('ghost transfer', () => {
  it('round-trips pros and fan ghosts without importing statistics or duplicating ghosts', () => {
    const source = new BoothStorage(disk());
    source.savePro(run);
    source.record({ ...run, name: 'Fan' }, run, [1]);
    const target = new BoothStorage(disk());
    expect(target.importGhosts(source.exportGhosts())).toBe(2);
    expect(target.importGhosts(source.exportGhosts())).toBe(0);
    expect(target.pros()).toEqual([run]);
    expect(target.rivals()).toHaveLength(2);
    expect(target.fans()).toHaveLength(0);
  });
  it('rejects invalid event order, versions and finish claims atomically', () => {
    for (const bad of [
      { ...run, version: 999 },
      { ...run, events: [[1, true], [0, false]] },
      { ...run, finishTicks: run.finishTicks + 1 },
      { ...run, events: [[-1, true]] },
    ]) {
      const target = new BoothStorage(disk());
      expect(() => target.importGhosts(JSON.stringify({ version: 1, pros: [run, bad], fans: [] }))).toThrow();
      expect(target.pros()).toEqual([]);
    }
    expect(() => parseGhostFile('null')).toThrow();
  });
});

it('aggregates section losses, skips missing adjacent gaps, and computes fan win rate', () => {
  const fans = [
    { id: 1, run: { ...run, finishTicks: run.finishTicks - 1 }, ghost: run, gateGaps: [1, 3, null, 5] },
    { id: 2, run, ghost: run, gateGaps: [3, 5, 6, 4] },
    { id: 3, run, ghost: { ...run, name: 'Other' }, gateGaps: [100, 100, 100, 100] },
  ];
  expect(proAnalytics(run, fans, 4)).toEqual({ total: 2, wins: 1, winRate: 0.5,
    gates: [{ count: 2, loss: 2 }, { count: 2, loss: 2 }, { count: 1, loss: 1 }, { count: 1, loss: -2 }] });
  expect(proAnalytics(run, [], 1).winRate).toBeNull();
});
