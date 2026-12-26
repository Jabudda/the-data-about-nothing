/** Interactive browser demonstrations for VIS-022 to VIS-031. */
import { useState } from 'react';
import { Check, Controls, Icon, Metrics, NumberField, Range, Segmented, Select } from '../components/ui';
import { compact, correlation, fitLine, int, num, pct, sum } from '../data/format';
import { asset, col, dataset, icons } from '../data/registry';
import { AreaChart, HBar, LineChart, ScatterChart, VBar } from './charts';
import { Drilldown, PieChart, type PieLabels, type Slice } from './charts2';
import { Frame, SERIES, type LegendItem } from './core';
import { MONTH_NAMES, tradeSeries, useMeetingIndex } from './data';

// --- VIS-022 -----------------------------------------------------------------------
export function Vis022({ start = { gradient: true, shadow: true, light: true } }: { start?: { gradient: boolean; shadow: boolean; light: boolean } }) {
  const data = dataset('baristas');
  const [gradient, setGradient] = useState(start.gradient);
  const [shadow, setShadow] = useState(start.shadow);
  const [light, setLight] = useState(start.light);
  const rows = data.table.rows.map((row) => ({ name: row[0] as string, shop: row[1] as string, drinks: row[2] as number, remake: row[6] as number })).sort((a, b) => b.drinks - a.drinks);
  const colors = rows.map((r) => (r.shop === 'Mocha Joe' ? SERIES[0] : SERIES[1]));
  const legend: LegendItem[] = [{ label: 'Mocha Joe', color: SERIES[0] }, { label: 'Latté Larry', color: SERIES[1] }];
  const on = [gradient, shadow, light].filter(Boolean).length;
  return (
    <div className="stack">
      <Controls>
        <Check label="Gradient fill" checked={gradient} onChange={setGradient} />
        <Check label="Gaussian drop shadow" checked={shadow} onChange={setShadow} />
        <Check label="Lighting" checked={light} onChange={setLight} />
        <button type="button" className="btn" onClick={() => { setGradient(false); setShadow(false); setLight(false); }}>All off</button>
      </Controls>
      <div className="two-col">
        <Frame title="Plain" subtitle="Drinks per hour. Nothing between you and the data." legend={legend} name="vis-022-plain" table={data.table}>
          {(width) => <VBar width={width} categories={rows.map((r) => r.name)} series={[{ name: 'Drinks per hour', values: rows.map((r) => r.drinks) }]} colors={colors} format={int} yMax={25} />}
        </Frame>
        <Frame title={on ? `With ${on} effect${on > 1 ? 's' : ''}` : 'No effects selected'} subtitle="Same data and scale. Can you still see exactly where each bar ends?" legend={legend} name="vis-022-effects">
          {(width) => <VBar width={width} categories={rows.map((r) => r.name)} series={[{ name: 'Drinks per hour', values: rows.map((r) => r.drinks) }]} colors={colors} format={int} yMax={25} effects={{ gradient, shadow, light }} />}
        </Frame>
      </div>
      <Metrics items={[
        { label: 'Effects on', value: `${on} of 3` },
        { label: 'Data points changed by the effects', value: '0' },
        { label: 'Fastest barista', value: `${rows[0].drinks} drinks/hr`, note: `${rows[0].name}, who also remakes ${rows[0].remake}% of them` },
      ]} />
    </div>
  );
}

// --- VIS-023 -----------------------------------------------------------------------
const GLOW_XML = `<defs>
  <filter id="glow" x="-20%" y="-40%" width="140%" height="180%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur"/>
    <feMerge>
      <feMergeNode in="blur"/>
      <feMergeNode in="blur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  </filter>
</defs>
<!-- then, on the element with id="meetings-line": filter="url(#glow)" -->`;

