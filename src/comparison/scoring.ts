/**
 * Chart Comparison Lab scoring. Pure functions so they can be tested and so the
 * Excel workbook's formulas can be checked against them.
 *
 *   score = sum over criteria of (normalized weight x rating / 5), as a percentage
 */
import { comparisons, type AudienceId, type LabCase } from '../data/registry';

export type Weights = Record<string, number>;

export const criteria = comparisons.criteria;
export const defaultWeights = (): Weights => Object.fromEntries(criteria.map((c) => [c.id, c.weight]));

/** Scale weights so they sum to 1. All-zero weights fall back to equal weights. */
export function normalize(weights: Weights): Weights {
  const clean = Object.fromEntries(criteria.map((c) => [c.id, Math.max(0, Number(weights[c.id]) || 0)]));
  const total = Object.values(clean).reduce((a, b) => a + b, 0);
  if (total === 0) return Object.fromEntries(criteria.map((c) => [c.id, 1 / criteria.length]));
  return Object.fromEntries(criteria.map((c) => [c.id, clean[c.id] / total]));
}

/** Weighted suitability score out of 100, rounded to one decimal. */
export function suitability(ratings: number[], weights: Weights): number {
  const share = normalize(weights);
  const raw = criteria.reduce((sum, c, i) => sum + share[c.id] * (ratings[i] / 5), 0);
  return Math.round(raw * 1000) / 10;
}

export interface Contribution {
  id: string;
  name: string;
  rating: number;
  weight: number;   // normalized, 0 to 1
  points: number;   // contribution to the score, 0 to 100
}

export function breakdown(ratings: number[], weights: Weights): Contribution[] {
  const share = normalize(weights);
  return criteria.map((c, i) => ({ id: c.id, name: c.name, rating: ratings[i], weight: share[c.id], points: share[c.id] * (ratings[i] / 5) * 100 }));
}

export type Verdict = 'a' | 'b' | 'tie';
export const TIE_MARGIN = 2;

/** Scores within two points are treated as too close to call. */
export function verdict(a: number, b: number): Verdict {
  if (Math.abs(a - b) < TIE_MARGIN) return 'tie';
  return a > b ? 'a' : 'b';
}

export const caseById = (id: string) => comparisons.cases.find((c) => c.id === id)!;

/** A chart can be compared for a case only if the case rates it. */
export const isCompatible = (chart: string, labCase: LabCase) => chart in labCase.candidates;

export function ratingsFor(labCase: LabCase, chart: string, audience: AudienceId): number[] | null {
  const candidate = labCase.candidates[chart];
  return candidate ? candidate[audience] : null;
}

/** Why a chart does not suit a dataset, and what would. */
export function incompatibility(chart: string, labCase: LabCase): string {
  const info = comparisons.charts[chart];
  const alternatives = Object.keys(labCase.candidates).map((key) => comparisons.charts[key].name);
  return `${comparisons.incompatibility[labCase.shape]} A ${info.name.toLowerCase()} needs ${info.needs}. Forcing this data into that form would mislead, so no score is given. Charts that suit this question: ${alternatives.join(', ')}.`;
}

/** The criterion that contributes most to the gap between two charts. */
export function biggestGap(a: Contribution[], b: Contribution[]): { name: string; gap: number } {
  let best = { name: a[0].name, gap: 0 };
  a.forEach((item, i) => {
    const gap = item.points - b[i].points;
    if (Math.abs(gap) > Math.abs(best.gap)) best = { name: item.name, gap };
  });
  return best;
}
