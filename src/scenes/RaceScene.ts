import Phaser from 'phaser';
import { Recorder, Replayer } from '../sim/recording';
import type { Run } from '../sim/recording';
import { DisciplineDrill } from '../sim/drills/drills';
import { go, FONT } from '../ui/broadcast';

/** Functional V2-1 harness; broadcast drill presentation follows in V2-2. */
export class RaceScene extends Phaser.Scene {
  private recorder!: Recorder;
  private replay?: Replayer;
  private ghost?: Run;
  private proMode = false;
  private accumulator = 0;
  private graphics!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  constructor() { super('RaceScene'); }
  init(data: { ghost?: Run; seed?: number; proMode?: boolean } = {}): void {
    this.ghost = data.ghost; this.proMode = data.proMode ?? false;
    this.recorder = new Recorder(data.ghost?.seed ?? data.seed ?? 42);
    this.replay = data.ghost ? new Replayer(data.ghost) : undefined; this.accumulator = 0;
  }
  create(): void {
    this.graphics = this.add.graphics();
    this.hud = this.add.text(40, 65, '', { fontFamily: FONT, fontSize: '28px' });
    this.add.text(40, 665, 'AIM WITH POINTER / CLICK TO HIT / TRACK WITHOUT CLICKING', { fontFamily: FONT, fontSize: '22px' });
  }
  update(_time: number, delta: number): void {
    this.accumulator += Math.min(delta, 250);
    const session = this.recorder.sim;
    while (this.accumulator >= 1000 / 60 && !session.finished) {
      const p = this.input.activePointer;
      this.recorder.step({ x: p.x, y: p.y, down: p.isDown && p.primaryDown }); this.replay?.step();
      this.accumulator -= 1000 / 60;
    }
    const g = this.graphics.clear(); const drill = session.current;
    if (!session.inGap && (!(drill instanceof DisciplineDrill) || drill.visible)) {
      const t = drill.target;
      g.lineStyle(4, t.kind === 'ally' ? 0x3dd6ff : 0xff4655).strokeCircle(t.x, t.y, t.radius);
      g.fillStyle(t.kind === 'ally' ? 0x3dd6ff : 0xff4655).fillCircle(t.x, t.y, 4);
    }
    if (this.replay) { const p = this.replay.sim.pointer; g.lineStyle(2, 0xffffff, 0.4).strokeCircle(p.x, p.y, 12); }
    this.hud.setText(`${['FLICK', 'TRACK', 'DISCIPLINE'][session.drillIndex]} / ${session.score} PTS / ${session.inGap ? 'NEXT DRILL' : ((1200 - drill.tick) / 60).toFixed(1) + ' SEC'}`);
    if (session.finished) go(this, this.proMode ? 'StaffScene' : 'ResultScene', { run: this.recorder.toRun('Pilot', Date.now()), ghost: this.ghost });
  }
}
