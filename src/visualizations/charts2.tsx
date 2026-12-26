/**
 * More browser charts: heatmap, pie and donut, Likert, waterfall, histogram,
 * box plot, connected drill-down, timeline and workflow diagram.
 */
import { useId, type ReactNode } from 'react';
import { int, median as medianOf, num, quantile, sum } from '../data/format';
import { useSettings } from '../settings';
import {
  BandLabels,
  DIVERGING,
  SERIES,
  XAxis,
  YAxis,
  barPath,
  clamp,
  isLight,
  linear,
  niceMax,
  textWidth,
  ticks,
  tipProps,
  useRamp,
  useTip,
  wrap,
} from './core';
import { EffectDefs, cleanId, effectFilter, type Effects } from './charts';

// --- Heatmap ---------------------------------------------------------------------
interface HeatmapProps {
  width: number;
  rows: string[];
  cols: string[];
  values: number[][];
  annotate?: boolean;
  min?: number;
  max?: number;
  format?: (v: number) => string;
  legend?: string;
  colorOf?: (t: number) => string;
  cellHeight?: number;
  title?: string;
  compact?: boolean;
  /** Text to print in each cell when it differs from the value that sets the color. */
  display?: string[][];
  legendEnds?: [string, string];
}

export function Heatmap({ width, rows, cols, values, annotate = true, min = 0, max, format = (v) => num(v, 0), legend, colorOf, cellHeight, title, compact, display, legendEnds }: HeatmapProps) {
  const tip = useTip();
  const ramp = useRamp();
  const id = cleanId(useId());
  const color = colorOf ?? ramp;
  const high = max ?? Math.max(...values.flat());
  const left = Math.max(...rows.map((r) => textWidth(r))) + 12;
  const top = title ? 40 : 22;
  const cellW = (width - left - 4) / cols.length;
  const cellH = cellHeight ?? clamp(cellW * 0.8, 24, 40);
  const legendH = legend ? 58 : 6;
  const height = top + rows.length * cellH + legendH;
  const fontSize = clamp(cellW * 0.36, 8.5, 12);
  const t = (v: number) => (high === min ? 0 : (v - min) / (high - min));
  return (
    <svg width={width} height={height} role="group" aria-label={`Heatmap: ${rows.length} rows by ${cols.length} columns`}>
      {title && <text x={left} y={14} className="t-strong" style={{ fontSize: 12 }}>{title}</text>}
      {cols.map((c, j) => (compact && cellW < 26 && j % 2 ? null : (
        <text key={c} x={left + j * cellW + cellW / 2} y={top - 7} textAnchor="middle">{c}</text>
      )))}
      {rows.map((r, i) => (
        <text key={r} x={left - 8} y={top + i * cellH + cellH / 2} textAnchor="end" dominantBaseline="middle" className="t-ink">{r}</text>
      ))}
      {values.map((row, i) => row.map((v, j) => {
        const fill = color(t(v));
        const shown = display ? display[i][j] : format(v);
        const label = `${rows[i]}, ${cols[j]}: ${shown}`;
        return (
          <g key={`${i}-${j}`} className="mark" {...tipProps(tip, <><strong>{shown}</strong>{`${rows[i]} · ${cols[j]}`}</>, label, false)}>
            <rect x={left + j * cellW + 1} y={top + i * cellH + 1} width={Math.max(1, cellW - 2)} height={cellH - 2} rx="3" fill={fill} />
            {annotate && cellW >= 20 && (
              <text x={left + j * cellW + cellW / 2} y={top + i * cellH + cellH / 2} textAnchor="middle" dominantBaseline="central"
                style={{ fontSize, fill: isLight(fill) ? '#0d1a13' : '#f3eee2', fontWeight: v >= high * 0.8 ? 700 : 400, fontVariantNumeric: 'tabular-nums' }}>
                {shown}
              </text>
            )}
          </g>
        );
      }))}
      {legend && (
        <g aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-scale`}>
              {[0, 0.25, 0.5, 0.75, 1].map((s) => <stop key={s} offset={s} stopColor={color(s)} />)}
            </linearGradient>
          </defs>
          <text x={left} y={height - 38}>{legend}</text>
          <rect x={left} y={height - 30} width={Math.min(220, width - left - 10)} height="10" rx="3" fill={`url(#${id}-scale)`} />
          <text x={left} y={height - 6}>{legendEnds ? legendEnds[0] : format(min)}</text>
          <text x={left + Math.min(220, width - left - 10)} y={height - 6} textAnchor="end">{legendEnds ? legendEnds[1] : format(high)}</text>
        </g>
      )}
    </svg>
  );
}

// --- Pie and donut ---------------------------------------------------------------
export interface Slice {
  name: string;
  value: number;
  color?: string;
}

export interface PieLabels {
  name: boolean;
  value: boolean;
  percent: boolean;
  position: 'inside' | 'outside';
  leader: boolean;
}

interface PieProps {
  width: number;
  slices: Slice[];
  donut?: boolean;
  labels?: PieLabels;
  center?: { value: string; label: string };
  format?: (v: number) => string;
  effects?: Effects;
  explode?: number;
  startAngle?: number;
  maxHeight?: number;
}

const arc = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  if (r0 <= 0) return `M${cx},${cy}L${p(r1, a0)}A${r1},${r1} 0 ${large} 1 ${p(r1, a1)}Z`;
  return `M${p(r1, a0)}A${r1},${r1} 0 ${large} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0},${r0} 0 ${large} 0 ${p(r0, a0)}Z`;
};

