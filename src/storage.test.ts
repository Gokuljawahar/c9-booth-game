import { describe, expect, it } from 'vitest';
import { BoothStorage } from './storage';
import { RUN_VERSION } from './sim/constants';
import type { Run } from './sim/recording';

const now = new Date(2026, 11, 20, 12).getTime();
const run = (finishTicks = 3000): Run => ({ version: RUN_VERSION, seed: 42, name: 'Pro', events: [], score: 10000 - finishTicks, stats: [], finishTicks: 3840, createdAt: now });
function memory() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

describe('booth storage', () => {
  it('persists top 20, initials, pro wins, champion replay and every drill gap', () => {
    const disk = memory();
    const store = new BoothStorage(disk);
    const pro = run(4000);
    store.savePro(pro);
    for (let i = 0; i < 25; i++) store.record(run(3000 + i), pro, [0.2, null, -0.5]);
    const best = store.leaderboard(now)[0];
    store.rename(best.id, 'x!yz');
    const loaded = new BoothStorage(disk);
    expect(loaded.leaderboard(now)).toHaveLength(20);
    expect(loaded.fans(now)).toHaveLength(25);
    expect(loaded.leaderboard(now)[0].run.name).toBe('XYZ');
    expect(loaded.wins(pro, now)).toBe(25);
    expect(loaded.rivals(now)[1]).toEqual({ ...best.run, name: "Today's Champ" });
    expect(loaded.fans(now)[0].drillGaps).toEqual([0.2, null, -0.5]);
    expect(loaded.rank(best)).toBe(1);
  });
  it('rolls daily rankings, champ and counters over while preserving pros and history', () => {
    const store = new BoothStorage(memory());
    const pro = run();
    store.savePro(pro);
    store.record(run(2900), pro, []);
    store.record(run(3100), pro, []);
    store.record(run(2800), { ...pro, name: 'Fan ghost' }, []);
    expect(store.wins(undefined, now)).toBe(1);
    const tomorrow = new Date(2026, 11, 21, 12).getTime();
    expect(store.wins(undefined, tomorrow)).toBe(0);
    expect(store.leaderboard(tomorrow)).toEqual([]);
    expect(store.rivals(tomorrow)).toEqual([pro]);
    expect(store.fans(now)).toHaveLength(3);
  });
  it('continues in memory when persistence fails or saved JSON is corrupt', () => {
    const store = new BoothStorage({ getItem: () => '{', setItem: () => { throw new Error('quota'); } });
    store.record(run(), undefined, [null]);
    expect(store.persistent).toBe(false);
    expect(store.leaderboard(now)).toHaveLength(1);
  });
});
