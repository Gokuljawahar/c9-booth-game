import Phaser from 'phaser';
import { Recorder, Replayer } from '../sim/recording';
import type { Run } from '../sim/recording';
import { FlickDrill, DisciplineDrill } from '../sim/drills/drills';
import { HZ, DRILL_TICKS } from '../sim/drills/constants';
import { go, FONT, panel, palette } from '../ui/theme';
import { fireHeld } from '../ui/controls';
import { DRILL_NAMES, scoreGaps } from '../analytics';

const LEFT = 40, TOP = 128, SCALE = 0.7;
const INSTRUCTIONS = ['CLICK EACH RIVAL ON THE BEAT. AIM FOR THE CENTRE.', 'FOLLOW THE MOVING RIVAL. NO CLICK REQUIRED.', 'SHOOT THE DIAMOND RIVALS. SPARE THE BLUE SHIELDS.'];
const sx = (x: number) => LEFT + x * SCALE;
const sy = (y: number) => TOP + y * SCALE;

export class RaceScene extends Phaser.Scene {
  private recorder!: Recorder;
  private replay?: Replayer;
  private ghost?: Run;
  private proMode = false;
  private accumulator = 0;
  private countdown = 3000;
  private done = false;
  private graphics!: Phaser.GameObjects.Graphics;
  private tower!: Phaser.GameObjects.Text;
  private gap!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;
  private instruction!: Phaser.GameObjects.Text;
  private nameplate!: Phaser.GameObjects.Text;
  private keys: Phaser.Input.Keyboard.Key[] = [];
  private trail: { x: number; y: number; age: number }[] = [];
  private markers: { x: number; y: number; age: number; ghost: boolean }[] = [];
  constructor() { super('RaceScene'); }
  init(data: { ghost?: Run; seed?: number; proMode?: boolean } = {}): void {
    this.ghost = data.ghost; this.proMode = data.proMode ?? false;
    this.recorder = new Recorder(data.ghost?.seed ?? data.seed ?? 42);
    this.replay = data.ghost ? new Replayer(data.ghost) : undefined;
    this.accumulator = 0; this.countdown = 3000; this.done = false; this.trail = []; this.markers = [];
  }
  create(): void {
    const bg = this.add.graphics();
    panel(bg, 24, 110, 932, 540, palette.panel);
    for (let x = LEFT; x <= 936; x += 56) bg.lineStyle(1, palette.blue, 0.06).lineBetween(x, TOP, x, 632);
    for (let y = TOP; y <= 632; y += 56) bg.lineStyle(1, palette.blue, 0.06).lineBetween(LEFT, y, 936, y);
    panel(bg, 980, 110, 278, 540, palette.panel);
    panel(bg, 980, 110, 278, 36, palette.blue);
    const style = { fontFamily: FONT, fontSize: '24px', color: '#ffffff' };
    this.add.text(40, 61, 'GHOST AIM / HEAD TO HEAD', { ...style, fontSize: '32px' });
    this.add.text(998, 114, 'LIVE CLASSIFICATION', { ...style, fontSize: '21px' });
    this.graphics = this.add.graphics();
    this.tower = this.add.text(1000, 170, '', { ...style, fontSize: '26px', lineSpacing: 12, wordWrap: { width: 235 } });
    this.gap = this.add.text(1000, 510, '', { ...style, fontSize: '25px', lineSpacing: 8 });
    this.count = this.add.text(488, 325, '3', { ...style, fontSize: '106px' }).setOrigin(0.5);
    this.instruction = this.add.text(488, 422, '', { ...style, fontSize: '21px', align: 'center', wordWrap: { width: 770 } }).setOrigin(0.5);
    this.nameplate = this.add.text(0, 0, this.ghost?.name ?? '', { ...style, fontSize: '17px', backgroundColor: '#0b1220', padding: { x: 7, y: 3 } }).setAlpha(0.4).setVisible(Boolean(this.ghost));
    this.add.text(40, 671, 'AIM: MOUSE / TOUCH     FIRE: PRIMARY CLICK / SPACE / ENTER', { ...style, fontSize: '21px', color: '#7190ac' });
    this.keys = this.input.keyboard ? [this.input.keyboard.addKey('SPACE'), this.input.keyboard.addKey('ENTER')] : [];
    this.events.once('shutdown', () => { for (const key of this.keys) this.input.keyboard?.removeKey(key, true, true); });
  }
  update(_time: number, delta: number): void {
    if (this.done) return;
    const session = this.recorder.sim;
    let elapsed = Math.min(delta, 250);
    if (this.countdown > 0) { const used = Math.min(this.countdown, elapsed); this.countdown -= used; elapsed -= used; }
    this.accumulator += elapsed;
    while (this.accumulator >= 1000 / HZ && !session.finished) {
      const p = this.input.activePointer;
      const input = { x: (p.x - LEFT) / SCALE, y: (p.y - TOP) / SCALE,
        down: fireHeld(this.keys.map(key => key.isDown), this.input.manager.pointers) };
      const hits = session.current.hits;
      const ghostHits = this.replay?.sim.current.hits ?? 0;
      this.recorder.step(input); this.replay?.step();
      if (session.current.hits > hits && session.drillIndex !== 1) this.marker(p.x, p.y, false);
      if (this.replay && this.replay.sim.current.hits > ghostHits && session.drillIndex !== 1) {
        const gp = this.replay.sim.pointer; this.marker(sx(gp.x), sy(gp.y), true);
      }
      this.accumulator -= 1000 / HZ;
      if (session.inGap) {
        // Both replays consume the deterministic intermission, then pause for
        // the next drill's visual countdown. The pause is not scored/recorded.
        while (session.inGap) { this.recorder.step(input); this.replay?.step(); }
        this.countdown = 3000; this.accumulator = 0; this.trail = []; break;
      }
    }
    this.draw(delta);
    if (session.finished) {
      this.done = true;
      const run = this.recorder.toRun('Pilot', Date.now());
      go(this, this.proMode ? 'StaffScene' : 'ResultScene', { run, ghost: this.ghost, drillGaps: scoreGaps(run, this.ghost) });
    }
  }
  private marker(x: number, y: number, ghost: boolean): void {
    if (this.markers.length < 24) this.markers.push({ x, y, ghost, age: 0 });
  }
  private crosshair(g: Phaser.GameObjects.Graphics, x: number, y: number, alpha: number): void {
    g.lineStyle(2, palette.white, alpha);
    g.lineBetween(x - 14, y, x - 5, y); g.lineBetween(x + 5, y, x + 14, y);
    g.lineBetween(x, y - 14, x, y - 5); g.lineBetween(x, y + 5, x, y + 14);
    g.fillStyle(palette.white, alpha).fillCircle(x, y, 2);
  }
  private draw(delta: number): void {
    const session = this.recorder.sim; const drill = session.current;
    const g = this.graphics.clear(); const active = this.countdown === 0;
    const t = drill.target; const x = sx(t.x), y = sy(t.y), r = t.radius * SCALE;
    const resolved = (drill instanceof FlickDrill || drill instanceof DisciplineDrill) && !drill.visible;
    if (active) {
      // A faint shared outline remains after a hit; each racer has its own hit state.
      const ally = t.kind === 'ally'; const color = ally ? palette.ally : palette.rival;
      g.lineStyle(2, color, resolved ? 0.2 : 1);
      if (session.drillIndex === 2) {
        const points = ally ? [{x:x-r,y:y-r},{x:x+r,y:y-r},{x:x+r*0.8,y:y+r*0.45},{x,y:y+r},{x:x-r*0.8,y:y+r*0.45}]
          : [{x,y:y-r-5},{x:x+r+5,y},{x,y:y+r+5},{x:x-r-5,y}];
        g.strokePoints(points, true);
      }
      g.strokeCircle(x, y, r).fillStyle(color, resolved ? 0.2 : 1).fillCircle(x, y, 3);
      g.lineStyle(1, color, 0.3).strokeCircle(x, y, r + 6);
    }
    const dt = Math.min(delta, 100) / 1000;
    if (this.replay && active) {
      const p = this.replay.sim.pointer;
      if (this.trail.length >= 30) this.trail.shift();
      this.trail.push({ x: sx(p.x), y: sy(p.y), age: 0 });
      for (const point of this.trail) { point.age += dt; g.fillStyle(palette.white, Math.max(0, 0.22 * (1 - point.age / 0.5))).fillCircle(point.x, point.y, 3); }
      this.crosshair(g, sx(p.x), sy(p.y), 0.4);
      this.nameplate.setPosition(Math.min(800, sx(p.x) + 18), Math.max(128, sy(p.y) - 30));
    }
    this.nameplate.setVisible(Boolean(this.replay) && active);
    for (let i = this.markers.length - 1; i >= 0; i--) {
      const m = this.markers[i]; m.age += dt;
      if (m.age > 0.25) { this.markers.splice(i, 1); continue; }
      g.lineStyle(3, m.ghost ? palette.blue : palette.white, (1 - m.age / 0.25) * (m.ghost ? 0.4 : 1));
      for (const sign of [-1, 1]) {
        g.lineBetween(m.x + sign * 5, m.y + sign * 5, m.x + sign * 13, m.y + sign * 13);
        g.lineBetween(m.x + sign * 5, m.y - sign * 5, m.x + sign * 13, m.y - sign * 13);
      }
    }
    const pointer = this.input.activePointer;
    if (pointer.x >= LEFT && pointer.x <= 936 && pointer.y >= TOP && pointer.y <= 632) this.crosshair(g, pointer.x, pointer.y, 1);
    this.count.setText(active ? '' : String(Math.ceil(this.countdown / 1000)));
    this.instruction.setText(active ? '' : `${DRILL_NAMES[session.drillIndex]}\n${INSTRUCTIONS[session.drillIndex]}`);
    const proScore = this.replay?.sim.score ?? 0; const gap = session.score - proScore;
    this.tower.setText(`${DRILL_NAMES[session.drillIndex]} / ${session.drillIndex + 1} OF 3\n${((DRILL_TICKS - drill.tick) / HZ).toFixed(1)} SEC LEFT\n\nYOU   ${session.score}\n${(this.ghost?.name ?? 'SOLO').slice(0, 22)}\n${this.replay ? proScore + ' PTS' : 'NO RIVAL'}`);
    this.gap.setText(`${this.replay ? (gap >= 0 ? '+' : '') + gap + ' PTS' : 'SOLO SESSION'}\nREACTION ${drill.stats.averageReactionMs.toFixed(0)} MS\nACCURACY ${drill.stats.accuracy.toFixed(1)}%`).setColor(gap >= 0 ? '#99ffbf' : '#ff9f9f');
  }
}
