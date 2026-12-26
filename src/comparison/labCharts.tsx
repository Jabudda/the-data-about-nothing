/**
 * Draws any chart the Comparison Lab can score, from the dataset of the chosen
 * case. Both sides of a comparison call this with the same case, so they always
 * use identical underlying data.
 */
import type { ReactNode } from 'react';
import { int, num, pct, sum } from '../data/format';
import { col, dataset, type LabCase, type Table } from '../data/registry';
import { AreaChart, HBar, LineChart, ScatterChart, VBar, type Point, type Shape } from '../visualizations/charts';
import { Drilldown, Heatmap, Likert, PieChart, type Slice } from '../visualizations/charts2';
import { DIVERGING, Frame, ORDINAL, SERIES, type LegendItem } from '../visualizations/core';
import { projects, rushTable, tradeSeries } from '../visualizations/data';
import { complaintParts } from '../visualizations/demosC';
import { Cube3D, Surface3D } from '../visualizations/three';

interface Drawn {
  render: (width: number) => ReactNode;
  legend?: LegendItem[];
  table?: Table;
  note?: string;
}

const VIEW = { azimuth: -34, elevation: 30 };
const OPTIONS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

function composition(key: string): Slice[] {
  const table = dataset(key).table;
  return table.rows.map((row, i) => ({ name: row[0] as string, value: row[1] as number, color: SERIES[i % SERIES.length] }));
}

