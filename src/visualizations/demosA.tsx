/** Interactive browser demonstrations for VIS-001 to VIS-010. */
import { useMemo, useState } from 'react';
import { Check, Controls, Metrics, NumberField, Range, Segmented, Select } from '../components/ui';
import { int, median, num, pct, sum } from '../data/format';
import { col, dataset, orgMonthly } from '../data/registry';
import { HBar, LineChart, ScatterChart, VBar, type Point, type Shape } from './charts';
import { Heatmap, Likert } from './charts2';
import { Frame, ORDINAL, SERIES, clamp, mix, useSeqStops, wrap, type LegendItem } from './core';
import { MONTH_NAMES, projects, rushTable, useRush } from './data';

// --- VIS-001 -----------------------------------------------------------------------
const NUMERIC = [
  { value: 'complexity', label: 'Implementation complexity (1-10)' },
  { value: 'value', label: 'Estimated annual value ($K)' },
  { value: 'cost', label: 'Project cost ($K)' },
  { value: 'usefulness', label: 'Usefulness (1-10)' },
  { value: 'slip', label: 'Schedule slip (months)' },
] as const;
type NumericKey = (typeof NUMERIC)[number]['value'];
const STATUS_SHAPE: Record<string, Shape> = { Proposed: 'triangle', 'In progress': 'square', Launched: 'pentagon', Shelved: 'cross' };
const RISKS = ['Low', 'Medium', 'High'];
const STATUSES = Object.keys(STATUS_SHAPE);

export function Vis001({ simple = false }: { simple?: boolean }) {
  const items = useMemo(projects, []);
  const [xKey, setX] = useState<NumericKey>('complexity');
  const [yKey, setY] = useState<NumericKey>('value');
  const [size, setSize] = useState<'none' | NumericKey>(simple ? 'none' : 'cost');
  const [color, setColor] = useState<'none' | 'risk' | 'status'>(simple ? 'none' : 'risk');
  const [shape, setShape] = useState<'none' | 'status' | 'risk'>(simple ? 'none' : 'status');
  const [rotation, setRotation] = useState<'none' | 'slip'>(simple ? 'none' : 'slip');
  const label = (key: string) => NUMERIC.find((n) => n.value === key)!.label;
  const sizeMax = size === 'none' ? 1 : Math.max(...items.map((p) => p[size]));
  const points: Point[] = items.map((p) => ({
    x: p[xKey],
    y: p[yKey],
    label: p.name,
    detail: `Cost $${p.cost}K · ${p.risk} risk · ${p.status} · ${p.slip} months late`,
    r: size === 'none' ? 6 : 5 + 13 * Math.sqrt(p[size] / sizeMax),
    color: color === 'risk' ? ORDINAL[RISKS.indexOf(p.risk)] : color === 'status' ? SERIES[STATUSES.indexOf(p.status)] : SERIES[1],
    shape: shape === 'status' ? STATUS_SHAPE[p.status] : shape === 'risk' ? (['circle', 'square', 'triangle'] as Shape[])[RISKS.indexOf(p.risk)] : 'circle',
    rotate: rotation === 'slip' ? p.slip * 10 : 0,
  }));
  const encodings = 2 + [size, color, shape, rotation].filter((v) => v !== 'none').length;
  const legend: LegendItem[] = [
    ...(color === 'risk' ? RISKS.map((r, i) => ({ label: `${r} risk`, color: ORDINAL[i], kind: 'dot' as const })) : []),
    ...(color === 'status' ? STATUSES.map((s, i) => ({ label: s, color: SERIES[i], kind: 'dot' as const })) : []),
  ];
  const best = [...items].sort((a, b) => b.value - a.value)[0];
  return (
    <div className="stack">
      <Controls>
        <Select label="X axis" value={xKey} options={NUMERIC} onChange={setX} />
        <Select label="Y axis" value={yKey} options={NUMERIC} onChange={setY} />
        <Select label="Marker size" value={size} options={[{ value: 'none', label: 'Not used' }, ...NUMERIC]} onChange={setSize} />
        <Select label="Marker color" value={color} options={[{ value: 'none', label: 'Not used' }, { value: 'risk', label: 'Implementation risk' }, { value: 'status', label: 'Project status' }]} onChange={setColor} />
        <Select label="Marker shape" value={shape} options={[{ value: 'none', label: 'Not used' }, { value: 'status', label: 'Project status' }, { value: 'risk', label: 'Implementation risk' }]} onChange={setShape} />
        <Select label="Marker rotation" value={rotation} options={[{ value: 'none', label: 'Not used' }, { value: 'slip', label: 'Schedule slip (10° a month)' }]} onChange={setRotation} />
      </Controls>
      <Frame
        title={`${label(yKey)} against ${label(xKey).toLowerCase()}`}
        subtitle={`${encodings} variables encoded. ${encodings >= 5 ? 'At five or more, most readers stop decoding and start guessing.' : encodings >= 4 ? 'Four is already demanding: check each one earns its place.' : 'Position alone is the easiest to read.'}`}
        legend={legend}
        name="vis-001-multivariate-scatter"
        table={dataset('innovation_portfolio').table}
      >
        {(width) => (
          <ScatterChart width={width} points={points} xLabel={label(xKey)} yLabel={label(yKey)} xMin={0} yMin={0}
            xFormat={(v) => num(v, 0)} yFormat={(v) => num(v, 0)} labeled={width > 520 ? [best.name, 'Holographic org chart'] : []} />
        )}
      </Frame>
      <div className="row small muted">
        {shape === 'status' && <span>Shape: ▲ Proposed · ■ In progress · ⬟ Launched · ✚ Shelved</span>}
        {shape === 'risk' && <span>Shape: ● Low · ■ Medium · ▲ High risk</span>}
        {size !== 'none' && <span>Size: {label(size).toLowerCase()} (area grows with the value)</span>}
        {rotation !== 'none' && <span>Rotation: 10° clockwise for each month behind schedule</span>}
      </div>
      <Metrics items={[
        { label: 'Projects', value: String(items.length) },
        { label: 'Total cost', value: `$${int(sum(items.map((p) => p.cost)))}K` },
        { label: 'Estimated annual value', value: `$${int(sum(items.map((p) => p.value)))}K`, note: 'An estimate, not a result' },
        { label: 'Highest value', value: `$${best.value}K`, note: best.name },
      ]} />
    </div>
  );
}

