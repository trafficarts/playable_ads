export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Smooth pulsing value in [0..1] using a sine wave.
 * tSeconds: time in seconds.
 * speedHz: cycles per second.
 */
export function pulse01(tSeconds: number, speedHz: number): number {
  const w = 2 * Math.PI * speedHz;
  return 0.5 + 0.5 * Math.sin(w * tSeconds);
}

/**
 * Linear interpolation.
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
