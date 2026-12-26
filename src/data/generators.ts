/**
 * Seeded dataset generators. Each one mirrors a function of the same name in
 * python/generate_datasets.py; tests/parity.test.ts checks that the default
 * seeds reproduce registry/datasets.json exactly.
 */
import { mulberry32, round0, round1 } from './prng';

export const DEFAULT_SEEDS = { wait_times: 1989, meeting_index: 42, coffee_rush: 7 } as const;

const CHANNELS = ['Phone', 'Branch', 'Chat'];
const TAIL_PROBABILITY = [0.11, 0.05, 0.03];

export type WaitRow = [number, string, number];

/** Hold times in minutes: mostly short, with a long "black hole" tail. */
export function genWaitTimes(seed: number, n = 600): WaitRow[] {
  const rng = mulberry32(seed);
  const rows: WaitRow[] = [];
  for (let i = 0; i < n; i += 1) {
    const channel = Math.floor(rng.next() * 3);
    const z = rng.normal();
    let minutes = 1.2 + 2.6 * (z * z);
    if (rng.next() < TAIL_PROBABILITY[channel]) minutes += 14 + 38 * rng.next();
    rows.push([i + 1, CHANNELS[channel], round1(minutes)]);
  }
  return rows;
}

export type MeetingRow = [string, number, number, number];

/** Team size drives both meeting hours and deliverables (a confounder). */
export function genMeetingIndex(seed: number, n = 36): MeetingRow[] {
  const rng = mulberry32(seed);
  const rows: MeetingRow[] = [];
  for (let i = 0; i < n; i += 1) {
    const size = 4 + Math.floor(rng.next() * 17);
    const meetings = round1(3 + size * 0.9 + rng.normal() * 2.5);
    const delivered = round1(Math.max(1.0, 3 + size * 0.55 + rng.normal() * 2.2));
    rows.push([`Team ${String(i + 1).padStart(2, '0')}`, size, meetings, delivered]);
  }
  return rows;
}

export const RUSH_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const DAY_FACTOR = [1.08, 0.96, 1.0, 1.02, 1.15, 0.74, 0.56];

const peak = (hour: number, center: number, width: number) => {
  const d = (hour - center) / width;
  return 1.0 / (1.0 + d * d);
};

/** Orders per hour as a month x weekday x hour cube. */
export function genCoffeeRush(seed: number): number[][][] {
  const rng = mulberry32(seed);
  const cube: number[][][] = [];
  for (let m = 0; m < 6; m += 1) {
    const month: number[][] = [];
    const monthFactor = 1.0 + 0.03 * m;
    for (let d = 0; d < 7; d += 1) {
      const weekend = d >= 5;
      const morningCenter = (weekend ? 10.0 : 8.0) - 0.15 * m;
      const morningWidth = weekend ? 1.8 : 1.1;
      const row: number[] = [];
      for (const hour of RUSH_HOURS) {
        const level =
          6 +
          52 * peak(hour, morningCenter, morningWidth) +
          24 * peak(hour, 12.5, 1.3) +
          (9 + 5 * m) * peak(hour, 15.0, 1.5);
        const value = DAY_FACTOR[d] * monthFactor * level + rng.normal() * 3;
        row.push(Math.max(0, round0(value)));
      }
      month.push(row);
    }
    cube.push(month);
  }
  return cube;
}