export function Vis023() {
  const data = dataset('meetings');
  const months = col<string>(data, 'Month');
  const meetings = col(data, 'Meetings held');
  const eliminated = col(data, 'Unnecessary meetings eliminated');
  const [processed, setProcessed] = useState(true);
  const [blur, setBlur] = useState(5);
  const growth = ((meetings[meetings.length - 1] - meetings[0]) / meetings[0]) * 100;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="SVG file" value={processed ? 'after' : 'before'} options={[{ value: 'before', label: 'As rendered' }, { value: 'after', label: 'After post-processing' }]} onChange={(v) => setProcessed(v === 'after')} />
        <Range label="Blur radius (live demo)" value={blur} min={1} max={10} format={(v) => `${v}px`} onChange={setBlur} />
      </Controls>
      <div className="two-col">
        <Frame title="Live demo: a filter injected into the SVG" subtitle="The line and its values do not change. Only a filter definition and one attribute are added."
          legend={[{ label: 'Meetings held', color: SERIES[5], kind: 'line' }, { label: 'Unnecessary meetings eliminated', color: SERIES[0], kind: 'line' }]} name="vis-023-svg-postprocessing" table={data.table}>
          {(width) => (
            <LineChart width={width} height={310} x={months.map((m) => m.slice(0, 3))} yMin={0} yMax={55} format={int} endLabels={false} markers
              series={[{ name: 'Meetings held', values: meetings, color: SERIES[5] }, { name: 'Unnecessary meetings eliminated', values: eliminated, color: SERIES[0] }]}
              lineFilter={processed ? 'url(#v23-glow)' : undefined}
              underlay={() => (
                <defs>
                  <filter id="v23-glow" x="-20%" y="-40%" width="140%" height="180%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
              )} />
          )}
        </Frame>
        <figure className="viz" style={{ margin: 0 }}>
          <figcaption className="viz-title">The Matplotlib file, {processed ? 'after' : 'before'} post-processing</figcaption>
          <p className="viz-sub">This is the actual SVG written by the Python example, shown as an image.</p>
          <div className="py-figure"><img src={asset(processed ? 'charts/vis-023.svg' : 'charts/vis-023-before.svg')} alt={`Matplotlib line chart of meetings held, ${processed ? 'with a glow filter added by post-processing' : 'as rendered, with no filter'}`} /></div>
        </figure>
      </div>
      <details className="disclose">
        <summary>What the post-processing step adds to the file</summary>
        <div className="code"><pre tabIndex={0}><code>{GLOW_XML}</code></pre></div>
      </details>
      <Metrics items={[
        { label: 'Meetings in June', value: String(meetings[meetings.length - 1]), note: `Up ${num(growth, 0)}% since January` },
        { label: 'Unnecessary meetings eliminated', value: String(sum(eliminated)) },
        { label: 'Data changed by the filter', value: 'None' },
      ]} />
    </div>
  );
}

// --- VIS-024 -----------------------------------------------------------------------
function tradeSlices(month: number): Slice[] {
  const trade = tradeSeries();
  return trade.series.map((s, k) => ({ name: s.name, value: s.values[month], color: SERIES[k] })).sort((a, b) => b.value - a.value);
}

export function Vis024({ start = { shadow: true, light: true } }: { start?: { shadow: boolean; light: boolean } }) {
  const trade = tradeSeries();
  const [month, setMonth] = useState(11);
  const [donut, setDonut] = useState(true);
  const [light, setLight] = useState(start.light);
  const [shadow, setShadow] = useState(start.shadow);
  const slices = tradeSlices(month);
  const total = sum(slices.map((s) => s.value));
  return (
    <div className="stack">
      <Controls>
        <Select label="Month" value={String(month)} options={trade.months.map((m, i) => ({ value: String(i), label: MONTH_NAMES[m] }))} onChange={(v) => setMonth(Number(v))} />
        <Segmented label="Form" value={donut ? 'donut' : 'pie'} options={[{ value: 'donut', label: 'Donut' }, { value: 'pie', label: 'Pie' }]} onChange={(v) => setDonut(v === 'donut')} />
        <Check label="Lighting" checked={light} onChange={setLight} />
        <Check label="Soft shadow" checked={shadow} onChange={setShadow} />
      </Controls>
      <Frame title={`Revenue by shipment type · ${MONTH_NAMES[trade.months[month]]}`} subtitle="Angles carry the data and labels give the exact share. Lighting and shadow are presentation effects: switch them off and nothing about the data changes."
        name="vis-024-illuminated-donut" table={{ columns: ['Shipment type', 'Revenue ($K)', 'Share (%)'], rows: slices.map((s) => [s.name, s.value, Math.round((s.value / total) * 1000) / 10]) }}>
        {(width) => <PieChart width={width} slices={slices} donut={donut} effects={{ light, shadow }} format={(v) => `$${int(v)}K`} center={{ value: `$${int(total)}K`, label: 'revenue' }}
          labels={{ name: true, value: false, percent: true, position: 'outside', leader: true }} />}
      </Frame>
      <Metrics items={[
        { label: 'Largest part', value: pct((slices[0].value / total) * 100), note: slices[0].name },
        { label: 'Unclassified', value: pct((slices.find((s) => s.name === 'Unclassified')!.value / total) * 100), note: 'Revenue nobody could assign' },
        { label: 'Total', value: `$${int(total)}K` },
      ]} />
    </div>
  );
}

