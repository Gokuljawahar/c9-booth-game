import Phaser from 'phaser';
import { TICKS_PER_SECOND, WORLD_HEIGHT } from '../sim/constants';
import { Recorder, Replayer } from '../sim/recording';
import type { Run } from '../sim/recording';
import { RaceEffects } from '../ui/RaceEffects';
import { RaceSynth } from '../ui/RaceSynth';

export interface RaceData { seed?: number; ghost?: Run; name?: string; proMode?: boolean }
const STEP_MS = 1000 / TICKS_PER_SECOND;
const COUNTDOWN_MS = 3000;
const WIDTH = 1280;
const PLAYER_X = 260;

export class RaceScene extends Phaser.Scene {
  private recorder!: Recorder;
  private replay?: Replayer;
  private ghost?: Run;
  private ghostPositions: number[] = [];
  private ghostGateTicks: (number | null)[] = [];
  private playerName = 'Pilot';
  private proMode = false;
  private accumulator = 0;
  private countdown = COUNTDOWN_MS;
  private graphics!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private gap!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;
  private ghostLabel!: Phaser.GameObjects.Text;
  private space?: Phaser.Input.Keyboard.Key;
  private effects!: RaceEffects;
  private synth!: RaceSynth;
  private world!: Phaser.GameObjects.Container;
  private multiplier!: Phaser.GameObjects.Text;
  private finishDelay = -1;
  private crossedGate = 0;
  private previous = { x: 0, y: WORLD_HEIGHT / 2, gx: 0, gy: WORLD_HEIGHT / 2 };

  constructor() { super('RaceScene'); }

  init(data: RaceData = {}): void {
    this.proMode = data.proMode ?? false;
    this.finishDelay = -1;
    this.crossedGate = 0;
    this.ghost = data.ghost;
    this.recorder = new Recorder(data.ghost?.seed ?? data.seed ?? 42);
    this.replay = data.ghost ? new Replayer(data.ghost) : undefined;
    this.playerName = data.name ?? 'Pilot';
    this.accumulator = 0;
    this.countdown = COUNTDOWN_MS;
    this.previous = { x: 0, y: WORLD_HEIGHT / 2, gx: 0, gy: WORLD_HEIGHT / 2 };
    // Ghost arrival times at the player's distance give a real time gap,
    // including the time lost in stalls, rather than a speed-based estimate.
    this.ghostPositions = [0];
    this.ghostGateTicks = [];
    if (data.ghost) {
      const preview = new Replayer(data.ghost);
      for (let tick = 0; tick < data.ghost.finishTicks; tick++) {
        preview.step();
        this.ghostPositions.push(preview.sim.x);
      }
      this.ghostGateTicks = [...preview.sim.gateTicks];
    }
  }

