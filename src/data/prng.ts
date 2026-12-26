/**
 * Tiny seeded random number generator, mirrored bit for bit in
 * python/tdan/__init__.py. Only +, -, * and / are applied to its output, so
 * JavaScript and Python produce identical datasets for the same seed.
 */
export interface Rng {
  next(): number;
  normal(): number;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Approximate standard normal: the sum of twelve uniforms minus six. */
    normal() {
      let total = 0;
      for (let i = 0; i < 12; i += 1) total += next();
      return total - 6;
    },
  };
}

/** Round half up to one decimal (identical in Python and JavaScript). */
export const round1 = (value: number) => Math.floor(value * 10 + 0.5) / 10;
export const round0 = (value: number) => Math.floor(value + 0.5);
