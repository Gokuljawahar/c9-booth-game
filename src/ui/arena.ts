import type Phaser from 'phaser';
import type { Session } from '../sim/drills/session';
import { palette } from './theme';

export interface ArenaView { left: number; top: number; scale: number }

/** Draws the current target. Rivals and allies differ in outline as well as colour. */
export function drawTarget(g: Phaser.GameObjects.Graphics, session: Session, view: ArenaView, resolved: boolean): void {
  const { target } = session.current;
  const x = view.left + target.x * view.scale;
  const y = view.top + target.y * view.scale;
  const r = target.radius * view.scale;
  const ally = target.kind === 'ally';
  const color = ally ? palette.ally : palette.rival;
  g.lineStyle(2, color, resolved ? 0.2 : 1);
  if (session.drillIndex === 2) {
    const points = ally
      ? [{ x: x - r, y: y - r }, { x: x + r, y: y - r }, { x: x + r * 0.8, y: y + r * 0.45 }, { x, y: y + r }, { x: x - r * 0.8, y: y + r * 0.45 }]
      : [{ x, y: y - r - 5 }, { x: x + r + 5, y }, { x, y: y + r + 5 }, { x: x - r - 5, y }];
    g.strokePoints(points, true);
  }
  g.strokeCircle(x, y, r).fillStyle(color, resolved ? 0.2 : 1).fillCircle(x, y, 3);
  g.lineStyle(1, color, 0.3).strokeCircle(x, y, r + 6);
}

/** True when the current drill's target has already been hit in this session. */
export function isResolved(session: Session): boolean {
  const drill = session.current;
  return 'visible' in drill && !drill.visible;
}

export interface TrailPoint { x: number; y: number; age: number }
const TRAIL_POINTS = 40;
const TRAIL_SECONDS = 0.6;

/** The ghost's glowing crosshair and comet trail, shared by the intro and the duel. */
export function drawGhost(g: Phaser.GameObjects.Graphics, trail: TrailPoint[], x: number, y: number, dt: number): void {
  if (trail.length >= TRAIL_POINTS) trail.shift();
  trail.push({ x, y, age: 0 });
  for (let i = 0; i < trail.length; i++) {
    const point = trail[i];
    point.age += dt;
    const life = Math.max(0, 1 - point.age / TRAIL_SECONDS);
    if (i > 0 && life > 0) g.lineStyle(1 + 7 * life, palette.ghost, 0.55 * life).lineBetween(trail[i - 1].x, trail[i - 1].y, point.x, point.y);
  }
  g.fillStyle(palette.ghost, 0.16).fillCircle(x, y, 26);
  g.lineStyle(3, palette.ghost, 1).strokeCircle(x, y, 13);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.lineBetween(x + dx * 8, y + dy * 8, x + dx * 21, y + dy * 21);
  g.fillStyle(palette.ghost, 1).fillCircle(x, y, 3);
}
