import Phaser from 'phaser';
import { Replayer } from '../sim/recording';
import { storage } from '../storage';
import { TICKS_PER_SECOND } from '../sim/constants';
import { FONT, BLUE, panel, go, palette, GHOST_TEXT } from '../ui/theme';
import { drawGhost, drawTarget, isResolved } from '../ui/arena';
import type { TrailPoint } from '../ui/arena';
import { Burst } from '../ui/Burst';

const VIEW = { left: 622, top: 96, scale: 0.48 };

export class AttractScene extends Phaser.Scene {
  private ghost?: Replayer;
  private ghostIndex = 0;
  private trail: TrailPoint[] = [];
  private burst = new Burst();
  private graphics!: Phaser.GameObjects.Graphics;
  private accumulator = 0;
  private nameplate!: Phaser.GameObjects.Text;
  private caption!: Phaser.GameObjects.Text;
  constructor() { super('AttractScene'); }
  create(): void {
    this.accumulator = 0; this.ghostIndex = 0; this.burst = new Burst();
    const arena = this.add.graphics();
    arena.fillStyle(palette.panel).fillRect(VIEW.left, VIEW.top, 1280 * VIEW.scale, 720 * VIEW.scale);
    arena.lineStyle(2, BLUE, 0.5).strokeRect(VIEW.left, VIEW.top, 1280 * VIEW.scale, 720 * VIEW.scale);
    this.graphics = this.add.graphics();
    this.nameplate = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '20px', color: '#0b1220', backgroundColor: GHOST_TEXT, padding: { x: 8, y: 3 } });
    this.caption = this.add.text(VIEW.left, 446, '', { fontFamily: FONT, fontSize: '21px', color: GHOST_TEXT });
    this.nextGhost();
    this.add.text(62, 100, 'GHOST AIM / BOOTH CHALLENGE', { fontFamily: FONT, fontSize: '24px', color: '#00aeef' });
    this.add.text(56, 144, 'BEAT\nTHE PROS.', { fontFamily: FONT, fontSize: '112px', lineSpacing: -24, color: '#ffffff' });
    this.add.text(64, 390, 'THE PROS LEFT. THEIR GHOSTS DIDN’T.', { fontFamily: FONT, fontSize: '25px', color: '#7190ac' });
    this.add.text(64, 445, `${String(storage.wins()).padStart(3, '0')} / FANS BEAT THE PROS TODAY`, { fontFamily: FONT, fontSize: '22px', color: '#00aeef' });
    const board = storage.leaderboard().slice(0, 3);
    this.add.text(VIEW.left, 482, 'TODAY / LEADERBOARD', { fontFamily: FONT, fontSize: '22px', color: '#7190ac' });
    const rows = board.length ? board : [null];
    rows.forEach((result, index) => {
      const row = this.add.container(1320, 514 + index * 58);
      const frame = this.add.graphics(); panel(frame, 0, 0, 365, 52, 0x14263c); panel(frame, 0, 0, 5, 52, BLUE);
      const text = this.add.text(18, 12, result ? `${String(index + 1).padStart(2, '0')}   ${result.run.name}           ${result.run.score.toFixed(0)}` : 'NO SCORES YET / SET THE BENCHMARK', { fontFamily: FONT, fontSize: '24px' });
      row.add([frame, text]);
      this.tweens.add({ targets: row, x: VIEW.left, duration: 650, delay: index * 110 + 200, ease: 'Cubic.easeOut' });
    });
    this.add.text(64, 609, '[ ENTER ]  START YOUR RUN', { fontFamily: FONT, fontSize: '36px', color: '#ffffff' });
    this.add.text(64, 660, 'ANY KEY / CLICK / TOUCH TO START', { fontFamily: FONT, fontSize: '19px', color: '#7190ac' });
    const start = () => go(this, 'PickRivalScene');
    // Clicks on the sound control must not start a run.
    const press = (_pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => { if (!over.length) start(); };
    const keydown = (event: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key) || event.repeat) return;
      if (event.shiftKey && event.key.toLowerCase() === 'p') go(this, 'StaffScene');
      else if (event.shiftKey && event.key.toLowerCase() === 'a') go(this, 'AnalyticsScene');
      else if (!['f', 'm'].includes(event.key.toLowerCase())) start();
    };
    this.input.on('pointerdown', press); this.input.keyboard?.on('keydown', keydown);
    this.events.once('shutdown', () => { this.input.off('pointerdown', press); this.input.keyboard?.off('keydown', keydown); });
  }
  /** Cycles through saved rivals, one real run at a time. */
  private nextGhost(): void {
    const rivals = storage.rivals();
    const run = rivals[this.ghostIndex++ % Math.max(1, rivals.length)];
    this.ghost = run && new Replayer(run);
    this.trail = [];
    this.nameplate.setText(run?.name.toUpperCase() ?? '').setVisible(Boolean(run));
    this.caption.setText(run ? `REPLAY / ${run.name.toUpperCase()}'S REAL RUN / ${run.score} PTS` : 'NO GHOST RECORDED YET / SET THE FIRST SCORE');
  }
  update(_time: number, delta: number): void {
    const g = this.graphics.clear();
    if (!this.ghost) return;
    const { sim } = this.ghost;
    const at = () => ({ x: VIEW.left + sim.pointer.x * VIEW.scale, y: VIEW.top + sim.pointer.y * VIEW.scale });
    this.accumulator += Math.min(delta, 250);
    while (this.accumulator >= 1000 / TICKS_PER_SECOND) {
      this.accumulator -= 1000 / TICKS_PER_SECOND;
      const hits = sim.current.hits;
      this.ghost.step();
      if (sim.current.hits > hits && sim.drillIndex !== 1) this.burst.add(at().x, at().y, 14, palette.ghost);
      while (sim.inGap) this.ghost.step(); // Skip the pause between drills.
    }
    if (sim.finished) { this.nextGhost(); return; }
    const dt = Math.min(delta, 100) / 1000;
    const { x, y } = at();
    drawTarget(g, sim, VIEW, isResolved(sim));
    drawGhost(g, this.trail, x, y, dt);
    this.burst.draw(g, dt);
    this.nameplate.setPosition(Math.min(1240 - this.nameplate.width, x + 24), Math.max(VIEW.top + 4, y - 40));
  }
}