// --- VIS-002 -----------------------------------------------------------------------
export function Vis002({ gradient: initial = true }: { gradient?: boolean }) {
  const data = dataset('ll_scorecard');
  const [gradient, setGradient] = useState(initial);
  const [target, setTarget] = useState(100);
  const [showTarget, setShowTarget] = useState(true);
  const rows = data.table.rows.map((row) => ({ kpi: row[0] as string, actual: row[1] as number, goal: row[2] as number, unit: row[3] as string, attainment: row[5] as number }))
    .sort((a, b) => b.attainment - a.attainment);
  const unit = (u: string) => (u === '%' ? '%' : ` ${u}`);
  const met = rows.filter((r) => r.attainment >= target).length;
  return (
    <div className="stack">
      <Controls>
        <Check label="Gradient fill" checked={gradient} onChange={setGradient} />
        <Check label="Show target line" checked={showTarget} onChange={setShowTarget} />
        <Range label="Performance threshold" value={target} min={70} max={110} format={(v) => `${v}% of target`} onChange={setTarget} />
      </Controls>
      <Frame title="Latté Larry KPI attainment" subtitle="Actual as a percentage of target, inverted where lower is better, so a longer bar is always better. The gradient is one hue on purpose: a red-to-green fade would wrongly imply good and bad zones."
        name="vis-002-gradient-bar" table={data.table}>
        {(width) => (
          <HBar width={width} categories={rows.map((r) => r.kpi)} sub={rows.map((r) => `${num(r.actual, 1)}${unit(r.unit)} vs target ${r.goal}${unit(r.unit)}`)}
            series={[{ name: 'Attainment', values: rows.map((r) => r.attainment), color: SERIES[0] }]} format={(v) => pct(v)} max={120}
            target={showTarget ? { value: target, label: `Threshold ${target}%` } : undefined} effects={{ gradient }} axisLabel="Attainment (% of target)" />
        )}
      </Frame>
      <Metrics items={[
        { label: `KPIs at or above ${target}%`, value: `${met} of ${rows.length}` },
        { label: 'Highest attainment', value: pct(rows[0].attainment), note: rows[0].kpi },
        { label: 'Lowest attainment', value: pct(rows[rows.length - 1].attainment), note: rows[rows.length - 1].kpi },
      ]} />
    </div>
  );
}

// --- VIS-003 -----------------------------------------------------------------------
const OPTIONS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

