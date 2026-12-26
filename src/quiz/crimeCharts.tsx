/**
 * The misleading chart and its corrected version for every Chart Crime.
 * The misleading versions are wrong on purpose, and each one is labeled as
 * a deliberately misleading example wherever it is shown.
 */
import type { ReactNode } from 'react';
import { correlation, fitLine, int, mean, median, num, pct, sum } from '../data/format';
import { col, crimes, dataset, icons, orgMonthly, type Table } from '../data/registry';
import { HBar, LineChart, ScatterChart, VBar, type Point, type Shape } from '../visualizations/charts';
import { Heatmap, Histogram } from '../visualizations/charts2';
import { ORDINAL, SERIES, type LegendItem } from '../visualizations/core';
import { projects, tradeSeries } from '../visualizations/data';

export interface CrimeView {
  render: (width: number) => ReactNode;
  legend?: LegendItem[];
  table?: Table;
}
interface CrimePair {
  misleading: CrimeView;
  corrected: CrimeView;
}

const crime = (id: string) => crimes.items.find((c) => c.id === id)!;
const feud = () => dataset('coffee_feud').table.rows[0];
const loyalty = () => ({ months: col<string>(dataset('loyalty'), 'Month'), active: col(dataset('loyalty'), 'Active members') });
const coffee = () => ({ companies: col<string>(dataset('confidential_report'), 'Company'), cups: col(dataset('confidential_report'), 'Cups per employee per day') });

/** A tilted, extruded pie: the classic way to make the front slice look bigger. */
function Pie3D({ width, slices }: { width: number; slices: { name: string; value: number; color: string }[] }) {
  const total = sum(slices.map((s) => s.value));
  const rx = Math.min(width / 2 - 20, 210);
  const ry = rx * 0.5;
  const depth = rx * 0.2;
  const cx = width / 2;
  const cy = ry + 34;
  // Put the first slice at the front (bottom of the ellipse).
  let angle = Math.PI / 2 - (slices[0].value / total) * Math.PI;
  const parts = slices.map((slice) => {
    const a0 = angle;
    angle += (slice.value / total) * Math.PI * 2;
    return { slice, a0, a1: angle };
  });
  const point = (a: number, dy = 0) => `${(cx + rx * Math.cos(a)).toFixed(1)},${(cy + ry * Math.sin(a) + dy).toFixed(1)}`;
  const wall = (a0: number, a1: number) => {
    // Only the part of the rim facing the viewer (lower half) gets a wall.
    const start = Math.max(a0, 0);
    const end = Math.min(a1, Math.PI);
    if (end <= start) return null;
    return `M${point(start)}A${rx},${ry} 0 0 1 ${point(end)}L${point(end, depth)}A${rx},${ry} 0 0 0 ${point(start, depth)}Z`;
  };
  return (
    <svg width={width} height={cy + ry + depth + 24} role="img" aria-label="Deliberately misleading tilted 3D pie chart of December revenue with Imports at the front">
      {parts.flatMap(({ slice, a0, a1 }) => [wall(a0, a1), wall(a0 - Math.PI * 2, a1 - Math.PI * 2), wall(a0 + Math.PI * 2, a1 + Math.PI * 2)]
        .filter(Boolean).map((d, i) => <path key={`${slice.name}-w${i}`} d={d!} fill={slice.color} stroke="var(--surface-1)" strokeWidth="1" style={{ filter: 'brightness(0.62)' }} />))}
      {parts.map(({ slice, a0, a1 }) => (
        <path key={slice.name} d={`M${cx},${cy}L${point(a0)}A${rx},${ry} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${point(a1)}Z`} fill={slice.color} stroke="var(--surface-1)" strokeWidth="1.5" />
      ))}
      {parts.map(({ slice, a0, a1 }) => {
        const mid = (a0 + a1) / 2;
        return <text key={slice.name} x={cx + rx * 0.6 * Math.cos(mid)} y={cy + ry * 0.6 * Math.sin(mid)} textAnchor="middle" dominantBaseline="middle" className="t-on" style={{ fontSize: 12 }}>{slice.name}</text>;
      })}
    </svg>
  );
}

