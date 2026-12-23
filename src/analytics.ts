import type { Run } from './sim/recording';
import type { FanResult } from './storage';
import { ghostId } from './ghosts';
export const DRILL_NAMES = ['FLICK', 'TRACK', 'DISCIPLINE'] as const;
export function scoreGaps(run: Pick<Run, 'stats'>, ghost?: Pick<Run, 'stats'>): (number | null)[] {
  return DRILL_NAMES.map((_, i) => ghost ? run.stats[i].score - ghost.stats[i].score : null);
}
export function proAnalytics(pro: Run, fans: FanResult[]) {
  const runs = fans.filter(fan => fan.ghost && ghostId(fan.ghost) === ghostId(pro));
  const wins = runs.filter(fan => fan.run.score > pro.score).length;
  const drills = DRILL_NAMES.map((name, i) => {
    const gaps = runs.flatMap(run => run.drillGaps?.[i] == null ? [] : [run.drillGaps[i]!]);
    return { name, count: gaps.length, averageGap: gaps.length ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length : null };
  });
  const worst = drills.filter(drill => drill.averageGap !== null && drill.averageGap < 0).sort((a,b) => a.averageGap! - b.averageGap!)[0];
  return { total: runs.length, wins, winRate: runs.length ? wins / runs.length : null, drills, worstDrill: worst?.name ?? null };
}
