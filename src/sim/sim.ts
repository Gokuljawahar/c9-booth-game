import {
  BASE_SPEED, DT, ENERGY_TRANSFER, MAX_MULTIPLIER, MAX_SPEED, MIN_SPEED,
  MULTIPLIER_STEP, PLAYER_RADIUS, SPEED_RECOVERY, STALL_TICKS,
  STEERING_RESPONSE, VERTICAL_SPEED, WALL_SEPARATION, WORLD_HEIGHT,
} from './constants';
import { generateCourse } from './course';
import type { Course } from './course';

export class Sim {
  readonly course: Course;
  /** Null means missed or not yet reached; indices match course.gates. */
  readonly gateTicks: (number | null)[];
  tick = 0;
  x = 0;
  y = WORLD_HEIGHT / 2;
  speed = BASE_SPEED;
  velocityY = 0;
  multiplier = 1;
  stallTicks = 0;
  finished = false;
  finishTicks: number | null = null;
  private nextGate = 0;

  constructor(seed: number) {
    this.course = generateCourse(seed);
    this.gateTicks = this.course.gates.map(() => null);
  }

  /** One call advances exactly one tick. Finished simulations are immutable. */
  step(pressed: boolean): void {
    if (this.finished) return;
    this.tick++;
    if (this.stallTicks > 0) {
      this.stallTicks--;
      return;
    }

    const previousX = this.x;
    const previousY = this.y;
    const target = pressed ? -VERTICAL_SPEED : VERTICAL_SPEED;
    this.velocityY += (target - this.velocityY) * STEERING_RESPONSE * DT;
    this.y += this.velocityY * DT;
    this.speed += (this.velocityY * ENERGY_TRANSFER
      + (BASE_SPEED - this.speed) * SPEED_RECOVERY) * DT;
    this.speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, this.speed));
    this.x = Math.min(this.course.length, this.x + this.speed * this.multiplier * DT);

    // Check every wall interval crossed, including a change in wall thickness.
    let hit = false;
    for (const wall of this.course.segments) {
      if (wall.endX < previousX || wall.startX > this.x) continue;
      const start = Math.max(0, (wall.startX - previousX) / (this.x - previousX));
      const end = Math.min(1, (wall.endX - previousX) / (this.x - previousX));
      const yStart = previousY + (this.y - previousY) * start;
      const yEnd = previousY + (this.y - previousY) * end;
      const top = wall.top + PLAYER_RADIUS;
      const bottom = WORLD_HEIGHT - wall.bottom - PLAYER_RADIUS;
      // Entering a thicker segment can also put the glider inside a wall.
      // Merely starting on a boundary while moving away is not an impact.
      const entersTop = yStart < top || (yEnd <= top && yEnd < yStart);
      const entersBottom = yStart > bottom || (yEnd >= bottom && yEnd > yStart);
      if (entersTop || entersBottom) {
        this.y = Math.max(top + WALL_SEPARATION,
          Math.min(bottom - WALL_SEPARATION, this.y));
        hit = true;
      }
    }

    while (this.nextGate < this.course.gates.length
      && this.course.gates[this.nextGate].x <= this.x) {
      const gate = this.course.gates[this.nextGate];
      const fraction = (gate.x - previousX) / (this.x - previousX);
      const crossingY = previousY + (this.y - previousY) * fraction;
      if (!hit && Math.abs(crossingY - gate.y) + PLAYER_RADIUS <= gate.radius) {
        this.gateTicks[this.nextGate] = this.tick;
        this.multiplier = Math.min(MAX_MULTIPLIER, this.multiplier + MULTIPLIER_STEP);
      } else {
        this.multiplier = 1;
      }
      this.nextGate++;
    }

    if (hit) {
      this.multiplier = 1;
      this.stallTicks = STALL_TICKS;
      this.velocityY = 0;
      this.speed = BASE_SPEED;
    }
    if (this.x >= this.course.length) {
      this.finished = true;
      this.finishTicks = this.tick;
    }
  }
}
