/**
 * Charts for the business scenarios that are not one of the 31 components:
 * the foundational bar, line, scatter, histogram, box plot and waterfall, plus
 * a performance matrix, a timeline and a before-and-after comparison.
 */
import { useState } from 'react';
import { Check, Controls, Metrics, NumberField, Range, Segmented, Select } from '../components/ui';
import { correlation, fitLine, int, mean, median, num, partialCorrelation, pct, sum } from '../data/format';
import { col, dataset } from '../data/registry';
import { HBar, LineChart, ScatterChart, type Point } from './charts';
import { BoxPlot, Heatmap, Histogram, PieChart, Timeline, Waterfall, type Stage } from './charts2';
import { Frame, ORDINAL, SERIES, tipProps, useTip } from './core';
import { useMeetingIndex, useWaitTimes } from './data';

// --- The Coffee Feud ---------------------------------------------------------------
interface Kpi {
  name: string;
  unit: string;
  larry: number;
  joe: number;
  higher: boolean;
}
const PRESETS: Record<string, number[]> = {
  'Equal weights': [3, 3, 3, 3, 3, 3],
  'Customer experience first': [5, 2, 4, 5, 1, 4],
  'Speed first': [1, 5, 2, 1, 5, 1],
};

export function CoffeeFeud() {
  const data = dataset('coffee_feud');
  const kpis: Kpi[] = data.table.rows.map((row) => ({ name: row[0] as string, unit: row[1] as string, larry: row[2] as number, joe: row[3] as number, higher: row[4] === 'Higher' }));
  const [weights, setWeights] = useState<number[]>(PRESETS['Equal weights']);
  // Index each KPI so the better shop scores 100 and the other a share of that.
  const index = (k: Kpi, value: number) => (k.higher ? (value / Math.max(k.larry, k.joe)) * 100 : (Math.min(k.larry, k.joe) / value) * 100);
  const totalWeight = sum(weights) || 1;
  const score = (shop: 'larry' | 'joe') => sum(kpis.map((k, i) => weights[i] * index(k, k[shop]))) / totalWeight;
  const [larry, joe] = [score('larry'), score('joe')];
  const wins = (shop: 'larry' | 'joe') => kpis.filter((k) => index(k, k[shop]) === 100).length;
  const verdict = Math.abs(larry - joe) < 1 ? 'Too close to call' : larry > joe ? 'Latté Larry leads' : 'Mocha Joe leads';
  const unit = (k: Kpi, v: number) => (k.unit === '%' ? `${v}%` : k.unit === 'count' ? String(v) : `${v} ${k.unit}`);
  return (
    <div className="stack">
      <Controls label="KPI priorities">
        <Select label="Start from" value={Object.keys(PRESETS).find((key) => PRESETS[key].join() === weights.join()) ?? 'Custom'}
          options={[...Object.keys(PRESETS), 'Custom']} onChange={(key) => PRESETS[key] && setWeights(PRESETS[key])} />
        {kpis.map((k, i) => (
          <Range key={k.name} label={k.name} value={weights[i]} min={0} max={5} format={(v) => (v === 0 ? 'ignored' : `importance ${v}`)}
            onChange={(v) => setWeights(weights.map((w, j) => (j === i ? v : w)))} />
        ))}
      </Controls>
      <Frame title="Six KPIs, two shops" subtitle="Each KPI has its own row because the units differ. Bars are indexed so the better shop reaches 100; the labels show the real values."
        legend={[{ label: 'Latté Larry', color: SERIES[1] }, { label: 'Mocha Joe', color: SERIES[0] }]} name="scenario-coffee-feud" table={data.table}>
        {(width) => <FeudChart width={width} kpis={kpis} index={index} unit={unit} weights={weights} />}
      </Frame>
      <p className="callout lesson" role="status" aria-live="polite">
        <span className="callout-label">With these priorities</span>
        <b>{verdict}.</b> Weighted index: Latté Larry {num(larry, 1)}, Mocha Joe {num(joe, 1)}. Change the priorities and the answer changes, which is why a business cannot be declared the overall winner from one metric.
      </p>
      <Metrics items={[
        { label: 'KPIs led by Latté Larry', value: `${wins('larry')} of ${kpis.length}` },
        { label: 'KPIs led by Mocha Joe', value: `${wins('joe')} of ${kpis.length}` },
        { label: 'Satisfaction gap', value: `${kpis[0].larry - kpis[0].joe} points`, note: `${kpis[0].larry}% vs ${kpis[0].joe}%` },
        { label: 'Wait time', value: `${num(kpis[1].larry / kpis[1].joe, 0)}× longer`, note: `Latté Larry: ${kpis[1].larry} vs ${kpis[1].joe} min` },
      ]} />
    </div>
  );
}