export function Vis003() {
  const data = dataset('survey');
  const [layout, setLayout] = useState<'centered' | 'stacked'>('centered');
  const [sort, setSort] = useState<'asked' | 'favorable'>('asked');
  const rows = data.table.rows.map((row) => ({ statement: row[0] as string, values: row.slice(2) as number[] }));
  const ordered = sort === 'favorable' ? [...rows].sort((a, b) => b.values[3] + b.values[4] - (a.values[3] + a.values[4])) : rows;
  const favorable = (r: (typeof rows)[number]) => r.values[3] + r.values[4];
  const unfavorable = (r: (typeof rows)[number]) => r.values[0] + r.values[1];
  const best = [...rows].sort((a, b) => favorable(b) - favorable(a))[0];
  const worst = [...rows].sort((a, b) => unfavorable(b) - unfavorable(a))[0];
  const split = [...rows].sort((a, b) => Math.min(b.values[0], b.values[4]) - Math.min(a.values[0], a.values[4]))[0];
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Layout" value={layout} options={[{ value: 'centered', label: 'Centered on neutral' }, { value: 'stacked', label: '100% stacked' }]} onChange={setLayout} />
        <Segmented label="Order" value={sort} options={[{ value: 'asked', label: 'As asked' }, { value: 'favorable', label: 'Most favorable first' }]} onChange={setSort} />
      </Controls>
      <Frame title="How customers responded" subtitle="Favorable = agree + strongly agree. Unfavorable = disagree + strongly disagree. Percentages of respondents."
        legend={OPTIONS.map((label, i) => ({ label, color: `var(--div-${i + 1})` }))} name="vis-003-likert" table={data.table}>
        {(width) => <Likert width={width} statements={ordered.map((r) => r.statement)} values={ordered.map((r) => r.values)} options={OPTIONS} centered={layout === 'centered'} />}
      </Frame>
      <Metrics items={[
        { label: 'Most favorable', value: pct(favorable(best)), note: best.statement },
        { label: 'Most unfavorable', value: pct(unfavorable(worst)), note: worst.statement },
        { label: 'Most polarized', value: `${split.values[0]}% / ${split.values[4]}%`, note: `Strongly disagree / strongly agree: ${split.statement}` },
      ]} />
    </div>
  );
}

// --- VIS-004 -----------------------------------------------------------------------
const CUP = {
  body: 'M20,40L100,40L94,76C91,90 82,96 70,96L50,96C38,96 29,90 26,76Z',
  handle: 'M118.5,64A17.5,17.5 0 1 1 83.5,64A17.5,17.5 0 1 1 118.5,64ZM112.5,64A11.5,11.5 0 1 0 89.5,64A11.5,11.5 0 1 0 112.5,64Z',
  steam: [46, 60, 74].map((x) => `M${x},33C${x - 7},24 ${x + 7},18 ${x},8L${x + 4.5},8C${x + 11},18 ${x - 2.5},24 ${x + 4.5},33Z`),
};

export function Vis004() {
  const rush = useRush();
  const stops = useSeqStops();
  const [month, setMonth] = useState(5);
  const [mask, setMask] = useState<'cup' | 'circle' | 'text'>('cup');
  const [clip, setClip] = useState(true);
  const matrix = rush.cube[month];
  return (
    <div className="stack">
      <Controls>
        <Select label="Month" value={String(month)} options={rush.months.map((m, i) => ({ value: String(i), label: MONTH_NAMES[m] }))} onChange={(v) => setMonth(Number(v))} />
        <Segmented label="Mask shape" value={mask} options={[{ value: 'cup', label: 'Coffee cup' }, { value: 'circle', label: 'Circle' }, { value: 'text', label: 'Lettering' }]} onChange={setMask} />
        <Check label="Apply the mask" checked={clip} onChange={setClip} />
      </Controls>
      <Frame title="The Great Coffee Rush, as a poster" subtitle="The fill is the real orders-per-hour heatmap. The mask hides part of it, so this is an illustration, not a chart to read values from."
        name="vis-004-image-clipping" table={rushTable(matrix, rush.days, rush.hours)}>
        {(width) => {
          const w = Math.min(width, 620);
          return (
            <svg width={w} height={w * 0.86} viewBox="0 0 130 112" role="img" style={{ margin: '0 auto' }}
              aria-label={`Orders-per-hour heatmap for ${MONTH_NAMES[rush.months[month]]}, ${clip ? `clipped to a ${mask} shape` : 'shown in full'}`}>
              <defs>
                <filter id="v4-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.4" /></filter>
                <clipPath id="v4-clip">
                  {mask === 'cup' && (
                    <>
                      <path d={CUP.body} />
                      <path d={CUP.handle} clipRule="evenodd" />
                      <ellipse cx="60" cy="101" rx="53" ry="4.5" />
                      {CUP.steam.map((d) => <path key={d} d={d} />)}
                    </>
                  )}
                  {mask === 'circle' && <circle cx="65" cy="56" r="50" />}
                  {mask === 'text' && <text x="65" y="74" textAnchor="middle" style={{ fontSize: 46, fontWeight: 900, letterSpacing: -1 }}>RUSH</text>}
                </clipPath>
              </defs>
              <g clipPath={clip ? 'url(#v4-clip)' : undefined}>
                <g filter="url(#v4-soft)">
                  {matrix.map((row, i) => row.map((v, j) => (
                    <rect key={`${i}-${j}`} x={2 + j * 10.5} y={4 + i * 15} width="11" height="15.5" fill={mix(stops, v / rush.max)} />
                  )))}
                </g>
              </g>
              {clip && mask === 'cup' && (
                <g fill="none" stroke="var(--text)" strokeWidth="0.5" opacity="0.5">
                  <path d={CUP.body} />
                  <ellipse cx="60" cy="101" rx="53" ry="4.5" />
                </g>
              )}
            </svg>
          );
        }}
      </Frame>
      <Metrics items={[
        { label: 'Cells in the image', value: String(matrix.length * matrix[0].length), note: '7 weekdays × 12 hours' },
        { label: 'Values readable from it', value: clip ? '0' : 'Approximate only', note: 'No axes, by design' },
        { label: 'Busiest hour that month', value: `${Math.max(...matrix.flat())} orders` },
      ]} />
    </div>
  );
}

