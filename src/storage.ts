import type { Run } from './sim/recording';
import { RUN_VERSION } from './sim/constants';

export interface FanResult {
  id: number;
  run: Run;
  ghost?: Run;
  /** Seconds behind at each gate; null if either racer missed it. */
  gateGaps: (number | null)[];
}
interface BoothData { pros: Run[]; fans: FanResult[]; nextId: number }
const KEY = 'updraft.booth.v1';
const day = (time: number) => new Date(time).toLocaleDateString('en-CA');
export const initials = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);

/** LocalStorage failures retain an in-memory session instead of interrupting play. */
export class BoothStorage {
  private data: BoothData = { pros: [], fans: [], nextId: 1 };
  persistent = true;
  private store?: Pick<Storage, 'getItem' | 'setItem'>;
  constructor(store?: Pick<Storage, 'getItem' | 'setItem'>) {
    this.store = store;
    try {
      this.store ??= globalThis.localStorage;
      const saved = this.store?.getItem(KEY);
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
      this.store.setItem(KEY, JSON.stringify(this.data));
    } catch { this.persistent = false; }
  }
  pros(): Run[] { return this.data.pros.filter(run => run.version === RUN_VERSION); }
  savePro(run: Run): void {
    if (run.version !== RUN_VERSION) throw new Error('Unsupported run version');
    this.data.pros.push(run);
    this.save();
  }
  fans(now = Date.now()): FanResult[] {
    return this.data.fans.filter(result => day(result.run.createdAt) === day(now));
  }
  leaderboard(now = Date.now()): FanResult[] {
    return [...this.fans(now)].sort((a, b) => a.run.finishTicks - b.run.finishTicks || a.id - b.id).slice(0, 20);
  }
  wins(pro?: Run, now = Date.now()): number {
    return this.fans(now).filter(result => result.ghost
      && this.data.pros.some(saved => saved.seed === result.ghost?.seed
        && saved.createdAt === result.ghost?.createdAt && saved.name === result.ghost?.name)
      && (!pro || (result.ghost.seed === pro.seed && result.ghost.createdAt === pro.createdAt && result.ghost.name === pro.name))
      && result.run.finishTicks < result.ghost.finishTicks).length;
  }
  rivals(now = Date.now()): Run[] {
    const best = this.leaderboard(now)[0];
    return [...this.pros(), ...(best ? [{ ...best.run, name: "Today's Champ" }] : [])];
  }
  record(run: Run, ghost: Run | undefined, gateGaps: (number | null)[]): FanResult {
    const result = { id: this.data.nextId++, run: { ...run, name: 'AAA' }, ghost, gateGaps };
    this.data.fans.push(result);
    this.save();
    return result;
  }
  rename(id: number, name: string): void {
    const result = this.data.fans.find(fan => fan.id === id);
    if (result) { result.run = { ...result.run, name: initials(name).padEnd(3, 'A') }; this.save(); }
  }
  rank(result: FanResult): number {
    return 1 + this.fans(result.run.createdAt).filter(other => other.run.finishTicks < result.run.finishTicks).length;
  }
}
export const storage = new BoothStorage();