export function PieChart({ width, slices, donut = true, labels = { name: true, value: false, percent: true, position: 'outside', leader: true }, center, format = int, effects, explode, startAngle = -Math.PI / 2, maxHeight = 340 }: PieProps) {
  const tip = useTip();
  const id = cleanId(useId());
  const { profile } = useSettings();
  const fx = effects ?? (profile.effects ? { shadow: true } : undefined);
  const total = sum(slices.map((s) => s.value));
  const outside = labels.position === 'outside';
  const narrow = width < 460;
  const lineCount = Number(labels.name) + Number(labels.value) + Number(labels.percent);
  // Room is always reserved for outside labels: a slice too small for an inside label needs it.
  const sidePad = Math.min(width * 0.3, narrow ? 96 : outside ? 150 : 110);
  const radius = Math.max(50, Math.min((width - 2 * sidePad) / 2, maxHeight / 2 - 26));
  const height = radius * 2 + 64;
  const cx = width / 2;
  const cy = height / 2;
  const inner = donut ? radius * 0.56 : 0;
  const palette = slices.map((s, i) => s.color ?? SERIES[i % SERIES.length]);
  let angle = startAngle;
  const parts = slices.map((slice, i) => {
    const a0 = angle;
    const a1 = angle + (slice.value / total) * Math.PI * 2;
    angle = a1;
    const mid = (a0 + a1) / 2;
    const share = slice.value / total;
    const lines = [labels.name ? slice.name : null, labels.value ? format(slice.value) : null, labels.percent ? `${num(share * 100, share < 0.1 ? 1 : 0)}%` : null].filter(Boolean) as string[];
    // Inside labels only where the slice can hold them; otherwise they move outside.
    const ring = radius - inner;
    const arcLength = share * 2 * Math.PI * ((radius + inner) / 2);
    const fitsInside = arcLength > Math.max(...lines.map((l) => textWidth(l, 11)), 20) + 8 && ring > lines.length * 13 + 4 && share > 0.05;
    return { slice, i, a0, a1, mid, share, lines, inside: !outside && fitsInside };
  });
  // Spread outside labels on each side so they never overlap.
  const gap = Math.max(14, lineCount * 13 + 6);
  const outsideParts = parts.filter((p) => !p.inside && p.lines.length > 0);
  const labelY = new Map<number, number>();
  for (const side of [1, -1]) {
    const group = outsideParts.filter((p) => (Math.cos(p.mid) >= 0 ? 1 : -1) === side).sort((a, b) => Math.sin(a.mid) - Math.sin(b.mid));
    let previous = -Infinity;
    for (const p of group) {
      const wanted = cy + Math.sin(p.mid) * (radius + 16);
      const placed = Math.max(wanted, previous + gap, lineCount * 7 + 6);
      labelY.set(p.i, placed);
      previous = placed;
    }
    const overflow = previous - (height - lineCount * 7);
    if (overflow > 0) for (const p of group) labelY.set(p.i, labelY.get(p.i)! - overflow);
  }
  return (
    <svg width={width} height={height} role="group" aria-label={`${donut ? 'Donut' : 'Pie'} chart of ${slices.length} categories`}>
      <EffectDefs id={id} colors={palette} />
      <g filter={effectFilter(id, fx)}>
        {parts.map((p) => {
          const shift = explode === p.i ? 10 : 0;
          const dx = Math.cos(p.mid) * shift;
          const dy = Math.sin(p.mid) * shift;
          const label = `${p.slice.name}: ${format(p.slice.value)}, ${num(p.share * 100, 1)}%`;
          return (
            <path key={p.i} className="mark" d={arc(cx + dx, cy + dy, inner, radius, p.a0, p.a1)} fill={palette[p.i]} stroke="var(--surface-1)" strokeWidth="2"
              {...tipProps(tip, <><strong>{p.slice.name}</strong>{`${format(p.slice.value)}\n${num(p.share * 100, 1)}% of total`}</>, label)} />
          );
        })}
      </g>
      {parts.map((p) => {
        if (!p.lines.length) return null;
        if (p.inside) {
          const r = (radius + inner) / 2;
          return (
            <text key={p.i} x={cx + Math.cos(p.mid) * r} y={cy + Math.sin(p.mid) * r - (p.lines.length - 1) * 6.5} textAnchor="middle" className="t-on" style={{ fontSize: 11 }} pointerEvents="none">
              {p.lines.map((line, k) => <tspan key={k} x={cx + Math.cos(p.mid) * r} dy={k === 0 ? '0.35em' : 13}>{line}</tspan>)}
            </text>
          );
        }
        const side = Math.cos(p.mid) >= 0 ? 1 : -1;
        const y = labelY.get(p.i) ?? cy;
        const elbowX = cx + side * (radius + 14);
        const textX = elbowX + side * 6;
        const edge = [cx + Math.cos(p.mid) * (radius + 1), cy + Math.sin(p.mid) * (radius + 1)];
        return (
          <g key={p.i} pointerEvents="none">
            {labels.leader && <path d={`M${edge[0].toFixed(1)},${edge[1].toFixed(1)}L${(cx + Math.cos(p.mid) * (radius + 9)).toFixed(1)},${y.toFixed(1)}L${elbowX},${y.toFixed(1)}`} fill="none" stroke="var(--text-2)" strokeWidth="1" />}
            <text x={textX} y={y - (p.lines.length - 1) * 6.5} textAnchor={side > 0 ? 'start' : 'end'} className="t-ink" style={{ fontSize: 11.5 }}>
              {p.lines.map((line, k) => (
                <tspan key={k} x={textX} dy={k === 0 ? '0.35em' : 13} style={k === 0 && labels.name ? undefined : { fill: 'var(--text-2)' }}>
                  {narrow && line.length > 16 ? `${line.slice(0, 15)}…` : line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {center && donut && (
        <g pointerEvents="none">
          <text x={cx} y={cy - 2} textAnchor="middle" className="t-strong" style={{ fontSize: Math.max(14, radius * 0.24) }}>{center.value}</text>
          <text x={cx} y={cy + 16} textAnchor="middle" style={{ fontSize: 11 }}>{center.label}</text>
        </g>
      )}
    </svg>
  );
}

// --- Likert ----------------------------------------------------------------------
interface LikertProps {
  width: number;
  statements: string[];
  values: number[][];
  options: string[];
  centered?: boolean;
}

export function Likert({ width, statements, values, options, centered = true }: LikertProps) {
  const tip = useTip();
  const narrow = width < 560;
  const lines = statements.map((s) => wrap(s, narrow ? 40 : 26));
  const left = narrow ? 8 : Math.max(...lines.flat().map((l) => textWidth(l, 12))) + 16;
  const side = 46;
  const rowH = narrow ? 62 : Math.max(44, Math.max(...lines.map((l) => l.length)) * 15 + 14);
  const top = 26;
  const height = top + statements.length * rowH + 30;
  const x = centered ? linear(-100, 100, left + side, width - side) : linear(0, 100, left + side, width - side);
  const bar = 22;
  return (
    <svg width={width} height={height} role="group" aria-label="Likert-scale chart of survey responses">
      {(centered ? (narrow ? [-50, 0, 50] : [-75, -50, -25, 0, 25, 50, 75]) : narrow ? [0, 50, 100] : [0, 25, 50, 75, 100]).map((v) => (
        <g key={v} aria-hidden="true">
          <line className="grid-line" x1={x(v)} x2={x(v)} y1={top} y2={height - 30} />
          <text x={x(v)} y={height - 12} textAnchor="middle">{Math.abs(v)}%</text>
        </g>
      ))}
      <text x={left + side - 6} y={top - 10} textAnchor="end">Unfavorable</text>
      <text x={width - side + 6} y={top - 10}>Favorable</text>
      {statements.map((statement, i) => {
        const row = values[i];
        const unfavorable = row[0] + row[1];
        const favorable = row[3] + row[4];
        let start = centered ? -(unfavorable + row[2] / 2) : 0;
        const barY = top + i * rowH + (narrow ? rowH - bar - 8 : (rowH - bar) / 2);
        return (
          <g key={i}>
            <text x={narrow ? left : left - 10} y={narrow ? top + i * rowH + 4 : top + i * rowH + rowH / 2 - (lines[i].length - 1) * 7.5} textAnchor={narrow ? 'start' : 'end'} className="t-ink" style={{ fontSize: 12 }}>
              {lines[i].map((line, k) => <tspan key={k} x={narrow ? left : left - 10} dy={k === 0 ? (narrow ? 12 : '0.35em') : 15}>{line}</tspan>)}
            </text>
            {row.map((v, k) => {
              const x0 = x(start);
              const w = x(start + v) - x0;
              start += v;
              return (
                <g key={k} className="mark" {...tipProps(tip, <><strong>{v}%</strong>{`${options[k]}\n${statement}`}</>, `${statement} ${options[k]}: ${v}%`)}>
                  <rect x={x0 + 1} y={barY} width={Math.max(0, w - 2)} height={bar} rx="2" fill={DIVERGING[k]} />
                  {w > 24 && <text x={x0 + w / 2} y={barY + bar / 2} textAnchor="middle" dominantBaseline="central" className={k === 2 ? 't-on' : 't-on'} style={{ fontSize: 10.5 }}>{v}</text>}
                </g>
              );
            })}
            <text x={left + side - 6} y={barY + bar / 2} textAnchor="end" dominantBaseline="central" className="t-strong">{unfavorable}%</text>
            <text x={width - side + 6} y={barY + bar / 2} dominantBaseline="central" className="t-strong">{favorable}%</text>
          </g>
        );
      })}
      {centered && <line x1={x(0)} x2={x(0)} y1={top - 4} y2={height - 30} stroke="var(--text-2)" strokeWidth="1" />}
    </svg>
  );
}

// --- Waterfall -------------------------------------------------------------------
export interface WaterfallStep {
  name: string;
  value: number;
  total?: boolean;
  highlight?: boolean;
}

export function Waterfall({ width, height = 320, steps, format = int }: { width: number; height?: number; steps: WaterfallStep[]; format?: (v: number) => string }) {
  const tip = useTip();
  let running = 0;
  const bars = steps.map((step) => {
    if (step.total) {
      running = step.value;
      return { ...step, from: 0, to: step.value };
    }
    const from = running;
    running += step.value;
    return { ...step, from, to: running };
  });
  const high = niceMax(Math.max(...bars.map((b) => Math.max(b.from, b.to))) * 1.08);
  const values = ticks(0, high, 5);
  const left = Math.max(...values.map((v) => textWidth(format(v)))) + 14;
  const top = 22;
  const bottom = 46;
  const band = (width - left - 8) / steps.length;
  const thick = Math.min(40, band * 0.6);
  const y = linear(0, high, height - bottom, top);
  return (
    <svg width={width} height={height} role="group" aria-label="Waterfall chart">
      <YAxis values={values} y={y} x0={left} x1={width - 8} format={format} />
      {bars.map((b, i) => {
        const x = left + i * band + (band - thick) / 2;
        const upper = Math.min(y(b.from), y(b.to));
        const h = Math.abs(y(b.from) - y(b.to));
        const fill = b.total ? 'var(--series-2)' : b.highlight ? 'var(--series-6)' : 'var(--neutral-mark)';
        const text = b.total ? format(b.value) : `${b.value > 0 ? '+' : '−'}${format(Math.abs(b.value))}`;
        return (
          <g key={i}>
            {i > 0 && <line x1={x - (band - thick)} x2={x + thick} y1={y(b.from)} y2={y(b.from)} stroke="var(--text-2)" strokeWidth="1" />}
            <g className="mark" {...tipProps(tip, <><strong>{text}</strong>{`${b.name}\nRunning total: ${format(b.to)}`}</>, `${b.name}: ${text}. Running total ${format(b.to)}`)}>
              <rect x={x} y={upper} width={thick} height={Math.max(1, h)} rx="3" fill={fill} />
            </g>
            <text x={x + thick / 2} y={upper - 7} textAnchor="middle" className="t-strong">{text}</text>
            <text x={left + i * band + band / 2} y={height - bottom + 16} textAnchor="middle" className="t-ink" style={{ fontSize: 11 }}>
              {wrap(b.name, Math.max(8, Math.floor(band / 7))).slice(0, 2).map((line, k) => <tspan key={k} x={left + i * band + band / 2} dy={k === 0 ? 0 : 13}>{line}</tspan>)}
            </text>
          </g>
        );
      })}
      <line className="axis-line" x1={left} x2={width - 8} y1={y(0)} y2={y(0)} />
    </svg>
  );
}

// --- Histogram -------------------------------------------------------------------
interface HistogramProps {
  width: number;
  height?: number;
  values: number[];
  binWidth: number;
  max: number;
  markers?: { value: number; label: string; color: string }[];
  shadeFrom?: number;
  shadeLabel?: string;
  xLabel: string;
  unit?: string;
}

export function Histogram({ width, height = 320, values, binWidth, max, markers = [], shadeFrom, shadeLabel, xLabel, unit = '' }: HistogramProps) {
  const tip = useTip();
  const count = Math.ceil(max / binWidth);
  const bins = Array.from({ length: count }, () => 0);
  for (const v of values) bins[Math.min(count - 1, Math.floor(v / binWidth))] += 1;
  const high = niceMax(Math.max(...bins) * 1.05);
  const yTicks = ticks(0, high, 5);
  const left = Math.max(...yTicks.map((v) => textWidth(int(v)))) + 14;
  const top = 34;
  const bottom = 44;
  const x = linear(0, max, left, width - 10);
  const y = linear(0, high, height - bottom, top);
  return (
    <svg width={width} height={height} role="group" aria-label={`Histogram of ${xLabel}`}>
      <YAxis values={yTicks} y={y} x0={left} x1={width - 10} format={int} />
      {shadeFrom !== undefined && (
        <g>
          <rect x={x(shadeFrom)} y={top} width={x(max) - x(shadeFrom)} height={height - bottom - top} fill="var(--series-6)" opacity="0.1" />
          {shadeLabel && wrap(shadeLabel, 22).map((line, i) => (
            <text key={i} x={(x(shadeFrom) + x(max)) / 2} y={top + (height - bottom - top) * 0.42 + i * 15} textAnchor="middle" className="t-ink">{line}</text>
          ))}
        </g>
      )}
      {bins.map((n, i) => {
        const x0 = x(i * binWidth);
        const w = x((i + 1) * binWidth) - x0;
        const label = `${i * binWidth} to ${(i + 1) * binWidth}${unit}: ${int(n)} (${num((n / values.length) * 100, 1)}%)`;
        return (
          <g key={i} className="mark" {...tipProps(tip, <><strong>{int(n)}</strong>{`${i * binWidth} to ${(i + 1) * binWidth}${unit}\n${num((n / values.length) * 100, 1)}% of the total`}</>, label)}>
            <rect x={x0} y={top} width={w} height={height - bottom - top} fill="transparent" />
            <path d={barPath(x0 + 1, y(n), Math.max(1, w - 2), y(0) - y(n), false, 2)} fill="var(--series-2)" />
          </g>
        );
      })}
      {markers.map((m, i) => (
        <g key={m.label}>
          <line x1={x(m.value)} x2={x(m.value)} y1={top - 6 - i * 0} y2={height - bottom} stroke={m.color} strokeWidth="1.5" strokeDasharray="6 4" />
          <text x={x(m.value) + 5} y={top + 6 + i * 16} className="t-ink">{m.label}</text>
        </g>
      ))}
      <line className="axis-line" x1={left} x2={width - 10} y1={y(0)} y2={y(0)} />
      <BandLabels labels={ticks(0, max, width < 480 ? 5 : 8).map(String)} x={(i) => x(ticks(0, max, width < 480 ? 5 : 8)[i])} y={height - bottom + 16} width={width - left} />
      <text x={(left + width) / 2} y={height - 6} textAnchor="middle">{xLabel}</text>
    </svg>
  );
}

// --- Box plot --------------------------------------------------------------------
export function BoxPlot({ width, groups, xLabel, max }: { width: number; groups: { name: string; values: number[] }[]; xLabel: string; max?: number }) {
  const tip = useTip();
  const left = Math.max(...groups.map((g) => textWidth(g.name))) + 14;
  const rowH = 54;
  const top = 10;
  const height = top + groups.length * rowH + 44;
  const high = max ?? niceMax(Math.max(...groups.flatMap((g) => g.values)));
  const x = linear(0, high, left, width - 12);
  return (
    <svg width={width} height={height} role="group" aria-label={`Box plots of ${xLabel}`}>
      <XAxis values={ticks(0, high, width < 480 ? 4 : 6)} x={x} y0={top} y1={top + groups.length * rowH} format={(v) => num(v, 0)} />
      {groups.map((g, i) => {
        const q1 = quantile(g.values, 0.25);
        const q3 = quantile(g.values, 0.75);
        const mid = medianOf(g.values);
        const fence = q3 + 1.5 * (q3 - q1);
        const whiskerHigh = Math.max(...g.values.filter((v) => v <= fence));
        const whiskerLow = Math.min(...g.values);
        const outliers = g.values.filter((v) => v > fence);
        const cy = top + i * rowH + rowH / 2;
        const label = `${g.name}: median ${num(mid, 1)}, middle half ${num(q1, 1)} to ${num(q3, 1)}, ${outliers.length} long waits beyond ${num(fence, 1)}`;
        return (
          <g key={g.name} className="mark" {...tipProps(tip, <><strong>{g.name}</strong>{`Median: ${num(mid, 1)}\nMiddle half: ${num(q1, 1)} to ${num(q3, 1)}\nBeyond ${num(fence, 1)}: ${outliers.length} of ${g.values.length}`}</>, label)}>
            <rect x={left} y={cy - rowH / 2} width={width - left - 12} height={rowH} fill="transparent" />
            <text x={left - 8} y={cy} textAnchor="end" dominantBaseline="middle" className="t-ink">{g.name}</text>
            <line x1={x(whiskerLow)} x2={x(whiskerHigh)} y1={cy} y2={cy} stroke="var(--series-2)" strokeWidth="1.5" />
            <line x1={x(whiskerHigh)} x2={x(whiskerHigh)} y1={cy - 7} y2={cy + 7} stroke="var(--series-2)" strokeWidth="1.5" />
            <rect x={x(q1)} y={cy - 11} width={Math.max(2, x(q3) - x(q1))} height="22" rx="3" fill="var(--series-2)" fillOpacity="0.35" stroke="var(--series-2)" strokeWidth="1.5" />
            <line x1={x(mid)} x2={x(mid)} y1={cy - 11} y2={cy + 11} stroke="var(--gold)" strokeWidth="2.5" />
            {outliers.map((v, k) => <circle key={k} cx={x(v)} cy={cy} r="2.5" fill="var(--series-6)" opacity="0.75" />)}
          </g>
        );
      })}
      <text x={(left + width) / 2} y={height - 6} textAnchor="middle">{xLabel}</text>
    </svg>
  );
}

// --- Connected drill-down --------------------------------------------------------
interface DrilldownProps {
  width: number;
  top: Slice[];
  focus: string;
  detail: Slice[];
  base?: 'both' | 'subgroup' | 'overall';
}

const DETAIL_SHADES = [1, 0.78, 0.58, 0.42];

export function Drilldown({ width, top, focus, detail, base = 'both' }: DrilldownProps) {
  const tip = useTip();
  const stacked = width < 560;
  const total = sum(top.map((s) => s.value));
  const focusSlice = top.find((s) => s.name === focus)!;
  const subtotal = focusSlice.value;
  const radius = stacked ? Math.min(110, width / 2 - 24) : Math.min(120, width * 0.19);
  const cx = stacked ? width / 2 : radius + 24;
  const cy = radius + 34;
  const barX = stacked ? 16 : cx + radius + Math.max(40, width * 0.09);
  const barTop = stacked ? cy + radius + 56 : 34;
  const barH = stacked ? 190 : radius * 2;
  const barW = 46;
  const height = stacked ? barTop + barH + 20 : barTop + barH + 28;
  // Rotate so the focus slice faces right (toward the bar).
  const span = (subtotal / total) * Math.PI * 2;
  let angle = -span / 2;
  const ordered = [focusSlice, ...top.filter((s) => s.name !== focus)];
  const arcs = ordered.map((slice) => {
    const a0 = angle;
    angle += (slice.value / total) * Math.PI * 2;
    return { slice, a0, a1: angle };
  });
  let cursor = barTop + barH;
  const blocks = detail.map((d, i) => {
    const h = (d.value / subtotal) * barH;
    cursor -= h;
    return { d, y: cursor, h, shade: DETAIL_SHADES[i % DETAIL_SHADES.length] };
  });
  const line = (d: Slice) => {
    const ofSub = `${num((d.value / subtotal) * 100, 0)}% of ${focus.toLowerCase()}`;
    const ofAll = `${num((d.value / total) * 100, 1)}% of all`;
    return base === 'subgroup' ? ofSub : base === 'overall' ? ofAll : `${ofSub} · ${ofAll}`;
  };
  const edge = (a: number) => [cx + 10 + Math.cos(a) * radius, cy + Math.sin(a) * radius];
  return (
    <svg width={width} height={height} role="group" aria-label={`Pie of ${int(total)} with ${focus} broken down in a connected bar`}>
      <text x={cx} y={16} textAnchor="middle" className="t-strong">All {int(total)}</text>
      <text x={stacked ? barX : barX + barW / 2} y={barTop - (stacked ? 20 : 12)} textAnchor={stacked ? 'start' : 'middle'} className="t-strong">{focus}: {int(subtotal)}</text>
      {arcs.map(({ slice, a0, a1 }, i) => {
        const isFocus = slice.name === focus;
        const dx = isFocus ? 10 : 0;
        const mid = (a0 + a1) / 2;
        const share = slice.value / total;
        const label = `${slice.name}: ${int(slice.value)}, ${num(share * 100, 0)}% of all`;
        return (
          <g key={slice.name}>
            <path className="mark" d={arc(cx + dx, cy, 0, radius, a0, a1)} fill={isFocus ? 'var(--gold)' : (slice.color ?? SERIES[1])} stroke="var(--surface-1)" strokeWidth="2"
              {...tipProps(tip, <><strong>{slice.name}</strong>{`${int(slice.value)}\n${num(share * 100, 0)}% of all`}</>, label)} />
            <text x={cx + dx + Math.cos(mid) * radius * (isFocus ? 0.66 : 0.5)} y={cy + Math.sin(mid) * radius * 0.5 - 13} textAnchor="middle" className={isFocus ? 't-on-dark' : 't-on'} style={{ fontSize: isFocus ? 10 : 12 }} pointerEvents="none">
              {[slice.name, int(slice.value), `${num(share * 100, 0)}%`].map((t, k) => <tspan key={k} x={cx + dx + Math.cos(mid) * radius * (isFocus ? 0.66 : 0.5)} dy={k === 0 ? '0.35em' : 13}>{t}</tspan>)}
            </text>
            {i === 0 && !stacked && (
              <g stroke="var(--text-2)" strokeWidth="1" fill="none">
                <line x1={edge(a0)[0]} y1={edge(a0)[1]} x2={barX} y2={barTop} />
                <line x1={edge(a1)[0]} y1={edge(a1)[1]} x2={barX} y2={barTop + barH} />
              </g>
            )}
          </g>
        );
      })}
      {blocks.map(({ d, y, h, shade }) => {
        const label = `${d.name}: ${int(d.value)}. ${num((d.value / subtotal) * 100, 0)}% of ${focus.toLowerCase()}, ${num((d.value / total) * 100, 1)}% of all`;
        return (
          <g key={d.name}>
            <rect className="mark" x={barX} y={y + 1} width={barW} height={Math.max(1, h - 2)} rx="3" fill="var(--gold)" fillOpacity={shade}
              {...tipProps(tip, <><strong>{d.name}: {int(d.value)}</strong>{`${num((d.value / subtotal) * 100, 0)}% of ${focus.toLowerCase()}\n${num((d.value / total) * 100, 1)}% of all`}</>, label)} />
            <text x={barX + barW + 10} y={y + h / 2 - 6} className="t-strong" style={{ fontSize: 12 }}>{d.name}: {int(d.value)}</text>
            <text x={barX + barW + 10} y={y + h / 2 + 9} style={{ fontSize: 10.5 }}>{line(d)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// --- Timeline --------------------------------------------------------------------
export interface Stage {
  name: string;
  kind: string;
  start: number;
  end: number;
}

export function Timeline({ width, stages }: { width: number; stages: Stage[] }) {
  const tip = useTip();
  const narrow = width < 560;
  const left = narrow ? 8 : Math.max(...stages.map((s) => textWidth(s.name, 12))) + 16;
  const rowH = narrow ? 44 : 30;
  const top = 26;
  const end = Math.max(...stages.map((s) => s.end));
  const high = niceMax(end, 6);
  const height = top + stages.length * rowH + 40;
  const x = linear(0, high, left, width - 16);
  return (
    <svg width={width} height={height} role="group" aria-label="Timeline of processing stages">
      <XAxis values={ticks(0, high, narrow ? 4 : 7)} x={x} y0={top} y1={top + stages.length * rowH} format={(v) => `${v}h`} />
      {stages.map((s, i) => {
        const waiting = s.kind === 'Waiting';
        const y = top + i * rowH + (narrow ? 20 : 6);
        const w = Math.max(3, x(s.end) - x(s.start));
        const hours = s.end - s.start;
        const label = `${s.name}: ${s.kind.toLowerCase()}, ${num(hours, 1)} hours, from hour ${num(s.start, 1)} to ${num(s.end, 1)}`;
        return (
          <g key={s.name} className="mark" {...tipProps(tip, <><strong>{num(hours, 1)} hours</strong>{`${s.name}\n${s.kind}: hour ${num(s.start, 1)} to ${num(s.end, 1)}`}</>, label)}>
            <rect x={left} y={top + i * rowH} width={width - left - 16} height={rowH} fill="transparent" />
            <text x={narrow ? left : left - 10} y={narrow ? top + i * rowH + 12 : y + 9} textAnchor={narrow ? 'start' : 'end'} dominantBaseline="middle" className="t-ink" style={{ fontSize: 12 }}>{s.name}</text>
            <rect x={x(s.start)} y={y} width={w} height="18" rx="4" fill={waiting ? 'var(--gold)' : 'var(--series-2)'} fillOpacity={waiting ? 0.85 : 1} />
            {w > 46 && <text x={x(s.start) + w / 2} y={y + 9} textAnchor="middle" dominantBaseline="central" className={waiting ? 't-on-dark' : 't-on'} style={{ fontSize: 10.5 }}>{num(hours, 1)}h</text>}
          </g>
        );
      })}
      <text x={(left + width) / 2} y={height - 6} textAnchor="middle">Hours since the request was submitted</text>
    </svg>
  );
}

// --- Workflow diagram ------------------------------------------------------------
export interface Step {
  name: string;
  kind: string;
  seconds: number;
}

export function Workflow({ width, steps, emphasize = 'all' }: { width: number; steps: Step[]; emphasize?: 'all' | 'value' | 'policy' }) {
  const tip = useTip();
  const columns = width < 520 ? 1 : width < 820 ? 2 : 3;
  const gapX = 34;
  const gapY = 30;
  const boxW = (width - (columns - 1) * gapX - 4) / columns;
  const boxH = 84;
  const rows = Math.ceil(steps.length / columns);
  const height = rows * boxH + (rows - 1) * gapY + 8;
  const longest = Math.max(...steps.map((s) => s.seconds));
  const position = (i: number) => {
    const row = Math.floor(i / columns);
    const inRow = i % columns;
    const column = row % 2 === 0 ? inRow : columns - 1 - inRow;      // serpentine
    return { x: 2 + column * (boxW + gapX), y: 4 + row * (boxH + gapY) };
  };
  const arrows: ReactNode[] = [];
  for (let i = 0; i < steps.length - 1; i += 1) {
    const a = position(i);
    const b = position(i + 1);
    let d: string;
    if (a.y !== b.y) d = `M${a.x + boxW / 2},${a.y + boxH}L${b.x + boxW / 2},${b.y - 5}`;
    else if (b.x > a.x) d = `M${a.x + boxW},${a.y + boxH / 2}L${b.x - 5},${b.y + boxH / 2}`;
    else d = `M${a.x},${a.y + boxH / 2}L${b.x + boxW + 5},${b.y + boxH / 2}`;
    arrows.push(<path key={i} d={d} stroke="var(--text-2)" strokeWidth="1.5" fill="none" markerEnd="url(#wf-arrow)" />);
  }
  return (
    <svg width={width} height={height} role="group" aria-label="Workflow diagram of the ordering process">
      <defs>
        <marker id="wf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0L10,5L0,10Z" fill="var(--text-2)" />
        </marker>
      </defs>
      {arrows}
      {steps.map((s, i) => {
        const { x, y } = position(i);
        const value = s.kind === 'Value-adding';
        const color = value ? 'var(--series-1)' : 'var(--gold)';
        const dim = emphasize !== 'all' && (emphasize === 'value') !== value;
        const label = `Step ${i + 1}: ${s.name}. ${s.kind}, ${s.seconds} seconds`;
        return (
          <g key={s.name} opacity={dim ? 0.3 : 1} className="mark" {...tipProps(tip, <><strong>{s.seconds} seconds</strong>{`Step ${i + 1}: ${s.name}\n${s.kind}`}</>, label)}>
            <rect x={x} y={y} width={boxW} height={boxH} rx="12" fill={value ? 'var(--accent-wash)' : 'var(--surface-2)'} stroke={color} strokeWidth={value ? 2.2 : 1.3} strokeDasharray={value ? undefined : '5 3'} />
            <circle cx={x + 20} cy={y + 20} r="11" fill={color} />
            <text x={x + 20} y={y + 20} textAnchor="middle" dominantBaseline="central" className={value ? 't-on' : 't-on-dark'} style={{ fontSize: 11 }}>{i + 1}</text>
            <text x={x + 38} y={y + 12} className="t-ink" style={{ fontSize: 11.5 }}>
              {wrap(s.name, Math.max(12, Math.floor((boxW - 46) / 6.4))).slice(0, 2).map((lineText, k) => <tspan key={k} x={x + 38} dy={k === 0 ? '0.9em' : 13}>{lineText}</tspan>)}
            </text>
            <text x={x + 14} y={y + boxH - 24} className="t-strong" style={{ fontSize: 11.5 }}>{s.seconds} s</text>
            <rect x={x + 14} y={y + boxH - 17} width={boxW - 28} height="6" rx="3" fill="var(--surface-3)" />
            <rect x={x + 14} y={y + boxH - 17} width={(boxW - 28) * (s.seconds / longest)} height="6" rx="3" fill={color} />
          </g>
        );
      })}
    </svg>
  );
}

export { niceMax };