// --- VIS-005 -----------------------------------------------------------------------
export function Vis005({ showSeed = true }: { showSeed?: boolean }) {
  const rush = useRush();
  const [month, setMonth] = useState(5);
  const [annotate, setAnnotate] = useState(true);
  const [scale, setScale] = useState<'fixed' | 'month'>('fixed');
  const matrix = rush.cube[month];
  const peak = Math.max(...matrix.flat());
  const day = matrix.findIndex((row) => row.includes(peak));
  const hour = matrix[day].indexOf(peak);
  const totals = matrix.map((row) => sum(row));
  const busiest = totals.indexOf(Math.max(...totals));
  const hourTotals = rush.hours.map((_, h) => sum(matrix.slice(0, 5).map((row) => row[h])));
  return (
    <div className="stack">
      <Controls>
        <Select label="Reporting month" value={String(month)} options={rush.months.map((m, i) => ({ value: String(i), label: MONTH_NAMES[m] }))} onChange={(v) => setMonth(Number(v))} />
        <Segmented label="Color scale" value={scale} options={[{ value: 'fixed', label: 'Same for every month' }, { value: 'month', label: 'This month only' }]} onChange={setScale} />
        <Check label="Print values in cells" checked={annotate} onChange={setAnnotate} />
        {showSeed && <NumberField label="Data seed" value={rush.seed} min={1} max={9999} onChange={rush.setSeed} />}
        {showSeed && <button type="button" className="btn" onClick={rush.reset}>Reset data</button>}
      </Controls>
      <Frame title={`Orders per hour · ${MONTH_NAMES[rush.months[month]]}`}
        subtitle={scale === 'fixed' ? 'One color scale for all six months, so a color means the same number in every month.' : 'Scaled to this month alone. Easier to see detail, but colors can no longer be compared between months.'}
        name="vis-005-annotated-heatmap" table={rushTable(matrix, rush.days, rush.hours)}>
        {(width) => <Heatmap width={width} rows={rush.days} cols={rush.hours} values={matrix} annotate={annotate} max={scale === 'fixed' ? rush.max : peak} legend="Average orders per hour" compact />}
      </Frame>
      <Metrics items={[
        { label: 'Peak', value: `${peak} orders`, note: `${rush.days[day]} at ${rush.hours[hour]}` },
        { label: 'Busiest day', value: rush.days[busiest], note: `${int(totals[busiest])} orders, 6a to 6p` },
        { label: 'Busiest weekday hour', value: rush.hours[hourTotals.indexOf(Math.max(...hourTotals))], note: 'Summed Monday to Friday' },
        { label: 'Quietest weekday hour', value: rush.hours[hourTotals.indexOf(Math.min(...hourTotals))] },
      ]} />
    </div>
  );
}

