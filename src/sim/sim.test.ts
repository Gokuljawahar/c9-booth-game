import { describe, expect, it } from 'vitest';
import { BASE_SPEED, COURSE_LENGTH, STALL_TICKS, WORLD_HEIGHT } from './constants';
import { generateCourse } from './course';
import { Rng } from './rng';
import { Sim } from './sim';

describe('deterministic simulation', () => {
  it('replays a recorded input sequence through the finish with identical state', () => {
    const recorded = new Sim(12345);
    const inputs: boolean[] = [];
    for (let tick = 0; tick < 20000 && !recorded.finished; tick++) {
      const pressed = recorded.y > WORLD_HEIGHT / 2;
      inputs.push(pressed);
      recorded.step(pressed);
    }
    expect(recorded.finished).toBe(true);
    expect(recorded.finishTicks).toBe(inputs.length);
    const replay = new Sim(12345);
    for (const pressed of inputs) replay.step(pressed);
    expect(replay).toEqual(recorded);
    expect(replay.finishTicks).toBe(recorded.finishTicks);
    expect(recorded.gateTicks.some(tick => tick !== null)).toBe(true);
    replay.step(true);
    expect(replay).toEqual(recorded);
  });

  it('generates repeatable courses and bounded random numbers', () => {
    expect(generateCourse(42)).toEqual(generateCourse(42));
    expect(generateCourse(42)).not.toEqual(generateCourse(43));
    expect(generateCourse(42).length).toBe(COURSE_LENGTH);
    const rng = new Rng(42);
    for (let i = 0; i < 1000; i++) {
      const value = rng.range(-10, 10);
      expect(value).toBeGreaterThanOrEqual(-10);
      expect(value).toBeLessThan(10);
    }
  });

  it('builds speed diving and spends it climbing with gradual steering', () => {
    const dive = new Sim(1);
    const climb = new Sim(1);
    for (let tick = 0; tick < 30; tick++) {
      dive.step(false);
      climb.step(true);
    }
    expect(dive.speed).toBeGreaterThan(BASE_SPEED);
    expect(climb.speed).toBeLessThan(BASE_SPEED);
    expect(climb.velocityY).toBeLessThan(0);
    climb.step(false);
    expect(climb.velocityY).toBeLessThan(0);
  });

  it('stalls for exactly 60 ticks after a wall hit and still finishes', () => {
    const sim = new Sim(42);
    while (sim.stallTicks === 0) sim.step(false);
    expect(sim.stallTicks).toBe(STALL_TICKS);
    expect(sim.multiplier).toBe(1);
    const x = sim.x;
    for (let tick = 0; tick < STALL_TICKS; tick++) sim.step(false);
    expect(sim.x).toBe(x);
    expect(sim.stallTicks).toBe(0);
    sim.step(false);
    expect(sim.x).toBeGreaterThan(x);
    while (!sim.finished && sim.tick < 300000) sim.step(false);
    expect(sim.finished).toBe(true);
  });
});
