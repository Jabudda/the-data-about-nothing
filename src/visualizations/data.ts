/** Derived data shared by several demonstrations. */
import { useMemo, useState } from 'react';
import { DEFAULT_SEEDS, genCoffeeRush, genMeetingIndex, genWaitTimes } from '../data/generators';
import { col, dataset, type Table } from '../data/registry';

export const MONTH_NAMES: Record<string, string> = {
  Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June',
  Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
};

/** The coffee rush cube, regenerated when the seed changes. */
export function useRush() {
  const data = dataset('coffee_rush');
  const [seed, setSeed] = useState<number>(DEFAULT_SEEDS.coffee_rush);
  const cube = useMemo(
    () => (seed === DEFAULT_SEEDS.coffee_rush ? (data.cube as number[][][]) : genCoffeeRush(seed)),
    [seed, data],
  );
  return {
    cube,
    seed,
    setSeed,
    reset: () => setSeed(DEFAULT_SEEDS.coffee_rush),
    months: data.months as string[],
    days: data.days as string[],
    hours: data.hours as string[],
    max: Math.max(...cube.flat(2)),
  };
}

export function rushTable(matrix: number[][], days: string[], hours: string[]): Table {
  return { columns: ['Day', ...hours], rows: matrix.map((row, i) => [days[i], ...row]) };
}

export function useWaitTimes() {
  const [seed, setSeed] = useState<number>(DEFAULT_SEEDS.wait_times);
  const rows = useMemo(
    () => (seed === DEFAULT_SEEDS.wait_times ? (dataset('wait_times').table.rows as [number, string, number][]) : genWaitTimes(seed)),
    [seed],
  );
  return { rows, seed, setSeed, reset: () => setSeed(DEFAULT_SEEDS.wait_times) };
}

export function useMeetingIndex() {
  const [seed, setSeed] = useState<number>(DEFAULT_SEEDS.meeting_index);
  const rows = useMemo(
    () => (seed === DEFAULT_SEEDS.meeting_index ? (dataset('meeting_index').table.rows as [string, number, number, number][]) : genMeetingIndex(seed)),
    [seed],
  );
  return { rows, seed, setSeed, reset: () => setSeed(DEFAULT_SEEDS.meeting_index) };
}

export interface Project {
  name: string;
  complexity: number;
  value: number;
  cost: number;
  risk: string;
  status: string;
  usefulness: number;
  slip: number;
}

export function projects(): Project[] {
  const data = dataset('innovation_portfolio');
  const get = <T extends string | number>(name: string) => col<T>(data, name);
  const names = get<string>('Project');
  return names.map((name, i) => ({
    name,
    complexity: get<number>('Complexity (1-10)')[i],
    value: get<number>('Est. annual value ($K)')[i],
    cost: get<number>('Cost ($K)')[i],
    risk: get<string>('Risk')[i],
    status: get<string>('Status')[i],
    usefulness: get<number>('Usefulness (1-10)')[i],
    slip: get<number>('Schedule slip (months)')[i],
  }));
}

export const tradeSeries = () => {
  const table = dataset('trade').table;
  const names = table.columns.slice(1);
  return {
    months: table.rows.map((row) => row[0] as string),
    names,
    series: names.map((name, k) => ({ name, values: table.rows.map((row) => row[k + 1] as number) })),
  };
};