// --- VIS-006 -----------------------------------------------------------------------
let measurer: CanvasRenderingContext2D | null = null;
/** Break text into lines that fit a pixel width, measured with the real font. */
export function wrapToWidth(text: string, maxWidth: number, font: string): string[] {
  if (typeof document === 'undefined') return [text];
  measurer ??= document.createElement('canvas').getContext('2d');
  if (!measurer) return wrap(text, Math.floor(maxWidth / 7));
  measurer.font = font;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const trial = line ? `${line} ${word}` : word;
    if (line && measurer.measureText(trial).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function Vis006() {
  const data = dataset('automation');
  const activity = col<string>(data, 'Activity');
  const before = col(data, 'Hours per week before');
  const after = col(data, 'Hours per week after');
  const [column, setColumn] = useState(260);
  const [size, setSize] = useState(15);
  const saved = Math.max(...before.map((b, i) => b - after[i]));
  const savedName = activity[before.findIndex((b, i) => b - after[i] === saved)];
  const added = activity.map((name, i) => ({ name, hours: after[i] - before[i] })).filter((a) => a.hours > 0).sort((a, b) => b.hours - a.hours);
  const text = `The automation removed ${saved} hours a week of ${savedName.toLowerCase()}. But ${added.map((a) => `${a.name.toLowerCase()} added ${a.hours}`).join(' and ')}. The team's week went from ${sum(before)} hours to ${sum(after)}: a net increase of ${sum(after) - sum(before)} hours. Measure the whole workflow, not only the step that was automated.`;
  return (
    <div className="stack">
      <Controls>
        <Range label="Text column width" value={column} min={140} max={420} step={10} format={(v) => `${v}px`} onChange={setColumn} />
        <Range label="Font size" value={size} min={12} max={20} format={(v) => `${v}px`} onChange={setSize} />
      </Controls>
      <Frame title="An insight that rewraps itself" subtitle="The paragraph is generated from the data and wrapped to the column by measuring the text. Nothing is cut off at any width." name="vis-006-text-wrapping" table={data.table}>
        {(width) => {
          const stacked = width < 640;
          const textW = Math.min(column, stacked ? width - 16 : width * 0.55);
          const chartW = stacked ? width : width - textW - 28;
          const font = `${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
          const lines = wrapToWidth(text, textW, font);
          const lineH = size * 1.5;
          const rowH = 44;
          const chartH = activity.length * rowH + 30;
          const top = stacked ? chartH + 34 : 26;
          const height = Math.max(chartH, top + lines.length * lineH + 10) + (stacked ? lines.length * 0 : 0);
          const left = Math.min(150, chartW * 0.42);
          const scale = (v: number) => left + (v / 16) * (chartW - left - 30);
          return (
            <svg width={width} height={stacked ? top + lines.length * lineH + 10 : height} role="img" aria-label={`Before and after hours by activity, with the note: ${text}`}>
              {activity.map((name, i) => (
                <g key={name}>
                  <text x={left - 8} y={14 + i * rowH + 14} textAnchor="end" className="t-ink" style={{ fontSize: 11 }}>
                    {wrap(name, 18).map((l, k) => <tspan key={k} x={left - 8} dy={k ? 12 : 0}>{l}</tspan>)}
                  </text>
                  <rect x={left} y={8 + i * rowH} width={Math.max(1, scale(before[i]) - left)} height="13" rx="2" fill="var(--series-2)" />
                  <rect x={left} y={24 + i * rowH} width={Math.max(1, scale(after[i]) - left)} height="13" rx="2" fill="var(--series-1)" />
                  <text x={scale(before[i]) + 5} y={18 + i * rowH} className="t-ink" style={{ fontSize: 10.5 }}>{before[i]}</text>
                  <text x={scale(after[i]) + 5} y={34 + i * rowH} className="t-ink" style={{ fontSize: 10.5 }}>{after[i]}</text>
                </g>
              ))}
              <text x={left} y={chartH + 2} style={{ fontSize: 10.5 }}>■ before (blue) ■ after (green) · hours per week</text>
              <g transform={`translate(${stacked ? 4 : chartW + 24} ${top})`}>
                <rect x="-10" y="-22" width={textW + 20} height={lines.length * lineH + 30} rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" />
                <text x="0" y="-4" style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.2 }}>WHAT IT MEANS</text>
                {lines.map((line, i) => (
                  <text key={i} x="0" y={18 + i * lineH} className="t-ink" style={{ fontSize: size }}>{line}</text>
                ))}
              </g>
            </svg>
          );
        }}
      </Frame>
      <Metrics items={[
        { label: 'Words in the note', value: String(text.split(' ').length) },
        { label: 'Hours before', value: String(sum(before)) },
        { label: 'Hours after', value: String(sum(after)) },
        { label: 'Net change', value: `+${sum(after) - sum(before)} hours`, note: 'A week, for the team' },
      ]} />
    </div>
  );
}

// --- VIS-007 -----------------------------------------------------------------------
export function Vis007() {
  const data = dataset('loyalty');
  const months = col<string>(data, 'Month');
  const active = col(data, 'Active members');
  const event = data.event as { index: number; label: string };
  const [height, setHeight] = useState(320);
  const [aligned, setAligned] = useState(true);
  const peak = active.indexOf(Math.max(...active));
  const drop = ((active[active.length - 1] - active[peak]) / active[peak]) * 100;
  return (
    <div className="stack">
      <Controls>
        <Range label="Chart height" value={height} min={220} max={440} step={10} format={(v) => `${v}px`} onChange={setHeight} />
        <Check label="Rotate labels to follow the line" checked={aligned} onChange={setAligned} />
      </Controls>
      <Frame title="Active loyalty members" subtitle="Change the height: the labels recompute their angle from the plotted data, so they stay on the line." name="vis-007-text-rotation" table={data.table}>
        {(width) => (
          <LineChart width={width} height={height} x={months} series={[{ name: 'Members', values: active, color: SERIES[0] }]} yMin={0} yMax={1500}
            format={int} markers marker={{ index: event.index, label: event.label }} endLabels={false}
            extra={({ x, y }) => {
              const segment = (i0: number, i1: number, label: string, lift: number, bold = false) => {
                const [xa, ya, xb, yb] = [x(i0), y(active[i0]), x(i1), y(active[i1])];
                const angle = aligned ? (Math.atan2(yb - ya, xb - xa) * 180) / Math.PI : 0;
                const [cx, cy] = [(xa + xb) / 2, (ya + yb) / 2];
                return (
                  <text key={label} transform={`translate(${cx} ${cy}) rotate(${angle}) translate(0 ${lift})`} textAnchor="middle" className={bold ? 't-strong' : 't-ink'} style={{ fontSize: width < 520 ? 10.5 : 12 }}>
                    {label}
                  </text>
                );
              };
              return (
                <g pointerEvents="none">
                  {segment(0, peak, `Slow growth: +${active[peak] - active[0]}`, 20)}
                  {segment(event.index + 1, active.length - 1, `After the change: ${num(drop, 0)}% in ${active.length - 1 - peak} months`, -12, true)}
                </g>
              );
            }} />
        )}
      </Frame>
      <Metrics items={[
        { label: 'Peak membership', value: int(active[peak]), note: MONTH_NAMES[months[peak]] },
        { label: 'December membership', value: int(active[active.length - 1]) },
        { label: 'Change since the peak', value: `${num(drop, 0)}%`, note: `${active.length - 1 - peak} months` },
      ]} />
    </div>
  );
}

// --- VIS-008 -----------------------------------------------------------------------
export function Vis008() {
  const rows = Object.fromEntries(dataset('coffee_feud').table.rows.map((row) => [row[0] as string, row]));
  const satisfaction = rows['Customer satisfaction'][2] as number;
  const wait = rows['Average wait time'][2] as number;
  const rival = rows['Average wait time'][3] as number;
  const accuracy = rows['Order accuracy'][2] as number;
  const [satTarget, setSatTarget] = useState(95);
  const [waitTarget, setWaitTarget] = useState(5);
  const [accTarget, setAccTarget] = useState(98);
  const sentences = [
    { lead: 'Order accuracy is ', value: `${accuracy}%`, ok: accuracy >= accTarget, tail: ` against a target of ${accTarget}%.` },
    { lead: 'Customer satisfaction is ', value: `${satisfaction}%`, ok: satisfaction >= satTarget, tail: ` against a target of ${satTarget}%.` },
    { lead: 'The average wait is ', value: `${wait} minutes`, ok: wait <= waitTarget, tail: ` against a target of ${waitTarget}.` },
  ];
  const flagged = sentences.filter((s) => !s.ok).length;
  return (
    <div className="stack">
      <Controls>
        <Range label="Accuracy target" value={accTarget} min={95} max={100} format={(v) => `${v}%`} onChange={setAccTarget} />
        <Range label="Satisfaction target" value={satTarget} min={85} max={100} format={(v) => `${v}%`} onChange={setSatTarget} />
        <Range label="Wait target" value={waitTarget} min={3} max={10} format={(v) => `${v} min`} onChange={setWaitTarget} />
      </Controls>
      <Frame title="Latté Larry · weekly summary" subtitle="Move a target. Each number restyles itself by rule: bold with a check when it meets target, bold in a status color with a warning mark when it does not." name="vis-008-multi-style-text" table={dataset('coffee_feud').table}>
        {(width) => {
          const size = clamp(width / 34, 13, 19);
          const twoLine = width < 560;
          const lineH = size * (twoLine ? 3.1 : 2.1);
          return (
            <svg width={width} height={sentences.length * lineH + size * 4.6} role="img"
              aria-label={sentences.map((s) => `${s.lead}${s.value}, ${s.ok ? 'on target' : 'off target'},${s.tail}`).join(' ')}>
              {sentences.map((s, i) => (
                <text key={i} x="4" y={size * 1.5 + i * lineH} className="t-ink" style={{ fontSize: size }}>
                  {s.lead}
                  <tspan style={{ fontWeight: 800, fill: s.ok ? 'var(--text)' : 'var(--serious)' }}>{s.value}</tspan>
                  <tspan style={{ fontWeight: 800, fill: s.ok ? 'var(--good)' : 'var(--serious)' }}>{s.ok ? ' ✓' : ' ▲'}</tspan>
                  <tspan x={twoLine ? 4 : undefined} dy={twoLine ? size * 1.35 : 0}>{s.tail}</tspan>
                </text>
              ))}
              <text x="4" y={size * 1.5 + sentences.length * lineH} className="t-ink" style={{ fontSize: size }}>
                That is <tspan style={{ fontWeight: 800 }}>{num(wait / rival, 0)}× Mocha Joe's wait</tspan> ({rival} minutes).
              </text>
              <text x="4" y={size * 1.5 + sentences.length * lineH + size * 2}>✓ on target   ▲ off target. Status is never shown by color alone.</text>
            </svg>
          );
        }}
      </Frame>
      <Metrics items={[
        { label: 'Numbers flagged', value: `${flagged} of ${sentences.length}`, note: flagged === sentences.length ? 'When everything is flagged, nothing is' : undefined },
        { label: 'Wait vs target', value: `${num((wait / waitTarget - 1) * 100, 0)}%`, note: wait > waitTarget ? 'Over target' : 'Within target' },
        { label: 'Satisfaction vs target', value: `${num(satisfaction - satTarget, 0)} pts` },
      ]} />
    </div>
  );
}

// --- VIS-009 -----------------------------------------------------------------------
export function Vis009() {
  const rows = dataset('pending_transaction').table.rows as [string, string, number, number][];
  const total = rows[rows.length - 1][3];
  const work = sum(rows.filter((r) => r[1] === 'Work').map((r) => r[3] - r[2]));
  const [texture, setTexture] = useState<'proportion' | 'stripes' | 'plain'>('proportion');
  const [outline, setOutline] = useState(true);
  const share = work / total;
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Fill" value={texture} options={[{ value: 'proportion', label: 'Work vs waiting, to scale' }, { value: 'stripes', label: 'Stripes only' }, { value: 'plain', label: 'Plain' }]} onChange={setTexture} />
        <Check label="Outline the numerals" checked={outline} onChange={setOutline} />
      </Controls>
      <Frame title="One transfer, start to finish" subtitle="The numeral is a window onto a strip drawn to scale: the thin blue edge at the left is the working time, the rest is waiting." name="vis-009-text-paths" table={dataset('pending_transaction').table}>
        {(width) => {
          const big = clamp(width * 0.36, 110, 250);
          const stacked = width < 560;
          const height = stacked ? big * 0.9 + 130 : big * 0.95 + 20;
          const numeralW = big * 1.25;
          return (
            <svg width={width} height={height} role="img" aria-label={`${num(total, 0)} hours from request to posting: ${num(work, 0)} hours of work and ${num(total - work, 0)} hours of waiting`}>
              <defs>
                <linearGradient id="v9-split" x1="0" x2="1" gradientUnits="objectBoundingBox">
                  <stop offset={share} stopColor="var(--series-2)" />
                  <stop offset={share} stopColor="var(--gold)" />
                </linearGradient>
                <pattern id="v9-stripes" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="12" height="12" fill="var(--gold)" />
                  <rect width="6" height="12" fill="#000" opacity="0.22" />
                </pattern>
                <pattern id="v9-overlay" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="6" height="12" fill="#000" opacity="0.2" />
                </pattern>
              </defs>
              <text x="4" y={big * 0.8} style={{ fontSize: big, fontWeight: 900, letterSpacing: -big * 0.04, fill: texture === 'proportion' ? 'url(#v9-split)' : texture === 'stripes' ? 'url(#v9-stripes)' : 'var(--gold)', stroke: outline ? 'var(--text)' : 'none', strokeWidth: 1.5 }}>
                {num(total, 0)}
              </text>
              {texture === 'proportion' && (
                <text x="4" y={big * 0.8} style={{ fontSize: big, fontWeight: 900, letterSpacing: -big * 0.04, fill: 'url(#v9-overlay)' }} pointerEvents="none">{num(total, 0)}</text>
              )}
              <g transform={stacked ? `translate(6 ${big * 0.9 + 14})` : `translate(${numeralW + 20} ${big * 0.2})`}>
                <text y="20" className="t-strong" style={{ fontSize: stacked ? 24 : 30 }}>hours</text>
                <text y={stacked ? 42 : 48} style={{ fontSize: 13 }}>from request to posting, for one transfer</text>
                <rect y={stacked ? 56 : 66} width="14" height="14" rx="3" fill="var(--series-2)" />
                <text x="22" y={stacked ? 68 : 78} className="t-ink" style={{ fontSize: 13 }}>{num(work, 0)} hours of work</text>
                <rect y={stacked ? 78 : 90} width="14" height="14" rx="3" fill="var(--gold)" />
                <text x="22" y={stacked ? 90 : 102} className="t-ink" style={{ fontSize: 13 }}>{num(total - work, 0)} hours of waiting</text>
              </g>
            </svg>
          );
        }}
      </Frame>
      <Metrics items={[
        { label: 'Elapsed time', value: `${num(total, 0)} hours` },
        { label: 'Working time', value: `${num(work, 0)} hours`, note: `${num(share * 100, 1)}% of elapsed` },
        { label: 'Waiting time', value: `${num(total - work, 0)} hours`, note: 'In three queues' },
      ]} />
    </div>
  );
}

// --- VIS-010 -----------------------------------------------------------------------
const ERROR_NOTES: Record<string, string> = {
  Mar: 'Quarter-end close: volumes up, reviews rushed',
  Sep: 'Quarter-end close again, plus a new form released the same week',
};

export function Vis010() {
  const monthly = orgMonthly('chemical-bank');
  const metric = monthly.metrics.find((m) => m.key === 'errors')!;
  const [limit, setLimit] = useState(1.5);
  const [callouts, setCallouts] = useState(true);
  const mid = median(metric.values);
  const mean = sum(metric.values) / metric.values.length;
  const deviation = Math.sqrt(sum(metric.values.map((v) => (v - mean) ** 2)) / metric.values.length);
  const threshold = mid + limit * deviation;
  const exceptions = metric.values.map((v, i) => (v > threshold ? i : -1)).filter((i) => i >= 0);
  return (
    <div className="stack">
      <Controls>
        <Range label="Exception rule" value={limit} min={0.5} max={3} step={0.1} format={(v) => `more than ${num(v, 1)} standard deviations above the median`} onChange={setLimit} />
        <Check label="Show callouts" checked={callouts} onChange={setCallouts} />
      </Controls>
      <Frame title="Chemical Bank process errors by month" subtitle={`Months above ${int(threshold)} errors are treated as exceptions and explained. The rest stay quiet.`} name="vis-010-callouts"
        table={{ columns: ['Month', 'Process errors', 'Exception'], rows: monthly.months.map((m, i) => [m, metric.values[i], exceptions.includes(i) ? 'Yes' : 'No']) }}>
        {(width) => (
          <VBar width={width} height={340} categories={monthly.months} series={[{ name: 'Process errors', values: metric.values }]} format={int}
            colors={metric.values.map((_, i) => (exceptions.includes(i) ? 'var(--gold)' : 'var(--series-2)'))} labels={width > 520 ? 'all' : 'none'}
            target={{ value: metric.target ?? 300, label: `Target ${metric.target}` }} yMax={800}
            annotations={callouts ? exceptions.slice(0, 3).map((i) => ({ index: i, text: ERROR_NOTES[monthly.months[i]] ?? 'Above the exception threshold: needs an explanation' })) : []} />
        )}
      </Frame>
      {callouts && exceptions.length > 0 && (
        <p className="notice"><b>Recommended action:</b> add a second reviewer in the last week of each quarter, rather than all year.</p>
      )}
      <Metrics items={[
        { label: 'Median month', value: int(mid) },
        { label: 'Exception threshold', value: int(threshold) },
        { label: 'Months flagged', value: String(exceptions.length), note: exceptions.map((i) => monthly.months[i]).join(', ') || 'None' },
        { label: 'Worst month', value: int(Math.max(...metric.values)), note: MONTH_NAMES[monthly.months[metric.values.indexOf(Math.max(...metric.values))]] },
      ]} />
    </div>
  );
}
