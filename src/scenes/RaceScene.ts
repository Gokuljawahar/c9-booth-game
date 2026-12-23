import Phaser from 'phaser';
import { Recorder, Replayer } from '../sim/recording';
import type { Run } from '../sim/recording';
import { ALLY_PENALTY, HZ, DRILL_TICKS, POPUP_TICKS } from '../sim/drills/constants';
import { go, FONT, panel, palette, GHOST_TEXT } from '../ui/theme';
import { drawGhost, drawTarget, isResolved } from '../ui/arena';
import type { TrailPoint } from '../ui/arena';
import { Burst } from '../ui/Burst';
import { DrillSynth } from '../ui/DrillSynth';
import { returnWhenIdle } from '../ui/idle';
import { fireHeld } from '../ui/controls';
import { DRILL_NAMES, scoreGaps } from '../analytics';

const LEFT = 40, TOP = 128, SCALE = 0.7;
const INSTRUCTIONS = ['CLICK EACH RIVAL ON THE BEAT. AIM FOR THE CENTRE.', 'FOLLOW THE MOVING RIVAL. NO CLICK REQUIRED.', 'SHOOT THE DIAMOND RIVALS. SPARE THE BLUE SHIELDS.'];
const VIEW = { left: LEFT, top: TOP, scale: SCALE };
const BAR = { x: 40, y: 52, width: 1218, height: 40 };
const FULL_SWING = 4000; // Points of lead that push the score bar to its edge.
const ABANDON_MS = 15000;
const FINISH_MS = 1500;
const STREAKS = [3, 5, 10];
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
  private trail: TrailPoint[] = [];
  private burst = new Burst();
  private synth!: DrillSynth;
  private duel!: Phaser.GameObjects.Text;
  private callout!: Phaser.GameObjects.Text;
  private barYou!: Phaser.GameObjects.Text;
  private barGhost!: Phaser.GameObjects.Text;
  private barShare = 0.5;
  private leader = 0;
  private streak = 0;
  private beat = -1;
  private playerHitTick: number | null = null;
  private ghostHitTick: number | null = null;
  private lastCount = 0;
  private finishing = 0;
  private markers: { x: number; y: number; age: number; ghost: boolean }[] = [];
  constructor() { super('RaceScene'); }
  init(data: { ghost?: Run; seed?: number; proMode?: boolean } = {}): void {
    this.ghost = data.ghost; this.proMode = data.proMode ?? false;
    this.recorder = new Recorder(data.ghost?.seed ?? data.seed ?? 42);
    this.replay = data.ghost ? new Replayer(data.ghost) : undefined;
    this.accumulator = 0; this.countdown = 3000; this.done = false; this.trail = []; this.markers = [];
    this.burst = new Burst(); this.barShare = 0.5; this.leader = 0; this.streak = 0; this.beat = -1;
    this.playerHitTick = null; this.ghostHitTick = null; this.lastCount = 0; this.finishing = 0;
  }
  create(): void {
    const bg = this.add.graphics();
    panel(bg, 24, 110, 932, 540, palette.panel);
    for (let x = LEFT; x <= 936; x += 56) bg.lineStyle(1, palette.blue, 0.06).lineBetween(x, TOP, x, 632);
    for (let y = TOP; y <= 632; y += 56) bg.lineStyle(1, palette.blue, 0.06).lineBetween(LEFT, y, 936, y);
    panel(bg, 980, 110, 278, 540, palette.panel);
    panel(bg, 980, 110, 278, 36, palette.blue);
    const style = { fontFamily: FONT, fontSize: '24px', color: '#ffffff' };
    if (!this.ghost) this.add.text(40, 55, this.proMode ? 'STAFF / RECORDING A GHOST' : 'SOLO RUN', { ...style, fontSize: '32px' });
    this.add.text(998, 114, 'LIVE CLASSIFICATION', { ...style, fontSize: '21px' });
    this.graphics = this.add.graphics();
    this.tower = this.add.text(1000, 170, '', { ...style, fontSize: '26px', lineSpacing: 12, wordWrap: { width: 235 } });
    this.gap = this.add.text(1000, 510, '', { ...style, fontSize: '25px', lineSpacing: 8 });
    this.barYou = this.add.text(BAR.x + 18, BAR.y + 4, '', { ...style, fontSize: '27px', color: '#0b1220' }).setDepth(5);
    this.barGhost = this.add.text(BAR.x + BAR.width - 18, BAR.y + 4, '', { ...style, fontSize: '27px', color: '#0b1220' }).setOrigin(1, 0).setDepth(5);
    this.duel = this.add.text(0, 0, '', { ...style, fontSize: '24px', backgroundColor: '#0b1220', padding: { x: 8, y: 3 } }).setOrigin(0.5).setAlpha(0).setDepth(6);
    this.callout = this.add.text(488, 180, '', { ...style, fontSize: '54px' }).setOrigin(0.5).setAlpha(0).setDepth(6);
    this.synth = new DrillSynth(this);
    returnWhenIdle(this, ABANDON_MS, () => this.finishing > 0);
    this.count = this.add.text(488, 325, '3', { ...style, fontSize: '106px' }).setOrigin(0.5);
    this.instruction = this.add.text(488, 422, '', { ...style, fontSize: '21px', align: 'center', wordWrap: { width: 770 } }).setOrigin(0.5);
    this.nameplate = this.add.text(0, 0, this.ghost?.name.toUpperCase() ?? '', { ...style, fontSize: '22px', color: '#0b1220', backgroundColor: GHOST_TEXT, padding: { x: 8, y: 3 } }).setVisible(Boolean(this.ghost));
    this.add.text(40, 671, 'AIM: MOUSE / TOUCH     FIRE: PRIMARY CLICK / SPACE / ENTER', { ...style, fontSize: '21px', color: '#7190ac' });
    this.keys = this.input.keyboard ? [this.input.keyboard.addKey('SPACE'), this.input.keyboard.addKey('ENTER')] : [];
    this.events.once('shutdown', () => { this.synth.destroy(); for (const key of this.keys) this.input.keyboard?.removeKey(key, true, true); });
  }
  update(_time: number, delta: number): void {
    if (this.done) return;
    if (this.finishing > 0) {
      this.finishing -= Math.min(delta, 250);
      this.draw(delta);
      if (this.finishing <= 0) this.complete();
      return;
    }
    const session = this.recorder.sim;
    let elapsed = Math.min(delta, 250);
    if (this.countdown > 0) { const used = Math.min(this.countdown, elapsed); this.countdown -= used; elapsed -= used; }
    const count = Math.ceil(this.countdown / 1000);
    if (count !== this.lastCount) { this.lastCount = count; this.synth.countdown(count === 0); }
    this.accumulator += elapsed;
    while (this.accumulator >= 1000 / HZ && !session.finished) {
      const p = this.input.activePointer;
      const input = { x: (p.x - LEFT) / SCALE, y: (p.y - TOP) / SCALE,
        down: fireHeld(this.keys.map(key => key.isDown), this.input.manager.pointers) };
      const { hits, misses, score, tick } = session.current;
      const ghostHits = this.replay?.sim.current.hits ?? 0;
      this.startBeat(session.drillIndex * DRILL_TICKS + Math.floor(tick / POPUP_TICKS));
      const target = { x: sx(session.current.target.x), y: sy(session.current.target.y) };
      this.recorder.step(input); this.replay?.step();
      if (session.drillIndex !== 1) {
        const now = session.current;
        if (now.hits > hits) this.playerHit(tick, target);
        else if (now.score <= score - ALLY_PENALTY) { this.streak = 0; this.synth.ally(); this.cameras.main.shake(140, 0.006); this.show(`ALLY HIT  -${ALLY_PENALTY}`, '#ff4655'); }
        else if (now.misses > misses) { this.streak = 0; this.synth.miss(); }
      }
      if (session.current.hits > hits && session.drillIndex !== 1) this.marker(p.x, p.y, false);
      if (this.replay && this.replay.sim.current.hits > ghostHits && session.drillIndex !== 1) {
        const gp = this.replay.sim.pointer; this.marker(sx(gp.x), sy(gp.y), true); this.ghostHit(tick, target);
      }
      this.checkLead();
      this.accumulator -= 1000 / HZ;
      if (session.inGap) {
        // Both replays consume the deterministic intermission, then pause for
        // the next drill's visual countdown. The pause is not scored/recorded.
        while (session.inGap) { this.recorder.step(input); this.replay?.step(); }
        this.countdown = 3000; this.accumulator = 0; this.trail = []; this.streak = 0; break;
      }
    }
    this.draw(delta);
    if (session.finished) {
      const won = !this.replay || session.score > this.replay.sim.score;
      this.finishing = FINISH_MS;
      this.synth.finish(won);
      this.burst.add(488, 380, won ? 140 : 40, won ? palette.white : palette.ghost);
      this.show(!this.replay ? 'FINISHED' : won ? 'YOU WIN' : session.score === this.replay.sim.score ? 'DEAD HEAT' : 'GHOST WINS', won ? '#ffffff' : GHOST_TEXT, FINISH_MS);
    }
  }
  private complete(): void {
    this.done = true;
    const run = this.recorder.toRun('Pilot', Date.now());
    go(this, this.proMode ? 'StaffScene' : 'ResultScene', { run, ghost: this.ghost, drillGaps: scoreGaps(run, this.ghost) });
  }
  private startBeat(beat: number): void {
    if (beat === this.beat) return;
    this.beat = beat; this.playerHitTick = null; this.ghostHitTick = null;
  }
  private playerHit(tick: number, target: { x: number; y: number }): void {
    this.playerHitTick = tick; this.streak++;
    this.synth.hit(this.streak);
    this.burst.add(target.x, target.y, 18, palette.white);
    if (STREAKS.includes(this.streak)) { this.synth.streak(); this.show(`${this.streak} IN A ROW`, '#ffffff'); }
    if (this.replay) this.showDuel(target);
  }
  private ghostHit(tick: number, target: { x: number; y: number }): void {
    this.ghostHitTick = tick;
    this.synth.ghostHit();
    this.burst.add(target.x, target.y, 14, palette.ghost);
    this.showDuel(target);
  }
  /** Says at the target who got there first and, once both have hit it, by how much. */
  private showDuel(target: { x: number; y: number }): void {
    const you = this.playerHitTick, ghost = this.ghostHitTick;
    const youFirst = ghost === null || (you !== null && you < ghost);
    const tie = you !== null && you === ghost;
    const lead = you !== null && ghost !== null && !tie ? `  BY ${Math.round(Math.abs(you - ghost) * 1000 / HZ)} MS` : '';
    const name = this.ghost?.name.toUpperCase().slice(0, 22) ?? '';
    this.duel.setText(tie ? 'SAME TIME' : `${youFirst ? 'YOU' : name} FIRST${lead}`).setColor(youFirst || tie ? '#ffffff' : GHOST_TEXT)
      .setPosition(Phaser.Math.Clamp(target.x, 170, 806), target.y > 220 ? target.y - 56 : target.y + 56).setAlpha(1);
    this.tweens.killTweensOf(this.duel);
    this.tweens.add({ targets: this.duel, alpha: 0, delay: 550, duration: 250 });
  }
  private checkLead(): void {
    if (!this.replay) return;
    const leader = Math.sign(this.recorder.sim.score - this.replay.sim.score);
    if (leader === 0 || leader === this.leader) return;
    const first = this.leader === 0;
    this.leader = leader;
    if (first) return;
    this.synth.lead(leader > 0);
    this.show(leader > 0 ? 'LEAD TAKEN' : 'LEAD LOST', leader > 0 ? '#99ffbf' : GHOST_TEXT);
  }
  private show(text: string, color: string, hold = 700): void {
    this.tweens.killTweensOf(this.callout);
    this.callout.setText(text).setColor(color).setAlpha(1).setScale(1.3);
    this.tweens.add({ targets: this.callout, scale: 1, duration: 140, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: this.callout, alpha: 0, delay: hold, duration: 250 });
  }
  /** Two-sided bar: whoever leads takes more of it. */
  private drawBar(g: Phaser.GameObjects.Graphics, you: number, ghost: number, dt: number): void {
    const goal = 0.5 + Phaser.Math.Clamp((you - ghost) / FULL_SWING, -1, 1) * 0.3;
    this.barShare += (goal - this.barShare) * (1 - Math.exp(-dt * 8));
    const split = BAR.x + BAR.width * this.barShare;
    g.fillStyle(palette.white).fillRect(BAR.x, BAR.y, split - BAR.x - 3, BAR.height);
    g.fillStyle(palette.ghost).fillRect(split + 3, BAR.y, BAR.x + BAR.width - split - 3, BAR.height);
    this.barYou.setText(`YOU  ${you}`);
    this.barGhost.setText(`${ghost}  ${(this.ghost?.name ?? '').toUpperCase().slice(0, 24)}`);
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
    const g = this.graphics.clear(); const active = this.countdown === 0 && this.finishing <= 0;
    // A faint shared outline remains after a hit; each racer has its own hit state.
    if (active) drawTarget(g, session, VIEW, isResolved(session));
    if (active && session.drillIndex === 1) {
      // Tracking has no hits, so rings show who is on the target right now.
      const on = (pointer: { x: number; y: number }) => Math.hypot(pointer.x - drill.target.x, pointer.y - drill.target.y) <= drill.target.radius;
      const tx = sx(drill.target.x), ty = sy(drill.target.y), r = drill.target.radius * SCALE;
      if (on(session.pointer)) g.lineStyle(5, palette.white, 1).strokeCircle(tx, ty, r + 5);
      if (this.replay && on(this.replay.sim.pointer)) g.lineStyle(5, palette.ghost, 1).strokeCircle(tx, ty, r + 13);
    }
    const dt = Math.min(delta, 100) / 1000;
    if (this.replay && active) {
      const p = this.replay.sim.pointer;
      drawGhost(g, this.trail, sx(p.x), sy(p.y), dt);
      this.nameplate.setPosition(Math.min(930 - this.nameplate.width, sx(p.x) + 26), Math.max(TOP, sy(p.y) - 44));
    }
    this.nameplate.setVisible(Boolean(this.replay) && active);
    for (let i = this.markers.length - 1; i >= 0; i--) {
      const m = this.markers[i]; m.age += dt;
      if (m.age > 0.25) { this.markers.splice(i, 1); continue; }
      g.lineStyle(3, m.ghost ? palette.ghost : palette.white, 1 - m.age / 0.25);
      for (const sign of [-1, 1]) {
        g.lineBetween(m.x + sign * 5, m.y + sign * 5, m.x + sign * 13, m.y + sign * 13);
        g.lineBetween(m.x + sign * 5, m.y - sign * 5, m.x + sign * 13, m.y - sign * 13);
      }
    }
    const pointer = this.input.activePointer;
    if (pointer.x >= LEFT && pointer.x <= 936 && pointer.y >= TOP && pointer.y <= 632) this.crosshair(g, pointer.x, pointer.y, 1);
    this.burst.draw(g, dt);
    if (this.replay) this.drawBar(g, session.score, this.replay.sim.score, dt);
    this.count.setText(this.countdown > 0 ? String(Math.ceil(this.countdown / 1000)) : '');
    const intro = this.ghost && session.drillIndex === 0 ? `YOU'RE PLAYING ${this.ghost.name.toUpperCase()}'S REAL RUN\n` : '';
    this.instruction.setText(this.countdown <= 0 ? '' : `${intro}${DRILL_NAMES[session.drillIndex]}\n${INSTRUCTIONS[session.drillIndex]}`);
    const proScore = this.replay?.sim.score ?? 0; const gap = session.score - proScore;
    this.tower.setText(`${DRILL_NAMES[session.drillIndex]} / ${session.drillIndex + 1} OF 3\n${((DRILL_TICKS - drill.tick) / HZ).toFixed(1)} SEC LEFT\n\nYOU   ${session.score}\n${(this.ghost?.name ?? 'SOLO').slice(0, 22)}\n${this.replay ? proScore + ' PTS' : 'NO RIVAL'}`);
    this.gap.setText(`${this.replay ? (gap >= 0 ? '+' : '') + gap + ' PTS' : 'SOLO SESSION'}\nREACTION ${drill.stats.averageReactionMs.toFixed(0)} MS\nACCURACY ${drill.stats.accuracy.toFixed(1)}%`).setColor(gap >= 0 ? '#99ffbf' : '#ff9f9f');
  }
}
