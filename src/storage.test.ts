import { describe, expect, it } from 'vitest';
import { BoothStorage, STORAGE_KEY } from './storage';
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
    expect(loaded.rivals(now)[1]).toEqual({ ...run(3000), name: "Today's Champ" });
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
  it('keeps 500 full-size sessions inside a 5 MB quota and drops the old format', () => {
    const quota = 5 * 1024 * 1024;
    const values = new Map([['ghost-aim.booth.v3', 'x'.repeat(quota - 100)]]);
    const disk = {
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => { values.delete(key); },
      setItem: (key: string, value: string) => {
        const others = [...values].reduce((sum, [k, v]) => sum + (k === key ? 0 : k.length + v.length), 0);
        if (others + key.length + value.length > quota) throw new Error('quota');
        values.set(key, value);
      },
    };
    const events = Array.from({ length: 3840 }, (_, i) => [i, 1000 + i % 280, 100 + i % 600, i % 2 === 0] as const);
    const stats = [1, 2, 3].map(n => ({ score: n * 1000, hits: 12, misses: 7, averageReactionMs: 433.3333333333333, accuracy: 63.1578947368421, timeOnTarget: 9.283333333333333 }));
    const store = new BoothStorage(disk);
    const pro = { ...run(), events, stats };
    store.savePro(pro);
    for (let i = 0; i < 500; i++) {
      const result = store.record({ ...run(), events, stats, score: i, createdAt: now + i }, pro, [-1, 2, 3]);
      store.rename(result.id, 'BOB');
      expect(store.persistent).toBe(true);
    }
    const loaded = new BoothStorage(disk);
    expect(loaded.fans(now)).toHaveLength(500);
    expect(loaded.fans(now).every(fan => fan.run.name === 'BOB' && !('events' in fan.run))).toBe(true);
    expect(loaded.leaderboard(now)[0].run.score).toBe(499);
    expect(loaded.rivals(now).at(-1)?.events).toHaveLength(3840);
    const bytes = values.get(STORAGE_KEY)!.length;
    console.log(`500 sessions use ${(bytes / 1024).toFixed(0)} KB`);
    expect(bytes).toBeLessThan(1024 * 1024);
  });
  it('clears the storage warning once saving works again', () => {
    let full = true;
    const store = new BoothStorage({ getItem: () => null, setItem: () => { if (full) throw new Error('quota'); } });
    store.savePro(run()); expect(store.persistent).toBe(false);
    full = false; store.record(run(), undefined, []); expect(store.persistent).toBe(true);
  });
  it('continues in memory when persistence fails or saved JSON is corrupt', () => {
    const store = new BoothStorage({ getItem: () => '{', setItem: () => { throw new Error('quota'); } });
    store.record(run(), undefined, [null]);
    expect(store.persistent).toBe(false);
    expect(store.leaderboard(now)).toHaveLength(1);
  });
});
