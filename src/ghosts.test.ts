import { describe, expect, it } from 'vitest';
import { Recorder } from './sim/recording';
import { BoothStorage } from './storage';
import { parseGhostFile } from './ghosts';


const recorder = new Recorder(42);
while (!recorder.sim.finished && recorder.sim.tick < 300000) {
  recorder.step({ x: 640, y: 360, down: recorder.sim.tick % 2 === 0 });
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