/** Pictures scaled in both directions: area exaggerates the difference. */
function CupPictogram({ width, names, values }: { width: number; names: string[]; values: number[] }) {
  const max = Math.max(...values);
  const slot = width / names.length;
  const size = Math.min(slot * 0.92, 150);
  const height = size + 54;
  return (
    <svg width={width} height={height} role="img" aria-label="Deliberately misleading pictogram: coffee cups scaled in both height and width">
      {names.map((name, i) => {
        const s = (values[i] / max) * size;
        const x = i * slot + slot / 2;
        return (
          <g key={name}>
            <g transform={`translate(${x - s / 2} ${size - s + 6}) scale(${s / 24})`} fill="none" stroke={SERIES[1]} strokeWidth={Math.max(1.2, 40 / s)} strokeLinecap="round" strokeLinejoin="round">
              {icons.icons.cup.paths.map((d, k) => <path key={k} d={d} />)}
            </g>
            <text x={x} y={size + 26} textAnchor="middle" className="t-strong">{values[i]}</text>
            <text x={x} y={size + 42} textAnchor="middle" style={{ fontSize: width < 520 ? 9 : 11 }}>{width < 520 ? name.split(' ')[0] : name}</text>
          </g>
        );
      })}
    </svg>
  );
}

export const CRIME_CHARTS: Record<string, () => CrimePair> = {
  'coffee-conspiracy': () => {
    const [, , larry, joe] = feud() as [string, string, number, number];
    const props = { categories: ['Latté Larry', 'Mocha Joe'], series: [{ name: 'Customer satisfaction', values: [larry, joe] }], colors: [SERIES[1], SERIES[0]], format: (v: number) => `${v}%` };
    const table = { columns: ['Shop', 'Customer satisfaction (%)'], rows: [['Latté Larry', larry], ['Mocha Joe', joe]] };
    return {
      misleading: { table, render: (w) => <VBar width={w} {...props} yMin={90} yMax={95} tickFormat={(v) => `${v}%`} /> },
      corrected: { table, render: (w) => <VBar width={w} {...props} yMin={0} yMax={100} tickFormat={(v) => `${v}%`} /> },
    };
  },
  'three-d-slice': () => {
    const trade = tradeSeries();
    const slices = trade.series.map((s, k) => ({ name: s.name, value: s.values[11], color: SERIES[k] }));
    const total = sum(slices.map((s) => s.value));
    const sorted = [...slices].sort((a, b) => b.value - a.value);
    const table = { columns: ['Shipment type', 'December revenue ($K)', 'Share (%)'], rows: sorted.map((s) => [s.name, s.value, Math.round((s.value / total) * 1000) / 10]) };
    return {
      misleading: { table, render: (w) => <Pie3D width={w} slices={slices} /> },
      corrected: { table, render: (w) => <HBar width={w} categories={sorted.map((s) => s.name)} series={[{ name: 'Revenue', values: sorted.map((s) => s.value), color: SERIES[1] }]} format={(v) => `$${int(v)}K · ${num((v / total) * 100, 0)}%`} tickFormat={(v) => `$${v}K`} /> },
    };
  },
  'dual-axis-destiny': () => {
    const monthly = orgMonthly('mocha-joe');
    const revenue = monthly.metrics.find((m) => m.key === 'revenue')!.values.map((v) => v / 1000);
    const price = monthly.metrics.find((m) => m.key === 'price')!.values;
    const table = { columns: ['Month', 'Revenue ($K)', 'Average price ($)'], rows: monthly.months.map((m, i) => [m, Math.round(revenue[i] * 10) / 10, price[i]]) };
    const legend = [{ label: 'Monthly revenue', color: SERIES[0], kind: 'line' as const }, { label: 'Average price per cup', color: SERIES[5], kind: 'line' as const }];
    return {
      misleading: {
        table, legend: [{ ...legend[0], label: 'Monthly revenue (left axis)' }, { ...legend[1], label: 'Average price per cup (right axis)' }],
        render: (w) => <LineChart width={w} x={monthly.months} endLabels={false} crosshair={false} yMin={44} yMax={58} tickFormat={(v) => `$${v}K`}
          series={[{ name: 'Revenue', values: revenue, color: SERIES[0] }, { name: 'Price', values: price, color: SERIES[5] }]}
          rightAxis={{ min: 4.1, max: 4.95, format: (v) => `$${num(v, 2)}`, seriesIndex: 1 }} />,
      },
      corrected: {
        table, legend,
        render: (w) => <LineChart width={w} x={monthly.months} yMin={0} yMax={125} format={(v) => num(v, 0)} endLabels={false}
          series={[{ name: 'Revenue (January = 100)', values: revenue.map((v) => (v / revenue[0]) * 100), color: SERIES[0] }, { name: 'Price (January = 100)', values: price.map((v) => (v / price[0]) * 100), color: SERIES[5] }]} />,
      },
    };
  },
  'cherry-picked': () => {
    const { months, active } = loyalty();
    const table = dataset('loyalty').table;
    const series = (values: number[]) => [{ name: 'Active members', values, color: SERIES[0] }];
    return {
      misleading: { table: { columns: ['Month', 'Active members'], rows: months.slice(0, 4).map((m, i) => [m, active[i]]) }, render: (w) => <LineChart width={w} x={months.slice(0, 4)} series={series(active.slice(0, 4))} yMin={1200} yMax={1320} format={int} markers endLabels={false} /> },
      corrected: { table, render: (w) => <LineChart width={w} x={months} series={series(active)} yMin={0} yMax={1500} format={int} markers endLabels={false} band={{ from: 0, to: 3, label: 'The four months first reported' }} /> },
    };
  },
  'average-joe': () => {
    const waits = col(dataset('wait_times'), 'Minutes on hold');
    const avg = mean(waits);
    const mid = median(waits);
    const over = waits.filter((v) => v > 15).length / waits.length;
    return {
      misleading: { table: { columns: ['Measure', 'Minutes'], rows: [['Average hold time', Math.round(avg * 10) / 10], ['Target', 7]] }, render: (w) => <VBar width={Math.min(w, 420)} categories={['Average hold time']} series={[{ name: 'Minutes', values: [Math.round(avg * 10) / 10] }]} format={(v) => `${v} min`} yMax={10} target={{ value: 7, label: 'Target 7 min' }} /> },
      corrected: { table: dataset('wait_times').table, render: (w) => <Histogram width={w} values={waits} binWidth={2} max={56} xLabel="Minutes on hold" unit=" min" shadeFrom={15} shadeLabel={`${pct(over * 100)} wait over 15 minutes`}
        markers={[{ value: mid, label: `Median ${num(mid, 1)} min`, color: 'var(--series-1)' }, { value: avg, label: `Mean ${num(avg, 1)} min`, color: 'var(--gold)' }]} /> },
    };
  },
  'missing-denominator': () => {
    const data = crime('missing-denominator').data!;
    const channels = data.channels as string[];
    const complaints = data.complaints as number[];
    const transactions = data.transactions as number[];
    const rate = complaints.map((c, i) => (c / transactions[i]) * 1000);
    const byCount = channels.map((_, i) => i).sort((a, b) => complaints[b] - complaints[a]);
    const byRate = channels.map((_, i) => i).sort((a, b) => rate[b] - rate[a]);
    const table = { columns: ['Channel', 'Complaints', 'Transactions', 'Complaints per 1,000 transactions'], rows: channels.map((c, i) => [c, complaints[i], transactions[i], Math.round(rate[i] * 10) / 10]) };
    return {
      misleading: { table, render: (w) => <HBar width={w} categories={byCount.map((i) => channels[i])} series={[{ name: 'Complaints', values: byCount.map((i) => complaints[i]), color: SERIES[1] }]} format={int} axisLabel="Complaints (count)" /> },
      corrected: { table, render: (w) => <HBar width={w} categories={byRate.map((i) => channels[i])} sub={byRate.map((i) => `${int(complaints[i])} complaints, ${int(transactions[i])} transactions`)} series={[{ name: 'Rate', values: byRate.map((i) => rate[i]), color: SERIES[1] }]} format={(v) => num(v, 0)} axisLabel="Complaints per 1,000 transactions" /> },
    };
  },
  causation: () => {
    const rows = dataset('meeting_index').table.rows as [string, number, number, number][];
    const hours = rows.map((r) => r[2]);
    const delivered = rows.map((r) => r[3]);
    const [slope, intercept] = fitLine(hours, delivered);
    const ends = [Math.min(...hours), Math.max(...hours)];
    const bands = [[4, 9], [10, 15], [16, 20]];
    const band = (size: number) => bands.findIndex(([low, high]) => size >= low && size <= high);
    const point = (r: (typeof rows)[number], color: string): Point => ({ x: r[2], y: r[3], label: r[0], detail: `${r[1]} people`, r: 6, color });
    const table = dataset('meeting_index').table;
    return {
      misleading: { table, render: (w) => <ScatterChart width={w} points={rows.map((r) => point(r, SERIES[1]))} xLabel="Weekly meeting hours" yLabel="Deliverables per quarter"
        lines={[{ x1: ends[0], y1: slope * ends[0] + intercept, x2: ends[1], y2: slope * ends[1] + intercept, color: 'var(--series-6)', label: `+${num(slope, 1)} deliverables per meeting hour (r = ${num(correlation(hours, delivered), 2)})` }]} /> },
      corrected: {
        table, legend: ['Small teams (4 to 9)', 'Medium teams (10 to 15)', 'Large teams (16 to 20)'].map((label, i) => ({ label, color: ORDINAL[i], kind: 'dot' as const })),
        render: (w) => <ScatterChart width={w} points={rows.map((r) => point(r, ORDINAL[band(r[1])]))} xLabel="Weekly meeting hours" yLabel="Deliverables per quarter"
          lines={bands.map((_, k) => {
            const members = rows.filter((r) => band(r[1]) === k);
            const [m, c] = fitLine(members.map((r) => r[2]), members.map((r) => r[3]));
            const xs = [Math.min(...members.map((r) => r[2])), Math.max(...members.map((r) => r[2]))];
            return { x1: xs[0], y1: m * xs[0] + c, x2: xs[1], y2: m * xs[1] + c, color: ORDINAL[k] };
          })} />,
      },
    };
  },
  'wrong-chart': () => {
    const { companies, cups } = coffee();
    const table = dataset('confidential_report').table;
    return {
      misleading: { table, render: (w) => <LineChart width={w} x={companies.map((c) => (w < 520 ? c.split(' ')[0] : c))} series={[{ name: 'Cups per employee per day', values: cups, color: SERIES[5] }]} yMin={0} yMax={8} format={(v) => num(v, 1)} markers endLabels={false} crosshair={false} /> },
      corrected: { table, render: (w) => <HBar width={w} categories={companies} series={[{ name: 'Cups per employee per day', values: cups, color: SERIES[1] }]} format={(v) => num(v, 1)} max={8} axisLabel="Cups per employee per day" /> },
    };
  },
  'inconsistent-scales': () => {
    const data = dataset('coffee_rush');
    const june = (data.cube as number[][][])[5];
    const days = data.days as string[];
    const hours = data.hours as string[];
    const [weekdays, weekend] = [june.slice(0, 5), june.slice(5)];
    const shared = Math.max(...june.flat());
    const table = { columns: ['Day', ...hours], rows: june.map((row, i) => [days[i], ...row]) };
    const panels = (own: boolean) => (w: number) => (
      <div>
        <Heatmap width={w} rows={days.slice(0, 5)} cols={hours} values={weekdays} title="Weekdays" max={own ? Math.max(...weekdays.flat()) : shared} min={own ? Math.min(...weekdays.flat()) : 0} annotate={!own} compact cellHeight={26} />
        <Heatmap width={w} rows={days.slice(5)} cols={hours} values={weekend} title="Weekend" max={own ? Math.max(...weekend.flat()) : shared} min={own ? Math.min(...weekend.flat()) : 0} annotate={!own} compact cellHeight={26} legend={own ? undefined : 'Orders per hour, one scale for both panels'} />
      </div>
    );
    return { misleading: { table, render: panels(true) }, corrected: { table, render: panels(false) } };
  },
  'misleading-percent': () => {
    const data = crime('misleading-percent').data!;
    const places = data.locations as string[];
    const previous = data.previous as number[];
    const current = data.current as number[];
    const change = current.map((c, i) => c - previous[i]);
    const percent = change.map((c, i) => (c / previous[i]) * 100);
    const byPercent = places.map((_, i) => i).sort((a, b) => percent[b] - percent[a]);
    const byUnits = places.map((_, i) => i).sort((a, b) => change[b] - change[a]);
    const table = { columns: ['Location', 'Missing last year', 'Missing this year', 'Change (units)', 'Change (%)'], rows: places.map((p, i) => [p, previous[i], current[i], change[i], Math.round(percent[i] * 10) / 10]) };
    return {
      misleading: { table, render: (w) => <HBar width={w} categories={byPercent.map((i) => places[i])} series={[{ name: 'Increase', values: byPercent.map((i) => percent[i]), color: SERIES[5] }]} format={(v) => `+${num(v, 0)}%`} axisLabel="Increase in missing units (%)" /> },
      corrected: { table, render: (w) => <HBar width={w} categories={byUnits.map((i) => places[i])} sub={byUnits.map((i) => `${int(previous[i])} → ${int(current[i])} units (+${num(percent[i], 0)}%)`)} series={[{ name: 'Increase', values: byUnits.map((i) => change[i]), color: SERIES[1] }]} format={(v) => `+${int(v)} units`} axisLabel="Increase in missing units (count)" /> },
    };
  },
  'too-many-variables': () => {
    const items = projects();
    const risks = ['Low', 'Medium', 'High'];
    const shapes: Record<string, Shape> = { Proposed: 'triangle', 'In progress': 'square', Launched: 'pentagon', Shelved: 'cross' };
    const table = dataset('innovation_portfolio').table;
    const top = [...items].sort((a, b) => b.value - a.value).slice(0, 2).map((p) => p.name);
    return {
      misleading: { table, render: (w) => <ScatterChart width={w} xLabel="Implementation complexity" yLabel="Estimated annual value ($K)" xFormat={(v) => num(v, 0)} yFormat={(v) => num(v, 0)}
        points={items.map((p) => ({ x: p.complexity, y: p.value, label: p.name, r: 5 + 13 * Math.sqrt(p.cost / 320), color: SERIES[risks.indexOf(p.risk) + 3], shape: shapes[p.status], rotate: p.slip * 10, dashed: p.usefulness < 4, opacity: 0.35 + p.usefulness * 0.065 }))} /> },
      corrected: { table, render: (w) => <ScatterChart width={w} xLabel="Implementation complexity" yLabel="Estimated annual value ($K)" xFormat={(v) => num(v, 0)} yFormat={(v) => num(v, 0)} labeled={[...top, 'Holographic org chart']}
        points={items.map((p) => ({ x: p.complexity, y: p.value, label: p.name, detail: `Cost $${p.cost}K`, r: 6, color: top.includes(p.name) || p.name === 'Holographic org chart' ? SERIES[1] : 'var(--neutral-mark)' }))} /> },
    };
  },
  'overlapping-annotations': () => {
    const trade = tradeSeries();
    const series = trade.series.map((s, k) => ({ ...s, color: SERIES[k] }));
    const table = dataset('trade').table;
    return {
      misleading: { table, render: (w) => <LineChart width={w} height={340} x={trade.months} series={series} yMin={0} yMax={340} format={(v) => `$${int(v)}K`} everyPointLabeled endLabels={false} crosshair={false}
        extra={({ x, y }) => (
          <g>
            {[[4, 255, 'Imports softening here'], [5, 172, 'Exports gaining momentum'], [6, 150, 'Key inflection point!'], [7, 210, 'Watch this space']].map(([i, v, text]) => (
              <g key={String(text)}>
                <rect x={x(i as number) - 20} y={y(v as number) - 30} width="150" height="22" rx="4" fill="var(--surface-3)" stroke="var(--gold)" />
                <text x={x(i as number) - 14} y={y(v as number) - 15} className="t-ink">{text}</text>
              </g>
            ))}
          </g>
        )} /> },
      corrected: { table, render: (w) => <LineChart width={w} height={340} x={trade.months} series={series.map((s) => ({ ...s, name: `${s.name} $${s.values[11]}K` }))} yMin={0} yMax={340} format={(v) => `$${int(v)}K`} /> },
    };
  },
  'decorative-distortion': () => {
    const { companies, cups } = coffee();
    const table = dataset('confidential_report').table;
    return {
      misleading: { table, render: (w) => <CupPictogram width={w} names={companies} values={cups} /> },
      corrected: { table, render: (w) => <HBar width={w} categories={companies} series={[{ name: 'Cups per employee per day', values: cups, color: SERIES[1] }]} format={(v) => num(v, 1)} max={8} axisLabel="Cups per employee per day" /> },
    };
  },
};