// --- VIS-025 -----------------------------------------------------------------------
export function Vis025({ plain = false }: { plain?: boolean }) {
  const meeting = useMeetingIndex();
  const [icon, setIcon] = useState('people');
  const [useIcons, setUseIcons] = useState(!plain);
  const size = meeting.rows.map((r) => r[1]);
  const hours = meeting.rows.map((r) => r[2]);
  const delivered = meeting.rows.map((r) => r[3]);
  const [slope, intercept] = fitLine(hours, delivered);
  const r = correlation(hours, delivered);
  const xs = [Math.min(...hours), Math.max(...hours)];
  return (
    <div className="stack">
      <Controls>
        <Check label="Use icon markers" checked={useIcons} onChange={setUseIcons} />
        <Select label="Icon" value={icon} options={Object.entries(icons.icons).map(([key, def]) => ({ value: key, label: def.label }))} onChange={setIcon} />
        <NumberField label="Data seed" value={meeting.seed} min={1} max={9999} onChange={meeting.setSeed} />
        <button type="button" className="btn" onClick={meeting.reset}>Reset data</button>
      </Controls>
      <Frame title="Meeting hours and deliverables, one icon per team" subtitle="Each marker is drawn from SVG path data in the shared icon library. Icon size shows team size."
        name="vis-025-svg-paths" table={{ columns: ['Team', 'Team size', 'Weekly meeting hours', 'Deliverables per quarter'], rows: meeting.rows }}>
        {(width) => (
          <ScatterChart width={width} xLabel="Weekly meeting hours" yLabel="Deliverables per quarter"
            points={meeting.rows.map((row) => ({ x: row[2], y: row[3], label: row[0], detail: `${row[1]} people`, r: 4 + row[1] * 0.42, color: SERIES[1], icon: useIcons ? icons.icons[icon].paths : undefined }))}
            lines={[{ x1: xs[0], y1: slope * xs[0] + intercept, x2: xs[1], y2: slope * xs[1] + intercept, label: `r = ${num(r, 2)}` }]} />
        )}
      </Frame>
      <div className="row small" aria-label="The shared icon library">
        {Object.entries(icons.icons).map(([key, def]) => (
          <span key={key} className="tag" style={{ color: key === icon ? 'var(--accent-text)' : undefined }}><Icon name={key} size={15} /> {def.label}</span>
        ))}
      </div>
      <Metrics items={[
        { label: 'Icons in the library', value: String(Object.keys(icons.icons).length), note: 'One file, used by the site and by Python' },
        { label: 'Teams plotted', value: String(meeting.rows.length) },
        { label: 'Correlation', value: num(r, 2), note: 'Meetings and deliverables' },
        { label: 'Largest team', value: `${Math.max(...size)} people` },
      ]} />
    </div>
  );
}

