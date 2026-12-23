import Phaser from 'phaser';
import { HZ } from '../sim/drills/constants';
import { Recorder } from '../sim/recording';
import type { Session } from '../sim/drills/session';
import { STORAGE_KEY, storage } from '../storage';

/**
 * Development-only repeated-use check: ?soak=500 plays that many sessions through
 * the real screens with real DOM events. Time is stepped as fast as the machine
 * allows, so 60 simulated steps are one booth second. Not in production builds.
 */
const FRAME = 1000 / HZ;
const STEP_LIMIT = 30000;
const FRAMES_PER_SLICE = 240;
const RENDER_EVERY = 10;

export interface SoakReport {
  done: boolean; target: number; completed: number; saved: number; abandoned: Record<string, number>;
  badResets: number; persistent: boolean; storageKB: number; heapStartMB: number; heapEndMB: number;
  boothHours: number; realMinutes: number; stepMedianMs: number; stepP95Ms: number; errors: string[];
}

/** A scripted aimer. Its recordings are test data and are never shipped as a ghost. */
function aim(session: Session, at: { x: number; y: number }, seed: number): { x: number; y: number; down: boolean } {
  const { target } = session.current;
  const lag = 10 + seed % 15;
  if (session.drillIndex === 1 || session.current.tick % 60 >= lag) {
    at.x += (target.x - at.x) * 0.2; at.y += (target.y - at.y) * 0.2;
  }
  const near = Math.hypot(at.x - target.x, at.y - target.y) < 20;
  const visible = !('visible' in session.current) || session.current.visible;
  return { ...at, down: session.drillIndex !== 1 && near && visible && target.kind === 'rival' && !session.pointer.down };
}
function botRun(name: string) {
  const recorder = new Recorder(42);
  const at = { x: 640, y: 360 };
  while (!recorder.sim.finished) recorder.step(aim(recorder.sim, at, 5));
  return recorder.toRun(name, Date.now());
}

export async function runSoak(game: Phaser.Game): Promise<void> {
  const target = Number(new URLSearchParams(location.search).get('soak')) || 1;
  const heap = () => ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576;
  const report: SoakReport = { done: false, target, completed: 0, saved: 0, abandoned: {}, badResets: 0, persistent: true,
    storageKB: 0, heapStartMB: 0, heapEndMB: 0, boothHours: 0, realMinutes: 0, stepMedianMs: 0, stepP95Ms: 0, errors: [] };
  (window as unknown as { soakReport: SoakReport }).soakReport = report;
  window.addEventListener('error', event => report.errors.push(event.message));
  if (!game.isBooted) await new Promise(resolve => game.events.once('ready', resolve));
  if (!storage.pros().length) storage.savePro(botRun('TEST BOT'));
  game.loop.stop();

  const started = performance.now();
  let clock = started, steps = 0, slice = 0;
  // Phaser's tweens read Date.now(), so it must advance with the simulated clock.
  // It may only move forward, so the simulated booth day opens at 08:00 tomorrow.
  const opening = new Date(Date.now() + 86400000).setHours(8, 0, 0, 0);
  Date.now = () => opening + Math.floor(clock - started);
  const savedSessions = () => (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"fans":[]}') as { fans: unknown[] }).fans.length;
  const before = savedSessions();
  const costs: number[] = [];
  const breathe = () => new Promise<void>(resolve => { const c = new MessageChannel(); c.port1.onmessage = () => resolve(); c.port2.postMessage(0); });
  const step = async () => {
    clock += FRAME; steps++;
    const t = performance.now();
    // Every step runs full game logic; drawing every tenth keeps long checks practical.
    if (steps % RENDER_EVERY === 0) { game.step(clock, FRAME); costs.push(performance.now() - t); }
    else game.headlessStep(clock, FRAME);
    if (++slice >= FRAMES_PER_SLICE) { slice = 0; await breathe(); }
  };
  const active = () => game.scene.getScenes(true)[0]?.sys.settings.key;
  const until = async (key: string) => {
    for (let i = 0; i < STEP_LIMIT; i++) { if (active() === key) return; await step(); }
    throw new Error(`Stuck on ${active()} waiting for ${key}`);
  };
  const wait = async (frames: number) => { for (let i = 0; i < frames; i++) await step(); };
  const key = (name: string, on: EventTarget = window) => {
    on.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    on.dispatchEvent(new KeyboardEvent('keyup', { key: name, bubbles: true, cancelable: true }));
  };
  let held = false;
  const point = (x: number, y: number, down: boolean) => {
    const box = game.canvas.getBoundingClientRect();
    const at = { clientX: box.left + (40 + x * 0.7) * box.width / 1280, clientY: box.top + (128 + y * 0.7) * box.height / 720, bubbles: true };
    game.canvas.dispatchEvent(new MouseEvent('mousemove', { ...at, buttons: held ? 1 : 0 }));
    window.dispatchEvent(new Event('pointermove'));
    if (down !== held) { game.canvas.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { ...at, button: 0, buttons: down ? 1 : 0 })); held = down; }
  };
  const abandon = async (name: string) => { report.abandoned[name] = (report.abandoned[name] ?? 0) + 1; await until('AttractScene'); };

  try {
    await until('AttractScene');
    for (let i = 0; report.completed < target; i++) {
      await wait(30);
      key('Enter'); await until('PickRivalScene'); await wait(20);
      if (i % 10 === 3) { await abandon('PickRivalScene'); continue; }
      key('Enter'); await until('RaceScene');
      const race = game.scene.getScene('RaceScene') as unknown as { recorder: Recorder };
      const session = race.recorder.sim;
      if (session.tick !== 0 || session.score !== 0) report.badResets++;
      const walkAway = i % 10 === 7 ? 600 + i % 1500 : Infinity;
      const at = { x: 640, y: 360 };
      let frames = 0;
      while (active() === 'RaceScene' && frames++ < STEP_LIMIT) {
        if (session.tick < walkAway) { const p = aim(session, at, i); point(p.x, p.y, p.down); }
        else if (held) point(at.x, at.y, false);
        await step();
      }
      if (held) point(at.x, at.y, false);
      if (walkAway !== Infinity) { await abandon('RaceScene'); continue; }
      await until('ResultScene'); await wait(30);
      if (report.completed % 10 === 5) { report.completed++; await abandon('ResultScene'); continue; }
      const input = document.querySelector<HTMLInputElement>('input[aria-label="Three-letter initials"]');
      if (!input || input.value !== 'AAA') { report.badResets++; }
      if (input) { input.value = 'BOT'; input.dispatchEvent(new Event('input', { bubbles: true })); key('Enter', input); }
      report.completed++;
      await until('AttractScene');
      if (report.completed === 20) report.heapStartMB = Math.round(heap());
    }
  } catch (error) { report.errors.push(String(error)); }
  costs.sort((a, b) => a - b);
  report.saved = savedSessions() - before;
  report.persistent = storage.persistent;
  report.storageKB = Math.round((localStorage.getItem(STORAGE_KEY)?.length ?? 0) / 1024);
  report.heapEndMB = Math.round(heap());
  report.boothHours = +(steps / HZ / 3600).toFixed(1);
  report.realMinutes = +((performance.now() - started) / 60000).toFixed(1);
  report.stepMedianMs = +(costs[Math.floor(costs.length / 2)] ?? 0).toFixed(2);
  report.stepP95Ms = +(costs[Math.floor(costs.length * 0.95)] ?? 0).toFixed(2);
  report.done = true;
  console.log('SOAK', JSON.stringify(report));
}