  create(): void {
    const sky = this.add.graphics();
    for (let y = 0; y < WORLD_HEIGHT; y += 4) {
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        new Phaser.Display.Color(17, 47, 86), new Phaser.Display.Color(96, 182, 203), WORLD_HEIGHT, y);
      sky.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b));
      sky.fillRect(0, y, WIDTH, 4);
    }
    this.world = this.add.container();
    this.graphics = this.add.graphics();
    this.world.add(this.graphics);
    this.effects = new RaceEffects(this.world, this);
    this.synth = new RaceSynth(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : undefined);
    const style = { fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff' };
    this.hud = this.add.text(28, 22, '', style);
    this.multiplier = this.add.text(28, 60, '×1.00', { ...style, fontSize: '40px', color: '#ffd477' });
    this.gap = this.add.text(WIDTH - 28, 22, '', style).setOrigin(1, 0);
    this.count = this.add.text(WIDTH / 2, WORLD_HEIGHT / 2, '3', { ...style, fontSize: '100px' }).setOrigin(0.5);
    this.ghostLabel = this.add.text(0, 0, this.ghost?.name ?? '', { ...style, fontSize: '18px' }).setOrigin(0.5, 1).setAlpha(0.4);
    this.world.add(this.ghostLabel);
    this.add.text(WIDTH / 2, WORLD_HEIGHT - 30, 'Hold mouse, touch or Space to climb · Release to dive', { ...style, fontSize: '18px' }).setOrigin(0.5);
    this.space = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.input.addPointer(1);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.space) this.input.keyboard?.removeKey(this.space, true);
      this.synth.destroy();
    });
  }

  update(_time: number, delta: number): void {
    if (this.finishDelay >= 0) {
      this.drawRace(1);
      const sim = this.recorder.sim;
      this.effects.update(delta, sim.x, sim.y, 0, false);
      this.finishDelay -= Math.min(delta, 250);
      if (this.finishDelay <= 0) this.completeRace();
      return;
    }
    // Discard long background-tab pauses instead of simulating unseen seconds.
    let elapsed = Math.min(delta, 250);
    if (this.countdown > 0) {
      const consumed = Math.min(elapsed, this.countdown);
      this.countdown -= consumed;
      elapsed -= consumed;
      this.count.setText(this.countdown > 0 ? String(Math.ceil(this.countdown / 1000)) : '');
    }
    this.accumulator += elapsed;
    while (this.accumulator >= STEP_MS && !this.recorder.sim.finished) {
      const sim = this.recorder.sim;
      this.previous = { x: sim.x, y: sim.y, gx: this.replay?.sim.x ?? 0, gy: this.replay?.sim.y ?? WORLD_HEIGHT / 2 };
      const pressed = Boolean(this.space?.isDown || this.input.manager.pointers.some(pointer => pointer.isDown));
      const stalled = sim.stallTicks > 0;
      this.recorder.step(pressed);
      if (!stalled && sim.stallTicks > 0) { this.effects.hit(); this.synth.hit(); }
      while (this.crossedGate < sim.course.gates.length && sim.course.gates[this.crossedGate].x <= sim.x) {
        if (sim.gateTicks[this.crossedGate] !== null) {
          const gate = sim.course.gates[this.crossedGate];
          this.effects.gate(gate.x, gate.y); this.synth.gate();
        }
        this.crossedGate++;
      }
      this.replay?.step();
      this.accumulator -= STEP_MS;
    }
    this.drawRace(Math.min(1, this.accumulator / STEP_MS));
    const sim = this.recorder.sim;
    this.effects.update(delta, Phaser.Math.Linear(this.previous.x, sim.x, Math.min(1, this.accumulator / STEP_MS)),
      sim.y, sim.stallTicks ? 0 : sim.speed * sim.multiplier, this.countdown === 0 && !sim.stallTicks);
    if (this.recorder.sim.finished) {
      this.finishDelay = 1600;
      this.effects.finish(sim.x, sim.y); this.synth.finish();
      this.count.setText('FINISH!').setFontSize(72).setColor('#ffd477');
    }
  }

  private completeRace(): void {
      this.scene.start(this.proMode ? 'StaffScene' : 'ResultScene', {
        run: this.recorder.toRun(this.playerName, Date.now()), ghost: this.ghost,
        gateGaps: this.recorder.sim.gateTicks.map((tick, index) => {
          const ghostTick = this.ghostGateTicks[index];
          return tick === null || ghostTick == null ? null : (tick - ghostTick) / TICKS_PER_SECOND;
        }),
      });
  }

  private drawRace(alpha: number): void {
    const sim = this.recorder.sim;
    const x = Phaser.Math.Linear(this.previous.x, sim.x, alpha);
    const y = Phaser.Math.Linear(this.previous.y, sim.y, alpha);
    const offset = x - PLAYER_X;
    const g = this.graphics.clear();
    for (const wall of sim.course.segments) {
      const left = wall.startX - offset;
      const width = wall.endX - wall.startX;
      if (left > WIDTH + 100 || left + width < -100) continue;
      g.fillStyle(0xdff6ff, 0.85);
      g.fillRect(left, 0, width, wall.top);
      g.fillRect(left, WORLD_HEIGHT - wall.bottom, width, wall.bottom);
      // Scallops stay inside the solid wall so the visible edge matches physics.
      g.fillStyle(0xffffff, 0.35);
      for (let cx = left + 30; cx < left + width; cx += 60) {
        g.fillEllipse(cx, wall.top - 17, 64, 34);
        g.fillEllipse(cx, WORLD_HEIGHT - wall.bottom + 17, 64, 34);
      }
    }
    for (const gate of sim.course.gates) {
      const gx = gate.x - offset;
      if (gx < -gate.radius - 100 || gx > WIDTH + gate.radius + 100) continue;
      g.lineStyle(18, 0x89ffe6, 0.1).strokeEllipse(gx, gate.y, 48, gate.radius * 2);
      g.lineStyle(5, 0xaaffea, 0.95).strokeEllipse(gx, gate.y, 48, gate.radius * 2);
    }
    const finishX = sim.course.length - offset;
    g.lineStyle(5, 0xffffff, 0.8).lineBetween(finishX, 0, finishX, WORLD_HEIGHT);
    if (this.replay) {
      const ghostX = Phaser.Math.Linear(this.previous.gx, this.replay.sim.x, alpha) - offset;
      const ghostY = Phaser.Math.Linear(this.previous.gy, this.replay.sim.y, alpha);
      this.drawGlider(ghostX, ghostY, 0xffffff, 0.4);
      this.ghostLabel.setPosition(ghostX, ghostY - 25);
    }
    this.drawGlider(PLAYER_X, y, 0xffd477, 1);
    this.hud.setText(`${(sim.tick / TICKS_PER_SECOND).toFixed(2)} s   ×${sim.multiplier.toFixed(2)}${sim.stallTicks ? '   STALL' : ''}`);
    this.multiplier.setText(`×${sim.multiplier.toFixed(2)}${sim.multiplier >= 3 ? '  MAX CHAIN' : ''}`)
      .setColor(sim.stallTicks ? '#ff9f9f' : sim.multiplier > 1 ? '#99ffe0' : '#ffd477');
    if (this.ghost) {
      let low = 0;
      let high = this.ghostPositions.length - 1;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (this.ghostPositions[mid] < sim.x) low = mid + 1;
        else high = mid;
      }
      const gap = (sim.tick - low) / TICKS_PER_SECOND;
      this.gap.setText(`${gap > 0 ? '+' : ''}${gap.toFixed(2)} s vs ${this.ghost.name}`)
        .setColor(gap <= 0 ? '#99ffbf' : '#ff9f9f');
    } else this.gap.setText('SOLO FLIGHT');
  }

  private drawGlider(x: number, y: number, color: number, alpha: number): void {
    this.graphics.fillStyle(color, alpha);
    this.graphics.fillTriangle(x + 25, y, x - 20, y - 15, x - 8, y);
    this.graphics.fillTriangle(x + 25, y, x - 20, y + 15, x - 8, y);
  }
}