// --- VIS-026 -----------------------------------------------------------------------
export function Vis026({ mode: initial = 'total' }: { mode?: 'total' | 'percent' }) {
  const trade = tradeSeries();
  const [mode, setMode] = useState<'total' | 'percent'>(initial);
  const [hidden, setHidden] = useState<string[]>([]);
  // Color follows the category, so hiding one never repaints the others.
  const series = trade.series.map((s, k) => ({ ...s, color: SERIES[k] })).filter((s) => !hidden.includes(s.name));
  const totals = trade.months.map((_, i) => sum(trade.series.map((s) => s.values[i])));
  const share = (name: string, i: number) => (trade.series.find((s) => s.name === name)!.values[i] / totals[i]) * 100;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Show" value={mode} options={[{ value: 'total', label: 'Totals ($K)' }, { value: 'percent', label: 'Percentages' }]} onChange={setMode} />
        <div className="field">
          <span>Shipment types</span>
          <div className="row">
            {trade.names.map((name) => (
              <Check key={name} label={name} checked={!hidden.includes(name)}
                onChange={(checked) => setHidden(checked ? hidden.filter((n) => n !== name) : hidden.length < trade.names.length - 1 ? [...hidden, name] : hidden)} />
            ))}
          </div>
        </div>
      </Controls>
      <Frame title="Vandelay Industries revenue by shipment type" subtitle={mode === 'total' ? 'The top edge is total revenue. Only the bottom band sits on a flat baseline: judge the others by their thickness.' : 'Every month rescaled to 100%, so shares can be compared directly. The total is no longer visible.'}
        legend={series.map((s) => ({ label: s.name, color: s.color }))} name="vis-026-stacked-area" table={dataset('trade').table}>
        {(width) => <AreaChart width={width} x={trade.months} series={series} percent={mode === 'percent'} format={(v) => `$${int(v)}K`} />}
      </Frame>
      <Metrics items={[
        { label: 'Total revenue', value: `$${totals[0]}K → $${totals[11]}K`, note: `Up ${num((totals[11] / totals[0] - 1) * 100, 0)}%` },
        { label: 'Imports share', value: `${num(share('Imports', 0), 0)}% → ${num(share('Imports', 11), 0)}%` },
        { label: 'Exports share', value: `${num(share('Exports', 0), 0)}% → ${num(share('Exports', 11), 0)}%` },
        { label: 'Unclassified share', value: `${num(share('Unclassified', 0), 0)}% → ${num(share('Unclassified', 11), 0)}%` },
      ]} />
    </div>
  );
}

// --- VIS-027 -----------------------------------------------------------------------
export function complaintParts() {
  const rows = dataset('complaints').table.rows as [string, string, number, number, number | null][];
  const top: Slice[] = rows.filter((r) => r[0] === 'All requests').map((r) => ({ name: r[1], value: r[2], color: SERIES[1] }));
  const detail: Slice[] = rows.filter((r) => r[0] === 'Exceptions').map((r) => ({ name: r[1], value: r[2] }));
  return { top, detail };
}

export function Vis027() {
  const { top, detail } = complaintParts();
  const [base, setBase] = useState<'both' | 'subgroup' | 'overall'>('both');
  const total = sum(top.map((s) => s.value));
  const exceptions = top.find((s) => s.name === 'Exceptions')!.value;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Percentages shown in the breakdown" value={base} options={[{ value: 'both', label: 'Both bases' }, { value: 'subgroup', label: 'Of exceptions' }, { value: 'overall', label: 'Of all requests' }]} onChange={setBase} />
      </Controls>
      <Frame title="10,000 service requests, with exceptions opened up" subtitle="The lines connect the exceptions slice to its breakdown. Percentages in the bar change meaning with the base: watch the same 600 requests go from 40% to 6%."
        name="vis-027-drilldown" table={dataset('complaints').table}>
        {(width) => <Drilldown width={width} top={top} focus="Exceptions" detail={detail} base={base} />}
      </Frame>
      <Metrics items={[
        { label: 'All requests', value: int(total) },
        { label: 'Exceptions', value: int(exceptions), note: `${pct((exceptions / total) * 100)} of all requests` },
        { label: 'Data issues, of exceptions', value: pct((detail[0].value / exceptions) * 100) },
        { label: 'Data issues, of all requests', value: pct((detail[0].value / total) * 100), note: 'The same 600 requests' },
      ]} />
    </div>
  );
}

