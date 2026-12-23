import type { Run } from './sim/recording';
import { RUN_VERSION } from './sim/constants';
import { ghostId, parseGhostFile } from './ghosts';

/** Everything about a run except its input events, which are ~70 KB each. */
export type RunSummary = Omit<Run, 'events'>;
export type GhostRef = Pick<Run, 'seed' | 'createdAt' | 'name' | 'score'>;
export interface FanResult {
  id: number;
  run: RunSummary;
  ghost?: GhostRef;
  /** Player minus pro score for Flick, Track and Discipline; null for solo. */
  drillGaps: (number | null)[];
}
interface BoothData { pros: Run[]; fans: FanResult[]; nextId: number; guestGhosts?: Run[]; champion?: { id: number; run: Run } }
type BoothDisk = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;
export const STORAGE_KEY = 'ghost-aim.booth.v4';
/** Earlier formats stored full recordings and could fill the whole quota. */
const OLD_KEYS = ['ghost-aim.booth.v2', 'ghost-aim.booth.v3'];
const summarize = ({ version, seed, name, finishTicks, score, stats, createdAt }: RunSummary): RunSummary =>
  ({ version, seed, name, finishTicks, score, stats, createdAt });
const day = (time: number) => new Date(time).toLocaleDateString('en-CA');
export const initials = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);

/** LocalStorage failures retain an in-memory session instead of interrupting play. */
export class BoothStorage {
  private data: BoothData = { pros: [], fans: [], nextId: 1 };
  persistent = true;
  private store?: BoothDisk;
  constructor(store?: BoothDisk) {
    this.store = store;
    try {
      this.store ??= globalThis.localStorage;
      for (const key of OLD_KEYS) this.store?.removeItem?.(key);
      const saved = this.store?.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BoothData;
        if (!Array.isArray(parsed.pros) || !Array.isArray(parsed.fans)
          || !Number.isSafeInteger(parsed.nextId)) throw new Error('Invalid booth data');
        this.data = parsed;
      }
    } catch { this.persistent = false; }
  }
  private save(): void {
    try {
      if (!this.store) throw new Error('Storage unavailable');
      this.store.setItem(STORAGE_KEY, JSON.stringify(this.data));
      this.persistent = true;
    } catch { this.persistent = false; }
  }
  pros(): Run[] { return this.data.pros.filter(run => run.version === RUN_VERSION); }
  savePro(run: Run): void {
    if (run.version !== RUN_VERSION) throw new Error('Unsupported run version');
    if (!this.data.pros.some(saved => ghostId(saved) === ghostId(run))) this.data.pros.push(run);
    this.save();
  }
  fans(now = Date.now()): FanResult[] {
    return this.data.fans.filter(result => result.run.version === RUN_VERSION && day(result.run.createdAt) === day(now));
  }
  leaderboard(now = Date.now()): FanResult[] {
    return [...this.fans(now)].sort((a, b) => b.run.score - a.run.score || a.id - b.id).slice(0, 20);
  }
  wins(pro?: Run, now = Date.now()): number {
    return this.fans(now).filter(result => result.ghost
      && this.data.pros.some(saved => saved.seed === result.ghost?.seed
        && saved.createdAt === result.ghost?.createdAt && saved.name === result.ghost?.name)
      && (!pro || (result.ghost.seed === pro.seed && result.ghost.createdAt === pro.createdAt && result.ghost.name === pro.name))
      && result.run.score > result.ghost.score).length;
  }
  rivals(now = Date.now()): Run[] {
    const best = this.champion(now);
    return [...this.pros(), ...this.guests(), ...(best ? [{ ...best, name: "Today's Champ" }] : [])];
  }
  private guests(): Run[] { return (this.data.guestGhosts ?? []).filter(run => run.version === RUN_VERSION); }
  /** Only the current best fan keeps a replayable recording. */
  private champion(now: number): Run | undefined {
    const run = this.data.champion?.run;
    return run && run.version === RUN_VERSION && day(run.createdAt) === day(now) ? run : undefined;
  }
  exportGhosts(): string {
    const champion = this.data.champion?.run;
    return JSON.stringify({ version: 1, pros: this.pros(), fans: [...this.guests(), ...(champion?.version === RUN_VERSION ? [champion] : [])] }, null, 2);
  }
  importGhosts(text: string): number {
    const file = parseGhostFile(text); // Validate everything before changing storage.
    let added = 0;
    const merge = (target: Run[], incoming: Run[]) => {
      for (const run of incoming) if (!target.some(saved => ghostId(saved) === ghostId(run))) { target.push(run); added++; }
    };
    merge(this.data.pros, file.pros);
    this.data.guestGhosts ??= [];
    merge(this.data.guestGhosts, file.fans);
    this.save();
    return added;
  }
  record(run: Run, ghost: Run | undefined, drillGaps: (number | null)[]): FanResult {
    const named = { ...run, name: 'AAA' };
    const result: FanResult = { id: this.data.nextId++, run: summarize(named), drillGaps,
      ghost: ghost && { seed: ghost.seed, createdAt: ghost.createdAt, name: ghost.name, score: ghost.score } };
    const best = this.champion(run.createdAt);
    if (!best || run.score > best.score) this.data.champion = { id: result.id, run: named };
    this.data.fans.push(result);
    this.save();
    return result;
  }
  rename(id: number, name: string): void {
    const result = this.data.fans.find(fan => fan.id === id);
    if (!result) return;
    result.run = { ...result.run, name: initials(name).padEnd(3, 'A') };
    if (this.data.champion?.id === id) this.data.champion.run = { ...this.data.champion.run, name: result.run.name };
    this.save();
  }
  rank(result: FanResult): number {
    return 1 + this.fans(result.run.createdAt).filter(other => other.run.score > result.run.score).length;
  }
}
export const storage = new BoothStorage();