function draw(chart: string, labCase: LabCase): Drawn | null {
  const key = labCase.dataset;
  const table = dataset(key).table;

  if (key === 'refills' || key === 'transactions_by_channel') {
    const slices = composition(key);
    const money = key === 'refills';
    const format = (v: number) => (money ? `$${int(v)}` : int(v));
    const total = sum(slices.map((s) => s.value));
    if (chart === 'hbar') {
      const sorted = [...slices].sort((a, b) => b.value - a.value);
      return { table, render: (w) => <HBar width={w} categories={sorted.map((s) => s.name)} series={[{ name: 'Value', values: sorted.map((s) => s.value), color: SERIES[1] }]} format={(v) => `${format(v)} · ${num((v / total) * 100, 0)}%`} tickFormat={(v) => (v >= 1000 ? `${v / 1000}K` : String(v))} /> };
    }
    if (chart === 'pie') return { table, render: (w) => <PieChart width={w} slices={slices} donut={false} format={format} labels={{ name: true, value: false, percent: true, position: 'outside', leader: true }} /> };
    if (chart === 'donut_dual') return { table, render: (w) => <PieChart width={w} slices={slices} format={format} center={{ value: format(total), label: 'total' }} labels={{ name: true, value: true, percent: true, position: 'outside', leader: true }} /> };
    if (chart === 'donut_pct') return { table, render: (w) => <PieChart width={w} slices={slices} format={format} labels={{ name: true, value: false, percent: true, position: 'outside', leader: true }} /> };
  }

  if (key === 'complaints') {
    const { top, detail } = complaintParts();
    const exceptions = sum(detail.map((d) => d.value));
    if (chart === 'drill') return { table, render: (w) => <Drilldown width={w} top={top} focus="Exceptions" detail={detail} /> };
    if (chart === 'pie') return { table, note: 'A pie of exception causes only: the 8,500 resolved requests are not shown.', render: (w) => <PieChart width={w} donut={false} format={int} slices={detail.map((d, i) => ({ ...d, color: SERIES[i] }))} labels={{ name: true, value: false, percent: true, position: 'outside', leader: true }} /> };
    if (chart === 'hbar') return { table, render: (w) => <HBar width={w} categories={detail.map((d) => d.name)} series={[{ name: 'Exceptions', values: detail.map((d) => d.value), color: SERIES[1] }]} format={(v) => `${int(v)} · ${num((v / exceptions) * 100, 0)}% of exceptions`} /> };
  }

  if (key === 'trade') {
    const trade = tradeSeries();
    const series = trade.series.map((s, k) => ({ ...s, color: SERIES[k] }));
    const legend = series.map((s) => ({ label: s.name, color: s.color, kind: 'line' as const }));
    if (chart === 'line') return { table, legend, render: (w) => <LineChart width={w} x={trade.months} series={series} yMin={0} format={(v) => `$${int(v)}K`} /> };
    if (chart === 'area') return { table, legend: legend.map((l) => ({ ...l, kind: 'rect' as const })), render: (w) => <AreaChart width={w} x={trade.months} series={series} format={(v) => `$${int(v)}K`} /> };
  }

  if (key === 'coffee_rush') {
    const data = dataset('coffee_rush');
    const cube = data.cube as number[][][];
    const [months, days, hours] = [data.months as string[], data.days as string[], data.hours as string[]];
    const june = cube[5];
    const max = Math.max(...cube.flat(2));
    const flat = rushTable(june, days, hours);
    if (chart === 'heatmap') return { table: flat, note: 'June. One month at a time.', render: (w) => <Heatmap width={w} rows={days} cols={hours} values={june} max={max} compact legend="Orders per hour" /> };
    if (chart === 'surface') return { table: flat, note: 'June. Synthetic data, interpolated between hours.', render: (w) => <Surface3D width={w} matrix={june} rows={days} cols={hours} max={max} view={VIEW} zLabel="Orders/hr" /> };
    if (chart === 'cube') return { table: flat, note: 'All six months. Each plane has its own color scale.', render: (w) => <Cube3D width={w} cube={cube} months={months} days={days} hours={hours} view={{ azimuth: -34, elevation: 26 }} /> };
  }

  if (key === 'innovation_portfolio') {
    const items = projects();
    const risks = ['Low', 'Medium', 'High'];
    const shapes: Record<string, Shape> = { Proposed: 'triangle', 'In progress': 'square', Launched: 'pentagon', Shelved: 'cross' };
    const base = (p: (typeof items)[number]): Point => ({ x: p.complexity, y: p.value, label: p.name, detail: `Cost $${p.cost}K · ${p.risk} risk · ${p.status} · ${p.slip} months late` });
    if (chart === 'scatter') return { table, render: (w) => <ScatterChart width={w} points={items.map((p) => ({ ...base(p), r: 6 }))} xLabel="Implementation complexity" yLabel="Estimated annual value ($K)" xFormat={(v) => num(v, 0)} yFormat={(v) => num(v, 0)} /> };
    if (chart === 'mscatter') {
      return {
        table,
        legend: risks.map((r, i) => ({ label: `${r} risk`, color: ORDINAL[i], kind: 'dot' as const })),
        note: 'Size: cost. Shape: status. Rotation: schedule slip.',
        render: (w) => <ScatterChart width={w} xLabel="Implementation complexity" yLabel="Estimated annual value ($K)" xFormat={(v) => num(v, 0)} yFormat={(v) => num(v, 0)}
          points={items.map((p) => ({ ...base(p), r: 5 + 13 * Math.sqrt(p.cost / 320), color: ORDINAL[risks.indexOf(p.risk)], shape: shapes[p.status], rotate: p.slip * 10 }))} />,
      };
    }
  }

  if (key === 'll_scorecard') {
    const rows = table.rows.map((row) => ({ kpi: row[0] as string, attainment: row[5] as number })).sort((a, b) => b.attainment - a.attainment);
    const props = { categories: rows.map((r) => r.kpi), series: [{ name: 'Attainment', values: rows.map((r) => r.attainment), color: SERIES[0] }], format: (v: number) => pct(v), max: 120, target: { value: 100, label: 'Target 100%' } };
    if (chart === 'bar') return { table, render: (w) => <HBar width={w} {...props} /> };
    if (chart === 'gbar') return { table, render: (w) => <HBar width={w} {...props} effects={{ gradient: true }} /> };
    if (chart === 'bar_fx') return { table, render: (w) => <HBar width={w} {...props} effects={{ gradient: true, shadow: true, light: true }} /> };
  }

  if (key === 'baristas') {
    const rows = table.rows.map((row) => ({ name: row[0] as string, shop: row[1] as string, drinks: row[2] as number })).sort((a, b) => b.drinks - a.drinks);
    const colors = rows.map((r) => (r.shop === 'Mocha Joe' ? SERIES[0] : SERIES[1]));
    const legend = [{ label: 'Mocha Joe', color: SERIES[0] }, { label: 'Latté Larry', color: SERIES[1] }];
    const props = { categories: rows.map((r) => r.name), series: [{ name: 'Drinks per hour', values: rows.map((r) => r.drinks) }], colors, format: int, yMax: 25 };
    if (chart === 'bar') return { table, legend, render: (w) => <VBar width={w} {...props} /> };
    if (chart === 'gbar') return { table, legend, render: (w) => <VBar width={w} {...props} effects={{ gradient: true }} /> };
    if (chart === 'bar_fx') return { table, legend, render: (w) => <VBar width={w} {...props} effects={{ gradient: true, shadow: true, light: true }} /> };
  }

  if (key === 'survey') {
    const statements = col<string>(table, 'Statement');
    const values = table.rows.map((row) => row.slice(2) as number[]);
    const legend = OPTIONS.map((label, i) => ({ label, color: DIVERGING[i] }));
    if (chart === 'likert') return { table, legend, render: (w) => <Likert width={w} statements={statements} values={values} options={OPTIONS} /> };
    if (chart === 'gbars') {
      return {
        table, legend, note: `Statements: ${statements.map((s, i) => `${i + 1}. ${s}`).join(' ')}`,
        render: (w) => <VBar width={w} height={320} categories={statements.map((_, i) => `Statement ${i + 1}`)} labels="none" format={(v) => `${v}%`} yMax={50}
          series={OPTIONS.map((name, k) => ({ name, values: values.map((row) => row[k]), color: DIVERGING[k] }))} />,
      };
    }
  }
  return null;
}

export function LabChart({ chart, labCase, title }: { chart: string; labCase: LabCase; title: string }) {
  const drawn = draw(chart, labCase);
  if (!drawn) return null;
  return (
    <Frame title={title} subtitle={drawn.note} legend={drawn.legend} table={drawn.table} name={`lab-${labCase.id}-${chart}`}>
      {drawn.render}
    </Frame>
  );
}

/** True when the lab knows how to draw this chart for this case. */
export const canDraw = (chart: string, labCase: LabCase) => draw(chart, labCase) !== null;