// --- VIS-028 -----------------------------------------------------------------------
export function Vis028({ start }: { start?: Partial<PieLabels> }) {
  const data = dataset('transactions_by_channel');
  const slices: Slice[] = data.table.rows.map((row, i) => ({ name: row[0] as string, value: row[1] as number, color: SERIES[i] }));
  const [labels, setLabels] = useState<PieLabels>({ name: true, value: true, percent: true, position: 'inside', leader: true, ...start });
  const [donut, setDonut] = useState(true);
  const set = (patch: Partial<PieLabels>) => setLabels({ ...labels, ...patch });
  const total = sum(slices.map((s) => s.value));
  const count = Number(labels.name) + Number(labels.value) + Number(labels.percent);
  return (
    <div className="stack">
      <Controls>
        <div className="field">
          <span>Label contents</span>
          <div className="row">
            <Check label="Category" checked={labels.name} onChange={(name) => set({ name })} />
            <Check label="Actual value" checked={labels.value} onChange={(value) => set({ value })} />
            <Check label="Percentage" checked={labels.percent} onChange={(percent) => set({ percent })} />
          </div>
        </div>
        <Segmented label="Label position" value={labels.position} options={[{ value: 'inside', label: 'Inside segments' }, { value: 'outside', label: 'Outside segments' }]} onChange={(position) => set({ position })} />
        <Check label="Leader lines" checked={labels.leader} onChange={(leader) => set({ leader })} />
        <Segmented label="Form" value={donut ? 'donut' : 'pie'} options={[{ value: 'donut', label: 'Donut' }, { value: 'pie', label: 'Pie' }]} onChange={(v) => setDonut(v === 'donut')} />
      </Controls>
      <Frame title="Chemical Bank transactions by channel" subtitle="Default format: the actual quantity on the first line and the percentage on the second. A segment too small to hold its label gets it outside, with a leader line."
        legend={count === 0 || !labels.name ? slices.map((s) => ({ label: s.name, color: s.color! })) : undefined} name="vis-028-dual-value-labels" table={data.table}>
        {(width) => <PieChart width={width} slices={slices} donut={donut} labels={labels} format={int} center={{ value: int(total), label: 'transactions' }} />}
      </Frame>
      <Metrics items={[
        { label: 'Transactions', value: int(total) },
        { label: 'Largest channel', value: int(slices[0].value), note: `${slices[0].name}: ${pct((slices[0].value / total) * 100, 1)}` },
        { label: 'Smallest channel', value: int(slices[slices.length - 1].value), note: `${slices[slices.length - 1].name}: ${pct((slices[slices.length - 1].value / total) * 100, 1)}` },
      ]} />
    </div>
  );
}

// --- VIS-029 -----------------------------------------------------------------------
export function Vis029() {
  const data = dataset('refills');
  const slices: Slice[] = data.table.rows.map((row, i) => ({ name: row[0] as string, value: row[1] as number, color: SERIES[i] }));
  const [mode, setMode] = useState<'direct' | 'legend'>('direct');
  const total = sum(slices.map((s) => s.value));
  const poured = data.refills_poured as number;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Category names" value={mode} options={[{ value: 'direct', label: 'Labeled directly' }, { value: 'legend', label: 'In a legend' }]} onChange={setMode} />
      </Controls>
      <Frame title="What a month of free refills costs" subtitle={mode === 'direct' ? 'Each name sits beside its segment. Your eye never leaves the chart, and nothing depends on telling six colors apart.' : 'The same chart with a legend. Count how many times you look away to match a color.'}
        legend={mode === 'legend' ? slices.map((s) => ({ label: s.name, color: s.color! })) : undefined} name="vis-029-direct-labels" table={data.table}>
        {(width) => <PieChart width={width} slices={slices} format={(v) => `$${int(v)}`} center={{ value: `$${int(total)}`, label: 'a month' }}
          labels={{ name: mode === 'direct', value: false, percent: true, position: mode === 'direct' ? 'outside' : 'inside', leader: true }} />}
      </Frame>
      <Metrics items={[
        { label: 'Monthly cost', value: `$${int(total)}` },
        { label: 'Cost per refill', value: `$${num(total / poured, 2)}`, note: `${int(poured)} refills poured` },
        { label: 'Largest component', value: pct((slices[0].value / total) * 100), note: slices[0].name },
      ]} />
    </div>
  );
}

// --- VIS-030 -----------------------------------------------------------------------
const FORMATS = {
  full: { label: 'Full: 18,400', apply: (v: number) => int(v) },
  units: { label: 'With unit: 18,400 units', apply: (v: number) => `${int(v)} units` },
  compact: { label: 'Compact: 18K', apply: (v: number) => compact(v) },
} as const;

