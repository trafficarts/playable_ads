import { describe, it, expect } from 'vitest';
import { clamp, pulse01, lerp } from '../src/utils';

describe('utils', () => {
  it('clamp clamps values', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });

  it('lerp interpolates', () => {
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 1)).toBe(10);
    expect(lerp(0, 10, 0.5)).toBe(5);
  });

  it('pulse01 stays within [0,1]', () => {
    for (let i = 0; i < 100; i++) {
      const v = pulse01(i / 10, 1.25);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