function FeudChart({ width, kpis, index, unit, weights }: { width: number; kpis: Kpi[]; index: (k: Kpi, v: number) => number; unit: (k: Kpi, v: number) => string; weights: number[] }) {
  const tip = useTip();
  const narrow = width < 560;
  const left = narrow ? 6 : 210;
  const rowH = narrow ? 70 : 54;
  const right = 92;
  const scale = (v: number) => left + (v / 100) * (width - left - right);
  return (
    <svg width={width} height={kpis.length * rowH + 8} role="group" aria-label="Coffee Feud KPI comparison">
      {kpis.map((k, i) => {
        const top = i * rowH + (narrow ? 22 : 8);
        const ignored = weights[i] === 0;
        return (
          <g key={k.name} opacity={ignored ? 0.35 : 1}>
            <text x={narrow ? left : left - 12} y={narrow ? i * rowH + 13 : top + 14} textAnchor={narrow ? 'start' : 'end'} className="t-ink" style={{ fontSize: 12.5 }}>{k.name}</text>
            {!narrow && <text x={left - 12} y={top + 30} textAnchor="end" style={{ fontSize: 10.5 }}>{k.higher ? 'Higher is better' : 'Lower is better'}{ignored ? ' · ignored' : ''}</text>}
            {([['Latté Larry', k.larry, SERIES[1]], ['Mocha Joe', k.joe, SERIES[0]]] as const).map(([shop, value, color], s) => {
              const w = Math.max(2, scale(index(k, value)) - left);
              const text = unit(k, value);
              return (
                <g key={shop} className="mark" {...tipProps(tip, <><strong>{text}</strong>{`${shop} · ${k.name}\n${k.higher ? 'Higher' : 'Lower'} is better`}</>, `${shop}, ${k.name}: ${text}`)}>
                  <rect x={left} y={top + s * 18} width={w} height="14" rx="3" fill={color} />
                  <text x={left + w + 6} y={top + s * 18 + 7} dominantBaseline="central" className={index(k, value) === 100 ? 't-strong' : 't-ink'} style={{ fontSize: 11.5 }}>{text}{index(k, value) === 100 ? ' ✓' : ''}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

// --- The Battle of the Baristas ----------------------------------------------------
export function BaristaMatrix() {
  const data = dataset('baristas');
  const better = data.better as string[];
  const measures = data.table.columns.slice(2);
  const rows = data.table.rows as (string | number)[][];
  const [sortBy, setSortBy] = useState('As listed');
  const ordered = sortBy === 'As listed' ? rows : [...rows].sort((a, b) => {
    const j = measures.indexOf(sortBy) + 2;
    return better[j - 2] === 'higher' ? (b[j] as number) - (a[j] as number) : (a[j] as number) - (b[j] as number);
  });
  // Color each cell by rank within its own column, flipped where lower is better.
  const scores = ordered.map((row) => measures.map((_, j) => {
    const column = rows.map((r) => r[j + 2] as number);
    const [low, high] = [Math.min(...column), Math.max(...column)];
    const t = ((row[j + 2] as number) - low) / (high - low || 1);
    return Math.round((better[j] === 'higher' ? t : 1 - t) * 100);
  }));
  const leaders = measures.map((m, j) => {
    const column = rows.map((r) => r[j + 2] as number);
    const best = better[j] === 'higher' ? Math.max(...column) : Math.min(...column);
    return rows[column.indexOf(best)][0] as string;
  });
  return (
    <div className="stack">
      <Controls>
        <Select label="Sort baristas by" value={sortBy} options={['As listed', ...measures]} onChange={setSortBy} />
      </Controls>
      <Frame title="Six baristas, five measures" subtitle="Numbers are the real values. Color shows standing within each column: brighter is better, and remake rate is flipped because lower is better." name="scenario-barista-matrix" table={data.table}>
        {(width) => (
          <Heatmap width={width} rows={ordered.map((r) => `${r[0]} (${(r[1] as string) === 'Mocha Joe' ? 'MJ' : 'LL'})`)} cols={measures.map((m) => (width < 560 ? m.split(' ')[0] : m.replace(/ \(.*\)/, '')))}
            values={scores} display={ordered.map((r) => measures.map((_, j) => String(r[j + 2])))} max={100} legend="Standing within each measure" legendEnds={['Worst', 'Best']} />
        )}
      </Frame>
      <Metrics items={measures.slice(0, 4).map((m, j) => ({ label: `Best: ${m.replace(/ \(.*\)/, '').toLowerCase()}`, value: leaders[j] }))} />
      <p className="small muted">Different leaders: {[...new Set(leaders)].join(', ')}. Nobody leads on every measure.</p>
    </div>
  );
}

// --- The Secret Cost of Free Refills -----------------------------------------------
export function RefillCost() {
  const data = dataset('refills');
  const names = col<string>(data, 'Cost component');
  const costs = col(data, 'Monthly cost ($)');
  const [form, setForm] = useState<'bar' | 'donut'>('bar');
  const total = sum(costs);
  const poured = data.refills_poured as number;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Chart" value={form} options={[{ value: 'bar', label: 'Sorted bars' }, { value: 'donut', label: 'Donut' }]} onChange={setForm} />
      </Controls>
      <Frame title="What a month of free refills costs" subtitle={form === 'bar' ? 'Sorted bars rank the components exactly. Labor, not coffee, is the largest.' : 'The donut shows parts of one total. Try ranking the four smallest slices by eye.'} name="scenario-refill-cost" table={data.table}>
        {(width) => form === 'bar'
          ? <HBar width={width} categories={names} series={[{ name: 'Monthly cost', values: costs, color: SERIES[0] }]} format={(v) => `$${int(v)}`} axisLabel="Monthly cost ($)" />
          : <PieChart width={width} slices={names.map((name, i) => ({ name, value: costs[i], color: SERIES[i] }))} format={(v) => `$${int(v)}`} center={{ value: `$${int(total)}`, label: 'a month' }} />}
      </Frame>
      <Metrics items={[
        { label: 'Monthly cost of free refills', value: `$${int(total)}` },
        { label: 'Refills poured', value: int(poured) },
        { label: 'Cost per refill', value: `$${num(total / poured, 2)}` },
        { label: 'Labor share', value: pct((costs[0] / total) * 100), note: 'The largest component' },
      ]} />
    </div>
  );
}

// --- The Customer Service Black Hole -----------------------------------------------
export function WaitHistogram() {
  const wait = useWaitTimes();
  const [channel, setChannel] = useState('All channels');
  const [bin, setBin] = useState(2);
  const [showMean, setShowMean] = useState(true);
  const [showMedian, setShowMedian] = useState(true);
  const rows = channel === 'All channels' ? wait.rows : wait.rows.filter((r) => r[1] === channel);
  const values = rows.map((r) => r[2]);
  const avg = mean(values);
  const mid = median(values);
  const over = values.filter((v) => v > 15).length / values.length;
  const markers = [
    ...(showMedian ? [{ value: mid, label: `Median ${num(mid, 1)} min`, color: 'var(--series-1)' }] : []),
    ...(showMean ? [{ value: avg, label: `Mean ${num(avg, 1)} min`, color: 'var(--gold)' }] : []),
  ];
  return (
    <div className="stack">
      <Controls>
        <Select label="Service channel" value={channel} options={['All channels', 'Phone', 'Branch', 'Chat']} onChange={setChannel} />
        <Segmented label="Bin width" value={String(bin)} options={[{ value: '1', label: '1 min' }, { value: '2', label: '2 min' }, { value: '5', label: '5 min' }]} onChange={(v) => setBin(Number(v))} />
        <Check label="Median" checked={showMedian} onChange={setShowMedian} />
        <Check label="Mean" checked={showMean} onChange={setShowMean} />
        <NumberField label="Data seed" value={wait.seed} min={1} max={9999} onChange={wait.setSeed} />
        <button type="button" className="btn" onClick={wait.reset}>Reset data</button>
      </Controls>
      <Frame title={`Hold times · ${channel.toLowerCase()} · ${int(values.length)} contacts`} subtitle="Most contacts are answered within a few minutes. The average is pulled up by the few that are not." name="scenario-wait-histogram"
        table={{ columns: ['Contact', 'Channel', 'Minutes on hold'], rows }}>
        {(width) => <Histogram width={width} values={values} binWidth={bin} max={56} markers={markers} shadeFrom={15} shadeLabel={`${pct(over * 100)} of contacts wait over 15 minutes`} xLabel="Minutes on hold" unit=" min" />}
      </Frame>
      <Frame title="The same data as box plots, by channel" subtitle="Box: the middle half of contacts. Gold line: the median. Dots: waits more than 1.5 box-lengths beyond the box." name="scenario-wait-boxplot">
        {(width) => <BoxPlot width={width} xLabel="Minutes on hold" max={56} groups={['Phone', 'Branch', 'Chat'].map((name) => ({ name, values: wait.rows.filter((r) => r[1] === name).map((r) => r[2]) }))} />}
      </Frame>
      <Metrics items={[
        { label: 'Mean hold time', value: `${num(avg, 1)} min`, note: 'What gets reported' },
        { label: 'Median hold time', value: `${num(mid, 1)} min`, note: 'What a typical contact gets' },
        { label: 'Waiting over 15 minutes', value: pct(over * 100, 1), note: `${int(values.filter((v) => v > 15).length)} contacts` },
        { label: 'Longest wait', value: `${num(Math.max(...values), 1)} min` },
      ]} />
    </div>
  );
}

// --- The Pending Transaction ------------------------------------------------------
export function PendingTimeline() {
  const data = dataset('pending_transaction');
  const stages: Stage[] = data.table.rows.map((row) => ({ name: row[0] as string, kind: row[1] as string, start: row[2] as number, end: row[3] as number }));
  const total = stages[stages.length - 1].end;
  const work = sum(stages.filter((s) => s.kind === 'Work').map((s) => s.end - s.start));
  const longest = [...stages].sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  return (
    <div className="stack">
      <Frame title="One transfer, hour by hour" subtitle="Blue bars are people or systems working on the transfer. Gold bars are the transfer waiting in a queue."
        legend={[{ label: 'Work', color: SERIES[1] }, { label: 'Waiting', color: 'var(--gold)' }]} name="scenario-pending-timeline" table={data.table}>
        {(width) => <Timeline width={width} stages={stages} />}
      </Frame>
      <Metrics items={[
        { label: 'Elapsed time', value: `${num(total, 0)} hours`, note: 'Request to posting' },
        { label: 'Time being worked on', value: `${num(work, 1)} hours`, note: `${pct((work / total) * 100, 1)} of elapsed` },
        { label: 'Time waiting', value: `${num(total - work, 0)} hours`, note: 'In three queues' },
        { label: 'Longest stage', value: `${num(longest.end - longest.start, 0)} hours`, note: longest.name },
      ]} />
    </div>
  );
}

// --- The Invisible Inventory -------------------------------------------------------
export function InventoryWaterfall() {
  const data = dataset('inventory');
  const rows = data.table.rows as [string, number, string][];
  const [form, setForm] = useState<'waterfall' | 'pie'>('waterfall');
  const start = rows[0][1];
  const end = rows[rows.length - 1][1];
  const unexplained = Math.abs(rows.find((r) => r[0].includes('Unexplained'))![1]);
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Chart" value={form} options={[{ value: 'waterfall', label: 'Waterfall' }, { value: 'pie', label: 'Pie (for comparison)' }]} onChange={setForm} />
      </Controls>
      <Frame title="From 1,000 units to 500" subtitle={form === 'waterfall' ? 'Each bar starts where the last one ended, so the chart walks from the starting total to the ending total.' : 'A pie can show that the pieces add up to 1,000. It cannot show a start, an end or the direction of change.'} name="scenario-inventory" table={data.table}>
        {(width) => form === 'waterfall'
          ? <Waterfall width={width} steps={rows.map((r) => ({ name: r[0], value: r[1], total: r[2] === 'Total', highlight: r[0].includes('Unexplained') }))} />
          : <PieChart width={width} donut={false} format={int} slices={[...rows.slice(1, -1).map((r, i) => ({ name: r[0], value: Math.abs(r[1]), color: SERIES[i + 2] })), { name: 'Remaining inventory', value: end, color: SERIES[1] }]}
              labels={{ name: true, value: true, percent: false, position: 'outside', leader: true }} />}
      </Frame>
      <Metrics items={[
        { label: 'Starting inventory', value: int(start) },
        { label: 'Remaining inventory', value: int(end) },
        { label: 'Explained decline', value: int(start - end - unexplained), note: 'Orders and damage' },
        { label: 'Unexplained', value: int(unexplained), note: `${pct((unexplained / (start - end)) * 100)} of the decline` },
      ]} />
    </div>
  );
}

// --- The Unnecessary Meeting Index -------------------------------------------------
const BANDS = [{ name: 'Small teams (4 to 9)', low: 4, high: 9 }, { name: 'Medium teams (10 to 15)', low: 10, high: 15 }, { name: 'Large teams (16 to 20)', low: 16, high: 20 }];

export function MeetingIndex({ causal = false }: { causal?: boolean }) {
  const meeting = useMeetingIndex();
  const [bySize, setBySize] = useState(!causal);
  const size = meeting.rows.map((r) => r[1]);
  const hours = meeting.rows.map((r) => r[2]);
  const delivered = meeting.rows.map((r) => r[3]);
  const r = correlation(hours, delivered);
  const partial = partialCorrelation(hours, delivered, size);
  const [slope, intercept] = fitLine(hours, delivered);
  const band = (s: number) => BANDS.findIndex((b) => s >= b.low && s <= b.high);
  const points: Point[] = meeting.rows.map((row) => ({ x: row[2], y: row[3], label: row[0], detail: `${row[1]} people`, r: 6, color: bySize ? ORDINAL[band(row[1])] : SERIES[1] }));
  const lines = bySize
    ? BANDS.map((b, k) => {
        const members = meeting.rows.filter((row) => band(row[1]) === k);
        const [m, c] = fitLine(members.map((row) => row[2]), members.map((row) => row[3]));
        const xs = [Math.min(...members.map((row) => row[2])), Math.max(...members.map((row) => row[2]))];
        return { x1: xs[0], y1: m * xs[0] + c, x2: xs[1], y2: m * xs[1] + c, color: ORDINAL[k] };
      })
    : [{ x1: Math.min(...hours), y1: slope * Math.min(...hours) + intercept, x2: Math.max(...hours), y2: slope * Math.max(...hours) + intercept, label: `r = ${num(r, 2)}` }];
  return (
    <div className="stack">
      <Controls>
        <Check label="Group teams by size" checked={bySize} onChange={setBySize} />
        <NumberField label="Data seed" value={meeting.seed} min={1} max={9999} onChange={meeting.setSeed} />
        <button type="button" className="btn" onClick={meeting.reset}>Reset data</button>
      </Controls>
      <Frame title={bySize ? 'The same teams, grouped by size' : 'More meeting hours, more deliverables?'}
        subtitle={bySize ? 'Inside each size group the trend line is close to flat. Team size, not meetings, explains the pattern.' : 'Across all 36 teams the two rise together. It is tempting to conclude that meetings produce output.'}
        legend={bySize ? BANDS.map((b, k) => ({ label: b.name, color: ORDINAL[k], kind: 'dot' as const })) : undefined} name="scenario-meeting-index"
        table={{ columns: ['Team', 'Team size', 'Weekly meeting hours', 'Deliverables per quarter'], rows: meeting.rows }}>
        {(width) => <ScatterChart width={width} points={points} lines={lines} xLabel="Weekly meeting hours" yLabel="Deliverables per quarter" />}
      </Frame>
      <Metrics items={[
        { label: 'Correlation, all teams', value: num(r, 2), note: 'Meeting hours and deliverables' },
        { label: 'After accounting for team size', value: num(partial, 2), note: 'Partial correlation' },
        { label: 'Team size and meeting hours', value: num(correlation(size, hours), 2), note: 'Correlation' },
        { label: 'Team size and deliverables', value: num(correlation(size, delivered), 2), note: 'Correlation' },
      ]} />
    </div>
  );
}

// --- A Meeting to Reduce Meetings --------------------------------------------------
export function MeetingsTrend() {
  const data = dataset('meetings');
  const months = col<string>(data, 'Month');
  const meetings = col(data, 'Meetings held');
  const decisions = col(data, 'Decisions made');
  const eliminated = col(data, 'Unnecessary meetings eliminated');
  const [outcomes, setOutcomes] = useState(true);
  const growth = ((meetings[meetings.length - 1] - meetings[0]) / meetings[0]) * 100;
  const series = [
    { name: 'Meetings held', values: meetings, color: SERIES[5] },
    ...(outcomes ? [{ name: 'Decisions made', values: decisions, color: SERIES[1] }, { name: 'Unnecessary meetings eliminated', values: eliminated, color: SERIES[0] }] : []),
  ];
  return (
    <div className="stack">
      <Controls>
        <Check label="Show the outcomes the committee was created to change" checked={outcomes} onChange={setOutcomes} />
      </Controls>
      <Frame title={outcomes ? 'Activity went up. The outcomes did not move.' : 'Meetings held by the meeting-reduction committee'} subtitle="Executive observation: the committee successfully increased meeting production by 300%."
        legend={series.map((s) => ({ label: s.name, color: s.color, kind: 'line' as const }))} name="scenario-meetings" table={data.table}>
        {(width) => <LineChart width={width} x={months.map((m) => m.slice(0, 3))} series={series} yMin={0} yMax={55} format={int} markers endLabels={false} />}
      </Frame>
      <Metrics items={[
        { label: 'Meetings, January', value: String(meetings[0]) },
        { label: 'Meetings, June', value: String(meetings[meetings.length - 1]), note: `+${num(growth, 0)}%` },
        { label: 'Decisions per month', value: num(mean(decisions), 1), note: 'Unchanged' },
        { label: 'Unnecessary meetings eliminated', value: String(sum(eliminated)) },
      ]} />
    </div>
  );
}

// --- The Automation That Created More Work -----------------------------------------
export function AutomationBeforeAfter() {
  const data = dataset('automation');
  const activity = col<string>(data, 'Activity');
  const before = col(data, 'Hours per week before');
  const after = col(data, 'Hours per week after');
  const [scope, setScope] = useState<'whole' | 'step'>('whole');
  const pick = scope === 'step' ? [0] : activity.map((_, i) => i);
  const [b, a] = [sum(pick.map((i) => before[i])), sum(pick.map((i) => after[i]))];
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Measure" value={scope} options={[{ value: 'step', label: 'Only the automated step' }, { value: 'whole', label: 'The whole workflow' }]} onChange={setScope} />
      </Controls>
      <Frame title={scope === 'step' ? 'The project report: 10 hours a week saved' : 'The whole workflow: 3 hours a week added'} subtitle={scope === 'step' ? 'True, and incomplete. This is the only step the project measured.' : 'Exception handling and maintaining the automation more than cancel the saving.'}
        legend={[{ label: 'Before', color: SERIES[1] }, { label: 'After', color: SERIES[0] }]} name="scenario-automation" table={data.table}>
        {(width) => <HBar width={width} categories={pick.map((i) => activity[i])} max={16} format={(v) => `${v} h`} axisLabel="Hours per week"
          series={[{ name: 'Before', values: pick.map((i) => before[i]), color: SERIES[1] }, { name: 'After', values: pick.map((i) => after[i]), color: SERIES[0] }]} />}
      </Frame>
      <Metrics items={[
        { label: 'Hours before', value: String(b) },
        { label: 'Hours after', value: String(a) },
        { label: 'Net change', value: `${a - b > 0 ? '+' : ''}${a - b} hours a week`, note: scope === 'step' ? 'The automated step alone' : 'Everything the team does' },
        { label: 'Exception handling', value: `${before[2]} → ${after[2]} h`, note: 'The work the automation created' },
      ]} />
    </div>
  );
}
