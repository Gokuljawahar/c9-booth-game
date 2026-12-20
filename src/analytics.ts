import type { Run } from './sim/recording';
import type { FanResult } from './storage';
import { ghostId } from './ghosts';

export function proAnalytics(pro: Run, fans: FanResult[], gateCount: number) {
  const runs = fans.filter(fan => fan.ghost && ghostId(fan.ghost) === ghostId(pro));
  const wins = runs.filter(fan => fan.run.finishTicks < pro.finishTicks).length;
  const gates = Array.from({ length: gateCount }, (_, gate) => {
    // Adjacent gate deltas show where time was lost, rather than accumulated gap.
    const samples = runs.flatMap(run => {
      const gap = run.gateGaps[gate];
      const previous = gate === 0 ? 0 : run.gateGaps[gate - 1];
      return gap == null || previous == null ? [] : [gap - previous];
    });
    return { count: samples.length, loss: samples.length ? samples.reduce((sum, loss) => sum + loss, 0) / samples.length : null };
  });
  return { total: runs.length, wins, winRate: runs.length ? wins / runs.length : null, gates };
}
