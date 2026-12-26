/** Chart Comparison Lab scoring. */
import { describe, expect, it } from 'vitest';
import { canDraw } from '../src/comparison/labCharts';
import { breakdown, caseById, criteria, defaultWeights, incompatibility, isCompatible, normalize, ratingsFor, suitability, verdict } from '../src/comparison/scoring';
import { comparisons } from '../src/data/registry';

describe('weights', () => {
  it('default weights are 30/25/20/10/10/5 and sum to 100', () => {
    expect(criteria.map((c) => c.weight)).toEqual([30, 25, 20, 10, 10, 5]);
    expect(Object.values(defaultWeights()).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it('normalizes weights that do not sum to 100', () => {
    const share = normalize({ alignment: 60, ease: 50, precision: 40, density: 20, accessibility: 20, engagement: 10 });
    expect(Object.values(share).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(share.alignment).toBeCloseTo(0.3, 10);
  });
  it('falls back to equal weights when every weight is zero', () => {
    const share = normalize({ alignment: 0, ease: 0, precision: 0, density: 0, accessibility: 0, engagement: 0 });
    expect(share.ease).toBeCloseTo(1 / 6, 10);
  });
  it('ignores negative and missing weights', () => {
    const share = normalize({ alignment: -5, ease: 10 } as Record<string, number>);
    expect(share.alignment).toBe(0);
    expect(share.ease).toBe(1);
  });
});

describe('suitability score', () => {
  it('matches the worked example: 5,5,5,4,5,2 scores 95.0', () => {
    expect(suitability([5, 5, 5, 4, 5, 2], defaultWeights())).toBe(95);
  });
  it('all fives score 100 and all ones score 20', () => {
    expect(suitability([5, 5, 5, 5, 5, 5], defaultWeights())).toBe(100);
    expect(suitability([1, 1, 1, 1, 1, 1], defaultWeights())).toBe(20);
  });
  it('is unchanged when all weights are scaled', () => {
    const doubled = Object.fromEntries(Object.entries(defaultWeights()).map(([k, v]) => [k, v * 2]));
    expect(suitability([2, 3, 2, 2, 3, 3], doubled)).toBe(suitability([2, 3, 2, 2, 3, 3], defaultWeights()));
  });
  it('contributions add up to the score', () => {
    const ratings = [4, 3, 5, 2, 4, 1];
    const total = breakdown(ratings, defaultWeights()).reduce((a, b) => a + b.points, 0);
    expect(Math.round(total * 10) / 10).toBe(suitability(ratings, defaultWeights()));
  });
  it('treats scores within two points as a tie', () => {
    expect(verdict(80, 79)).toBe('tie');
    expect(verdict(80, 78)).toBe('a');
    expect(verdict(70, 90)).toBe('b');
  });
});

describe('registry of comparisons', () => {
  it('has the ten preconfigured comparisons, all drawable', () => {
    expect(comparisons.presets).toHaveLength(10);
    for (const preset of comparisons.presets) {
      const labCase = caseById(preset.case);
      expect(isCompatible(preset.a, labCase), preset.title).toBe(true);
      expect(isCompatible(preset.b, labCase), preset.title).toBe(true);
    }
  });
  it('rates every candidate 1 to 5 on six criteria for all three audiences, and can draw it', () => {
    for (const labCase of comparisons.cases) {
      for (const [chart, candidate] of Object.entries(labCase.candidates)) {
        expect(comparisons.charts[chart], chart).toBeDefined();
        expect(canDraw(chart, labCase), `${labCase.id}/${chart}`).toBe(true);
        for (const audience of comparisons.audiences) {
          const ratings = candidate[audience.id];
          expect(ratings).toHaveLength(6);
          for (const rating of ratings) expect([1, 2, 3, 4, 5]).toContain(rating);
        }
      }
    }
  });
  it('explains incompatible charts instead of scoring them', () => {
    const refills = caseById('refills-rank');
    expect(isCompatible('line', refills)).toBe(false);
    expect(ratingsFor(refills, 'line', 'analyst')).toBeNull();
    expect(incompatibility('line', refills)).toMatch(/single total/);
  });
  it('does not automatically favor the more elaborate chart', () => {
    const baristas = caseById('baristas-fx');
    const plain = suitability(ratingsFor(baristas, 'bar', 'presentation')!, defaultWeights());
    const fancy = suitability(ratingsFor(baristas, 'bar_fx', 'presentation')!, defaultWeights());
    expect(plain).toBeGreaterThan(fancy);
    const presentationWeights = comparisons.audiences.find((a) => a.id === 'presentation')!.weights;
    expect(suitability(ratingsFor(baristas, 'bar_fx', 'presentation')!, presentationWeights))
      .toBeGreaterThan(suitability(ratingsFor(baristas, 'bar', 'presentation')!, presentationWeights));
  });
  it('audience weight presets each sum to 100', () => {
    for (const audience of comparisons.audiences) {
      expect(Object.values(audience.weights).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });
});