export function Vis030() {
  const data = dataset('missing_inventory');
  const places = col<string>(data, 'Location');
  const missing = col(data, 'Units missing');
  const [format, setFormat] = useState<keyof typeof FORMATS>('units');
  const [rule, setRule] = useState<'smart' | 'outside'>('smart');
  const [axis, setAxis] = useState(20000);
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Label rule" value={rule} options={[{ value: 'smart', label: 'Inside when it fits' }, { value: 'outside', label: 'Always outside' }]} onChange={setRule} />
        <Select label="Number format" value={format} options={Object.entries(FORMATS).map(([value, f]) => ({ value: value as keyof typeof FORMATS, label: f.label }))} onChange={setFormat} />
        <Range label="Axis maximum" value={axis} min={20000} max={60000} step={5000} format={(v) => int(v)} onChange={setAxis} />
      </Controls>
      <Frame title="Missing units by location" subtitle="Each label is placed by measuring it against its bar. Stretch the axis and watch labels move outside as their bars shrink." name="vis-030-label-placement" table={data.table}>
        {(width) => <HBar width={width} categories={places} series={[{ name: 'Units missing', values: missing, color: SERIES[1] }]} format={FORMATS[format].apply} labels={rule} max={axis} tickFormat={(v) => (v ? `${v / 1000}K` : '0')} axisLabel="Units missing at year end" />}
      </Frame>
      <Metrics items={[
        { label: 'Total missing', value: int(sum(missing)) },
        { label: 'Largest', value: int(missing[0]), note: places[0] },
        { label: 'Smallest', value: int(missing[missing.length - 1]), note: places[places.length - 1] },
        { label: 'Share in two warehouses', value: pct(((missing[0] + missing[1]) / sum(missing)) * 100) },
      ]} />
    </div>
  );
}

// --- VIS-031 -----------------------------------------------------------------------
const WATERMARKS: Record<string, string> = {
  Draft: 'var(--text)',
  'For Review': 'var(--gold)',
  Approved: 'var(--series-1)',
  Confidential: 'var(--series-6)',
  'Internal Use Only': 'var(--text)',
  'Preliminary Data': 'var(--gold)',
  'Sample Data': 'var(--series-2)',
  Superseded: 'var(--text-2)',
};

export function Vis031() {
  const data = dataset('confidential_report');
  const companies = col<string>(data, 'Company');
  const cups = col(data, 'Cups per employee per day');
  const [status, setStatus] = useState('Sample Data');
  const [opacity, setOpacity] = useState(20);
  const [angle, setAngle] = useState(24);
  return (
    <div className="stack">
      <Controls>
        <Select label="Report status" value={status} options={Object.keys(WATERMARKS)} onChange={setStatus} />
        <Range label="Watermark strength" value={opacity} min={5} max={60} format={(v) => `${v}%`} onChange={setOpacity} />
        <Range label="Angle" value={angle} min={0} max={45} format={(v) => `${v}°`} onChange={setAngle} />
      </Controls>
      <Frame title="Cups of coffee per employee per day" subtitle={`Report status: ${status}. The watermark is part of the image, so it travels with every download and screenshot.`} name={`vis-031-${status.toLowerCase().replace(/\s+/g, '-')}`} table={data.table}>
        {(width) => (
          <HBar width={width} categories={companies} series={[{ name: 'Cups per day', values: cups, color: SERIES[1] }]} format={(v) => num(v, 1)} max={8} axisLabel="Cups per employee per day"
            overlay={(w, h) => (
              <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="central" transform={`rotate(${-angle} ${w / 2} ${h / 2})`} pointerEvents="none" aria-hidden="true"
                style={{ fontSize: Math.min(72, (w * 1.5) / status.length), fontWeight: 900, letterSpacing: 2, fill: WATERMARKS[status], opacity: opacity / 100 }}>
                {status.toUpperCase()}
              </text>
            )} />
        )}
      </Frame>
      <p className="notice">A watermark is a label, not a lock. It does not replace permissions, validation or approval controls, and it says nothing about whether the numbers underneath are right.</p>
      <Metrics items={[
        { label: 'Status', value: status },
        { label: 'Highest', value: num(cups[0], 1), note: companies[0] },
        { label: 'Lowest', value: num(cups[cups.length - 1], 1), note: companies[companies.length - 1] },
        { label: 'Readability check', value: opacity > 35 ? 'Too strong' : 'Readable', note: 'If it hides a value, turn it down' },
      ]} />
    </div>
  );
}
