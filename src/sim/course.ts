import {
  COURSE_LENGTH, GATE_MARGIN, GATE_OFFSET, GATE_RADIUS, SEGMENT_LENGTH,
  WALL_MAX, WALL_MIN, WORLD_HEIGHT,
} from './constants';
import { Rng } from './rng';

export interface WallSegment {
  readonly startX: number;
  readonly endX: number;
  readonly top: number;
  readonly bottom: number;
}

export interface Gate {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface Course {
  readonly length: number;
  readonly segments: readonly WallSegment[];
  readonly gates: readonly Gate[];
}

/** Top/bottom are wall thicknesses measured inward from the world edges. */
export function generateCourse(seed: number): Course {
  const rng = new Rng(seed);
  const segments: WallSegment[] = [];
  const gates: Gate[] = [];
  for (let x = 0; x < COURSE_LENGTH; x += SEGMENT_LENGTH) {
    const top = rng.range(WALL_MIN, WALL_MAX);
    const bottom = rng.range(WALL_MIN, WALL_MAX);
    const endX = Math.min(x + SEGMENT_LENGTH, COURSE_LENGTH);
    segments.push({ startX: x, endX, top, bottom });
    gates.push({
      x: x + (endX - x) * GATE_OFFSET,
      y: rng.range(top + GATE_RADIUS + GATE_MARGIN,
        WORLD_HEIGHT - bottom - GATE_RADIUS - GATE_MARGIN),
      radius: GATE_RADIUS,
    });
  }
  return { length: COURSE_LENGTH, segments, gates };
}
