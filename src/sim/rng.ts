import { RNG_INCREMENT, UINT32_RANGE } from './constants';

/** Mulberry32. Seeds are normalized to an unsigned 32-bit integer. */
export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + RNG_INCREMENT) >>> 0;
    let value = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
}
