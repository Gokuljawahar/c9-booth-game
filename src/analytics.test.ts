import { expect, it } from 'vitest';
import { proAnalytics, scoreGaps } from './analytics';
import type { Run } from './sim/recording';
import { RUN_VERSION } from './sim/constants';
const stats = (score: number) => ({ score, hits: 0, misses: 0, accuracy: 0, averageReactionMs: 0, timeOnTarget: 0 });
const pro: Run = { version: RUN_VERSION, seed: 42, name: 'Test', createdAt: 0, events: [], finishTicks: 3840, score: 600, stats: [stats(100),stats(200),stats(300)] };
it('stores independent drill score gaps and finds the biggest fan deficit', () => {
  const run = { ...pro, score: 550, stats: [stats(150),stats(180),stats(220)] };
  expect(scoreGaps(run, pro)).toEqual([50,-20,-80]);
  expect(scoreGaps(run)).toEqual([null,null,null]);
  const result = proAnalytics(pro, [{ id: 1, run, ghost: pro, drillGaps: scoreGaps(run, pro) },
    { id: 2, run: { ...pro, score: 700 }, ghost: pro, drillGaps: [0,0,100] }]);
  expect(result.winRate).toBe(0.5); expect(result.total).toBe(2);
  expect(result.drills.map(d=>d.averageGap)).toEqual([25,-10,10]);
  expect(result.worstDrill).toBe('TRACK');
  expect(proAnalytics(pro, []).worstDrill).toBeNull();
});
