import { RUN_VERSION } from './sim/constants';
import { Replayer } from './sim/recording';
import type { Run } from './sim/recording';

export const MAX_RUN_TICKS = 300000;
export function validateRun(value: unknown): Run {
  if (!value || typeof value !== 'object') throw new Error('Invalid ghost');
  const r = value as Run;
  if (r.version !== RUN_VERSION || !Number.isInteger(r.seed) || r.seed < 0 || r.seed > 0xffffffff
    || typeof r.name !== 'string' || !r.name.trim() || r.name.length > 80
    || !Number.isFinite(r.createdAt) || !Number.isInteger(r.finishTicks)
    || r.finishTicks < 1 || r.finishTicks > MAX_RUN_TICKS || !Array.isArray(r.events)
    || r.events.length > r.finishTicks) throw new Error('Invalid ghost metadata');
  let previous = -1;
  for (const event of r.events) {
    if (!Array.isArray(event) || event.length !== 4 || !Number.isInteger(event[0])
      || event[0] <= previous || event[0] >= r.finishTicks
      || !Number.isInteger(event[1]) || event[1] < 0 || event[1] > 1280
      || !Number.isInteger(event[2]) || event[2] < 0 || event[2] > 720 || typeof event[3] !== 'boolean') {
      throw new Error('Invalid ghost input events');
    }
    previous = event[0];
  }
  const replay = new Replayer(r);
  for (let tick = 0; tick < r.finishTicks; tick++) replay.step();
  if (replay.sim.finishTicks !== r.finishTicks) throw new Error('Ghost finish time does not match replay');
  if (replay.sim.score !== r.score || JSON.stringify(replay.sim.stats) !== JSON.stringify(r.stats)) throw new Error('Ghost score/stats do not match replay');
  return r;
}
export const ghostId = (run: Pick<Run, 'seed' | 'createdAt' | 'name'>) => JSON.stringify([run.seed, run.createdAt, run.name]);
export interface GhostFile { version: 1; pros: Run[]; fans: Run[] }
export function parseGhostFile(text: string): GhostFile {
  if (text.length > 10000000) throw new Error('File exceeds 10 MB');
  const file = JSON.parse(text) as GhostFile;
  if (!file || file.version !== 1 || !Array.isArray(file.pros) || !Array.isArray(file.fans)) throw new Error('Invalid ghost collection');
  return { version: 1, pros: file.pros.map(validateRun), fans: file.fans.map(validateRun) };
}
