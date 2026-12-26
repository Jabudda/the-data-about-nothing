/** JavaScript and Python must generate identical seeded datasets. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_SEEDS, genCoffeeRush, genMeetingIndex, genWaitTimes } from '../src/data/generators';
import { mulberry32, round1 } from '../src/data/prng';
import datasets from '../registry/datasets.json';

const data = datasets as unknown as Record<string, { seed?: number; table: { rows: unknown[][] }; cube?: number[][][] }>;

describe('seeded generators match registry/datasets.json (written by Python)', () => {
  it('wait times', () => {
    expect(data.wait_times.seed).toBe(DEFAULT_SEEDS.wait_times);
    expect(genWaitTimes(DEFAULT_SEEDS.wait_times)).toEqual(data.wait_times.table.rows);
  });
  it('meeting index', () => {
    expect(genMeetingIndex(DEFAULT_SEEDS.meeting_index)).toEqual(data.meeting_index.table.rows);
  });
  it('coffee rush cube', () => {
    expect(genCoffeeRush(DEFAULT_SEEDS.coffee_rush)).toEqual(data.coffee_rush.cube);
  });
});

describe('random number generator', () => {
  it('is deterministic and stays in [0, 1)', () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let i = 0; i < 500; i += 1) {
      const value = a.next();
      expect(value).toBe(b.next());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
  it('gives different data for a different seed', () => {
    expect(genWaitTimes(1)).not.toEqual(genWaitTimes(2));
  });
  it('rounds half up to one decimal', () => {
    expect(round1(2.25)).toBe(2.3);
    expect(round1(2.24)).toBe(2.2);
  });
});
