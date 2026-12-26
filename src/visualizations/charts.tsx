/**
 * Foundational browser charts: bars, lines, stacked areas and scatter plots.
 * These are browser-native SVG, not Matplotlib output. Marks follow a few fixed
 * rules: thin bars from a zero baseline, 2px lines, a surface-colored gap between
 * touching marks, and text in text colors (never in the series color).
 */
import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { num } from '../data/format';
import { useSettings } from '../settings';
import {
  BandLabels,
  SERIES,
  XAxis,
  YAxis,
  barPath,
  clamp,
  linear,
  niceMax,
  textWidth,
  ticks,
  tipProps,
  useTip,
  wrap,
} from './core';

export interface Series {
  name: string;
  values: number[];
  color?: string;
  dashed?: boolean;
}

export interface Effects {
  gradient?: boolean;
  shadow?: boolean;
  light?: boolean;
}

export const cleanId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

/** SVG filters and gradients for the optional presentation effects. */
export function EffectDefs({ id, colors }: { id: string; colors: string[] }) {
  return (
    <defs>
      {colors.map((color, i) => (
        <linearGradient key={`v${i}`} id={`${id}-gv${i}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="1" />
        </linearGradient>
      ))}
      {colors.map((color, i) => (
        <linearGradient key={`h${i}`} id={`${id}-gh${i}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="1" />
        </linearGradient>
      ))}
      <filter id={`${id}-shadow`} x="-30%" y="-30%" width="170%" height="170%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="blur" />
        <feOffset in="blur" dx="3" dy="4" result="moved" />
        <feComponentTransfer in="moved" result="soft">
          <feFuncA type="linear" slope="0.6" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="soft" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id={`${id}-light`} x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bump" />
        <feSpecularLighting in="bump" surfaceScale="5" specularConstant="1" specularExponent="20" lightingColor="#ffffff" result="shine">
          {/* A low light catches the raised edges and leaves flat fills their true color. */}
          <feDistantLight azimuth="225" elevation="25" />
        </feSpecularLighting>
        <feComposite in="shine" in2="SourceAlpha" operator="in" result="shineIn" />
        <feComposite in="SourceGraphic" in2="shineIn" operator="arithmetic" k1="0" k2="1" k3="0.9" k4="0" />
      </filter>
      <filter id={`${id}-both`} x="-30%" y="-30%" width="170%" height="170%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="blur" />
        <feOffset in="blur" dx="3" dy="4" result="moved" />
        <feComponentTransfer in="moved" result="soft">
          <feFuncA type="linear" slope="0.6" />
        </feComponentTransfer>
        <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bump" />
        <feSpecularLighting in="bump" surfaceScale="5" specularConstant="1" specularExponent="20" lightingColor="#ffffff" result="shine">
          {/* A low light catches the raised edges and leaves flat fills their true color. */}
          <feDistantLight azimuth="225" elevation="25" />
        </feSpecularLighting>
        <feComposite in="shine" in2="SourceAlpha" operator="in" result="shineIn" />
        <feComposite in="SourceGraphic" in2="shineIn" operator="arithmetic" k1="0" k2="1" k3="0.9" k4="0" result="lit" />
        <feMerge>
          <feMergeNode in="soft" />
          <feMergeNode in="lit" />
        </feMerge>
      </filter>
    </defs>
  );
}

export const effectFilter = (id: string, fx?: Effects) =>
  fx?.shadow && fx?.light ? `url(#${id}-both)` : fx?.shadow ? `url(#${id}-shadow)` : fx?.light ? `url(#${id}-light)` : undefined;

// --- Horizontal bars -----------------------------------------------------------
interface HBarProps {
  width: number;
  categories: string[];
  series: Series[];
  sub?: string[];
  colors?: string[];
  format?: (v: number) => string;
  max?: number;
  target?: { value: number; label: string };
  effects?: Effects;
  labels?: 'smart' | 'outside' | 'none';
  tickFormat?: (v: number) => string;
  axisLabel?: string;
  /** Extra SVG drawn on top, e.g. a watermark, so that it is part of any export. */
  overlay?: (width: number, height: number) => ReactNode;
}

export function HBar({ width, categories, series, sub, colors, format = (v) => num(v, 1), max, target, effects, labels = 'outside', tickFormat, axisLabel, overlay }: HBarProps) {
  const tip = useTip();
  const id = cleanId(useId());
  const { profile } = useSettings();
  // The Presentation profile adds a gradient and a soft shadow unless a chart sets its own effects.
  const fx: Effects = effects ?? (profile.effects ? { gradient: true, shadow: true } : {});
  const labelLines = categories.map((c) => wrap(c, width < 480 ? 16 : 24));
  const left = Math.min(width * 0.42, Math.max(...labelLines.flat().map((l) => textWidth(l, 12))) + 16);
  const all = series.flatMap((s) => s.values);
  const top = max ?? niceMax(Math.max(...all, target?.value ?? 0) * 1.02);
  const longest = Math.max(...all.map((v) => textWidth(format(v), 12)));
  const right = labels === 'none' ? 14 : longest + 16;
  const thickness = series.length > 1 ? 14 : 20;
  const band = Math.max(series.length * (thickness + 2) + 16, sub ? 46 : 38);
  const padTop = target ? 22 : 8;
  const height = padTop + categories.length * band + (axisLabel ? 44 : 28);
  const x = linear(0, top, left, width - right);
  const palette = series.map((s, i) => s.color ?? SERIES[i]);
  const gradientColors = colors ?? palette;
  return (
    <svg width={width} height={height} role="group" aria-label="Horizontal bar chart">
      <EffectDefs id={id} colors={gradientColors} />
      <XAxis values={ticks(0, top, width < 480 ? 3 : 5)} x={x} y0={padTop} y1={padTop + categories.length * band} format={tickFormat ?? format} />
      <g filter={effectFilter(id, fx)}>
        {categories.map((category, c) =>
          series.map((s, k) => {
            const value = s.values[c];
            const y = padTop + c * band + (band - series.length * (thickness + 2)) / 2 + k * (thickness + 2);
            const w = Math.max(0, x(value) - left);
            const colorIndex = colors ? c : k;
            const fill = fx.gradient ? `url(#${id}-gh${colorIndex})` : (colors?.[c] ?? palette[k]);
            const text = format(value);
            const inside = labels === 'smart' && w > textWidth(text, 12) + 18;
            return (
              <g key={`${c}-${k}`} className="mark" {...tipProps(tip, <><strong>{text}</strong>{category}{series.length > 1 ? ` · ${s.name}` : ''}</>, `${category}${series.length > 1 ? `, ${s.name}` : ''}: ${text}`)}>
                <rect x={left} y={y - 4} width={Math.max(w, 24)} height={thickness + 8} fill="transparent" />
                <path d={barPath(left, y, w, thickness, true)} fill={fill} />
                {labels !== 'none' && (profile.labels === 'all' || series.length === 1 || labels === 'smart') && (
                  <text x={inside ? x(value) - 8 : x(value) + 6} y={y + thickness / 2} textAnchor={inside ? 'end' : 'start'} dominantBaseline="central" className={inside ? 't-on' : 't-strong'} style={{ fontSize: 12 }}>
                    {text}
                  </text>
                )}
              </g>
            );
          }),
        )}
      </g>
      {categories.map((_, c) => (
        <text key={c} x={left - 10} y={padTop + c * band + band / 2 - (labelLines[c].length - 1) * 7 - (sub ? 6 : 0)} textAnchor="end" className="t-ink" style={{ fontSize: 12 }}>
          {labelLines[c].map((line, i) => (
            <tspan key={i} x={left - 10} dy={i === 0 ? '0.35em' : 14}>
              {line}
            </tspan>
          ))}
          {sub && (
            <tspan x={left - 10} dy={14} style={{ fill: 'var(--text-2)', fontSize: 10.5 }}>
              {sub[c]}
            </tspan>
          )}
        </text>
      ))}
      <line className="axis-line" x1={left} x2={left} y1={padTop} y2={padTop + categories.length * band} />
      {target && (
        <g>
          <line className="ref-line" x1={x(target.value)} x2={x(target.value)} y1={padTop - 4} y2={padTop + categories.length * band} />
          <text x={x(target.value)} y={padTop - 9} textAnchor={x(target.value) > width - 90 ? 'end' : 'middle'}>
            {target.label}
          </text>
        </g>
      )}
      {axisLabel && (
        <text x={(left + width - right) / 2} y={height - 6} textAnchor="middle">
          {axisLabel}
        </text>
      )}
      {overlay?.(width, height)}
    </svg>
  );
}

// --- Vertical bars -------------------------------------------------------------
interface VBarProps {
  width: number;
  height?: number;
  categories: string[];
  series: Series[];
  colors?: string[];
  format?: (v: number) => string;
  tickFormat?: (v: number) => string;
  yMin?: number;
  yMax?: number;
  target?: { value: number; label: string };
  effects?: Effects;
  labels?: 'all' | 'none';
  axisLabel?: string;
  annotations?: { index: number; text: string }[];
}

export function VBar({ width, height = 300, categories, series, colors, format = (v) => num(v, 1), tickFormat, yMin = 0, yMax, target, effects: ownEffects, labels = 'all', axisLabel, annotations }: VBarProps) {
  const tip = useTip();
  const id = cleanId(useId());
  const { profile } = useSettings();
  const effects: Effects | undefined = ownEffects ?? (profile.effects ? { gradient: true, shadow: true } : undefined);
  const all = series.flatMap((s) => s.values);
  const top = yMax ?? niceMax(Math.max(...all, target?.value ?? 0) * 1.08);
  const values = ticks(yMin, top, 5);
  const fmtTick = tickFormat ?? format;
  const left = Math.max(...values.map((v) => textWidth(fmtTick(v)))) + 16 + (axisLabel ? 16 : 0);
  const right = target ? 12 : 8;
  const padTop = annotations?.length ? 74 : 20;
  const bottom = 30;
  const plotW = width - left - right;
  const band = plotW / categories.length;
  const thickness = Math.min(24, Math.max(6, (band - 10) / series.length - 2));
  const y = linear(yMin, top, height - bottom, padTop);
  const palette = series.map((s, i) => s.color ?? SERIES[i]);
  const gradientColors = colors ?? palette;
  const fits = thickness * series.length + 4 >= textWidth(format(Math.max(...all)), 11) * (series.length > 1 ? 0.7 : 0.6);
  return (
    <svg width={width} height={height} role="group" aria-label="Bar chart">
      <EffectDefs id={id} colors={gradientColors} />
      <YAxis values={values} y={y} x0={left} x1={width - right} format={fmtTick} />
      <g filter={effectFilter(id, effects)}>
        {categories.map((category, c) =>
          series.map((s, k) => {
            const value = s.values[c];
            const group = series.length * (thickness + 2) - 2;
            const x = left + c * band + (band - group) / 2 + k * (thickness + 2);
            const h = Math.max(0, y(yMin) - y(value));
            const colorIndex = colors ? c : k;
            const fill = effects?.gradient ? `url(#${id}-gv${colorIndex})` : (colors?.[c] ?? palette[k]);
            const text = format(value);
            return (
              <g key={`${c}-${k}`} className="mark" {...tipProps(tip, <><strong>{text}</strong>{category}{series.length > 1 ? ` · ${s.name}` : ''}</>, `${category}${series.length > 1 ? `, ${s.name}` : ''}: ${text}`)}>
                <rect x={x - 4} y={y(value) - 4} width={thickness + 8} height={h + 4} fill="transparent" />
                <path d={barPath(x, y(value), thickness, h)} fill={fill} />
                {labels === 'all' && fits && (profile.labels === 'all' || categories.length <= 6 || value === Math.max(...s.values) || value === Math.min(...s.values) || c === categories.length - 1) && (
                  <text x={x + thickness / 2} y={y(value) - 6} textAnchor="middle" className="t-strong" style={{ fontSize: 11 }}>
                    {text}
                  </text>
                )}
              </g>
            );
          }),
        )}
      </g>
      <line className="axis-line" x1={left} x2={width - right} y1={y(yMin)} y2={y(yMin)} />
      <BandLabels labels={categories} x={(i) => left + i * band + band / 2} y={height - 10} width={plotW} />
      {target && (
        <g>
          <line className="ref-line" x1={left} x2={width - right} y1={y(target.value)} y2={y(target.value)} />
          <text x={width - right - 4} y={y(target.value) - 6} textAnchor="end">
            {target.label}
          </text>
        </g>
      )}
      {annotations?.map((note, i) => {
        const cx = left + note.index * band + band / 2;
        const lines = wrap(note.text, width < 520 ? 16 : 24);
        const boxW = Math.max(...lines.map((l) => textWidth(l, 11))) + 16;
        const boxX = clamp(cx - boxW / 2 - (i % 2 ? 0 : 20), left, width - right - boxW);
        const boxY = 6 + (i % 2) * 6;
        const boxH = lines.length * 14 + 10;
        const value = Math.max(...series.map((s) => s.values[note.index]));
        return (
          <g key={i}>
            <line x1={cx} x2={cx} y1={boxY + boxH} y2={y(value) - 20} stroke="var(--gold)" strokeWidth="1.2" />
            <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="8" fill="var(--surface-2)" stroke="var(--gold)" />
            <text x={boxX + 8} y={boxY + 5} className="t-ink" style={{ fontSize: 11 }}>
              {lines.map((line, k) => (
                <tspan key={k} x={boxX + 8} dy={14}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {axisLabel && (
        <text transform={`translate(12 ${(height - bottom + padTop) / 2}) rotate(-90)`} textAnchor="middle">
          {axisLabel}
        </text>
      )}
    </svg>
  );
}

// --- Lines -----------------------------------------------------------------------
export interface LineContext {
  x: (i: number) => number;
  y: (v: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

interface LineProps {
  width: number;
  height?: number;
  x: string[];
  series: Series[];
  format?: (v: number) => string;
  tickFormat?: (v: number) => string;
  yMin?: number;
  yMax?: number;
  endLabels?: boolean;
  markers?: boolean;
  band?: { from: number; to: number; label?: string };
  marker?: { index: number; label: string };
  target?: { value: number; label: string };
  cursor?: number | null;
  onCursor?: (index: number | null) => void;
  crosshair?: boolean;
  readout?: (index: number) => ReactNode;
  extra?: (context: LineContext) => ReactNode;
  underlay?: (context: LineContext) => ReactNode;
  lineFilter?: string;
  everyPointLabeled?: boolean;
  axisLabel?: string;
  rightAxis?: { min: number; max: number; format: (v: number) => string; seriesIndex: number };
}

export function LineChart({
  width, height = 300, x: labels, series, format = (v) => num(v, 1), tickFormat, yMin, yMax, endLabels = true, markers,
  band, marker, target, cursor, onCursor, crosshair = true, readout, extra, underlay, lineFilter, everyPointLabeled, axisLabel, rightAxis,
}: LineProps) {
  const tip = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const active = cursor !== undefined ? cursor : hover;
  const primary = rightAxis ? series.filter((_, i) => i !== rightAxis.seriesIndex) : series;
  const all = primary.flatMap((s) => s.values);
  const low = yMin ?? Math.min(0, ...all);
  const high = yMax ?? niceMax(Math.max(...all, target?.value ?? 0) * 1.05);
  const values = ticks(low, high, 5);
  const fmtTick = tickFormat ?? format;
  const left = Math.max(...values.map((v) => textWidth(fmtTick(v)))) + 14 + (axisLabel ? 16 : 0);
  const endWidth = endLabels ? Math.max(...series.map((s) => textWidth(s.name, 11.5))) + 14 : 0;
  const right = rightAxis ? 46 : Math.min(endWidth, width * 0.3) + 10;
  const top = 18;
  const bottom = 30;
  const xs = linear(0, Math.max(1, labels.length - 1), left + 6, width - right - 6);
  const y = linear(low, high, height - bottom, top);
  const y2 = rightAxis ? linear(rightAxis.min, rightAxis.max, height - bottom, top) : y;
  const scaleOf = (k: number) => (rightAxis && k === rightAxis.seriesIndex ? y2 : y);
  const context: LineContext = { x: xs, y, left, right, top, bottom, width, height };
  const palette = series.map((s, i) => s.color ?? SERIES[i]);

  const move = (index: number | null, source?: PointerEvent | Element) => {
    if (onCursor) onCursor(index);
    else setHover(index);
    if (index === null || !crosshair) return tip.hide();
    const content = readout ? readout(index) : (
      <>
        <strong>{labels[index]}</strong>
        {series.map((s) => `${s.name}: ${format(s.values[index])}`).join('\n')}
      </>
    );
    if (source) tip.show(source, content);
  };
  const nearest = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left;
    return clamp(Math.round(((px - left - 6) / (width - right - left - 12)) * (labels.length - 1)), 0, labels.length - 1);
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const current = active ?? 0;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? labels.length - 1 : clamp(current + (event.key === 'ArrowRight' ? 1 : -1), 0, labels.length - 1);
    move(next, event.currentTarget);
  };

  // Place end labels, pushing apart any that would collide.
  const ends = series.map((s, k) => ({ k, y: scaleOf(k)(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i += 1) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;

  return (
    <svg
      width={width} height={height} role="group" tabIndex={crosshair ? 0 : undefined}
      aria-label={`Line chart of ${series.map((s) => s.name).join(', ')}. ${crosshair ? 'Use the left and right arrow keys to read values.' : ''}`}
      onPointerMove={crosshair ? (e) => move(nearest(e), e) : undefined}
      onPointerDown={crosshair ? (e) => move(nearest(e), e) : undefined}
      onPointerLeave={crosshair ? () => move(null) : undefined}
      onKeyDown={crosshair ? onKey : undefined}
      onBlur={crosshair ? () => move(null) : undefined}
    >
      <YAxis values={values} y={y} x0={left} x1={width - right} format={fmtTick} />
      {rightAxis && ticks(rightAxis.min, rightAxis.max, 5).map((v) => (
        <text key={v} x={width - right + 8} y={y2(v)} dominantBaseline="middle">{rightAxis.format(v)}</text>
      ))}
      {band && (
        <g>
          <rect x={xs(band.from) - 8} y={top} width={xs(band.to) - xs(band.from) + 16} height={height - bottom - top} fill="var(--gold)" opacity="0.1" />
          {band.label && <text x={xs(band.from) - 4} y={top + 14} className="t-ink">{band.label}</text>}
        </g>
      )}
      {underlay?.(context)}
      <line className="axis-line" x1={left} x2={width - right} y1={y(low)} y2={y(low)} />
      <BandLabels labels={labels} x={xs} y={height - 10} width={width - left - right} />
      {target && (
        <g>
          <line className="ref-line" x1={left} x2={width - right} y1={y(target.value)} y2={y(target.value)} />
          {/* Keep the label on the side of the line away from the data's last point. */}
          <text x={width - right - 6} y={y(target.value) + (series[0].values[series[0].values.length - 1] > target.value ? 14 : -6)} textAnchor="end">{target.label}</text>
        </g>
      )}
      {marker && (
        <g>
          <line className="ref-line" x1={xs(marker.index)} x2={xs(marker.index)} y1={top} y2={height - bottom} />
          {wrap(marker.label, width < 520 ? 18 : 40).map((line, i) => (
            <text key={i} x={xs(marker.index) + 6} y={top + 10 + i * 14}>{line}</text>
          ))}
        </g>
      )}
      {series.map((s, k) => {
        const scale = scaleOf(k);
        const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${scale(v).toFixed(1)}`).join('');
        return (
          <g key={s.name}>
            <path d={d} fill="none" stroke={palette[k]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '6 4' : undefined} filter={k === 0 ? lineFilter : undefined} />
            {(markers || everyPointLabeled) && s.values.map((v, i) => (
              <circle key={i} cx={xs(i)} cy={scale(v)} r="4" fill={palette[k]} stroke="var(--surface-1)" strokeWidth="2" />
            ))}
            {everyPointLabeled && s.values.map((v, i) => (
              <text key={`l${i}`} x={xs(i)} y={scale(v) - 7} textAnchor="middle" className="t-ink" style={{ fontSize: 11 }}>{format(v)}</text>
            ))}
          </g>
        );
      })}
      {endLabels && !rightAxis && ends.map(({ k, y: labelY }) => (
        <g key={k}>
          <circle cx={xs(labels.length - 1)} cy={y(series[k].values[labels.length - 1])} r="4" fill={palette[k]} stroke="var(--surface-1)" strokeWidth="2" />
          <text x={width - right + 4} y={labelY} dominantBaseline="middle" className="t-ink">{series[k].name}</text>
        </g>
      ))}
      {extra?.(context)}
      {crosshair && active !== null && active !== undefined && (
        <g pointerEvents="none">
          <line x1={xs(active)} x2={xs(active)} y1={top} y2={height - bottom} stroke="var(--gold)" strokeWidth="1" />
          {series.map((s, k) => (
            <circle key={k} cx={xs(active)} cy={scaleOf(k)(s.values[active])} r="5" fill={palette[k]} stroke="var(--surface-1)" strokeWidth="2" />
          ))}
        </g>
      )}
      {axisLabel && (
        <text transform={`translate(12 ${(height - bottom + top) / 2}) rotate(-90)`} textAnchor="middle">{axisLabel}</text>
      )}
    </svg>
  );
}

// --- Stacked area ----------------------------------------------------------------
interface AreaProps {
  width: number;
  height?: number;
  x: string[];
  series: Series[];
  percent?: boolean;
  format?: (v: number) => string;
}

export function AreaChart({ width, height = 320, x: labels, series, percent, format = (v) => num(v, 0) }: AreaProps) {
  const tip = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const totals = labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
  const value = (k: number, i: number) => (percent ? (series[k].values[i] / totals[i]) * 100 : series[k].values[i]);
  const high = percent ? 100 : niceMax(Math.max(...totals) * 1.04);
  const values = ticks(0, high, 5);
  const fmtTick = (v: number) => (percent ? `${v}%` : format(v));
  const left = Math.max(...values.map((v) => textWidth(fmtTick(v)))) + 14;
  const right = Math.min(Math.max(...series.map((s) => textWidth(s.name))) + 16, width * 0.3);
  const top = 22;
  const bottom = 30;
  const xs = linear(0, labels.length - 1, left, width - right);
  const y = linear(0, high, height - bottom, top);
  const palette = series.map((s, i) => s.color ?? SERIES[i]);
  const stacks = series.map((_, k) => labels.map((__, i) => {
    let base = 0;
    for (let j = 0; j < k; j += 1) base += value(j, i);
    return [base, base + value(k, i)];
  }));
  const nearest = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return clamp(Math.round(((event.clientX - box.left - left) / (width - right - left)) * (labels.length - 1)), 0, labels.length - 1);
  };
  const show = (index: number, source: PointerEvent | Element) => {
    setHover(index);
    tip.show(source, (
      <>
        <strong>{labels[index]}{percent ? '' : ` · total ${format(totals[index])}`}</strong>
        {[...series].reverse().map((s) => `${s.name}: ${format(s.values[index])} (${num((s.values[index] / totals[index]) * 100, 0)}%)`).join('\n')}
      </>
    ));
  };
  const last = labels.length - 1;
  return (
    <svg
      width={width} height={height} role="group" tabIndex={0}
      aria-label={`Stacked area chart of ${series.map((s) => s.name).join(', ')}. Use the arrow keys to read values.`}
      onPointerMove={(e) => show(nearest(e), e)} onPointerDown={(e) => show(nearest(e), e)}
      onPointerLeave={() => { setHover(null); tip.hide(); }} onBlur={() => { setHover(null); tip.hide(); }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        show(clamp((hover ?? 0) + (e.key === 'ArrowRight' ? 1 : -1), 0, last), e.currentTarget);
      }}
    >
      <YAxis values={values} y={y} x0={left} x1={width - right} format={fmtTick} />
      {stacks.map((stack, k) => {
        const upper = stack.map(([, t], i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${y(t).toFixed(1)}`).join('');
        const lower = [...stack].reverse().map(([b], i) => `L${xs(last - i).toFixed(1)},${y(b).toFixed(1)}`).join('');
        return <path key={k} d={`${upper}${lower}Z`} fill={palette[k]} stroke="var(--surface-1)" strokeWidth="2" strokeLinejoin="round" opacity="0.92" />;
      })}
      {stacks.map((stack, k) => {
        const [b, t] = stack[last];
        return Math.abs(y(b) - y(t)) >= 13 ? (
          <text key={k} x={width - right + 6} y={(y(b) + y(t)) / 2} dominantBaseline="middle" className="t-ink">{series[k].name}</text>
        ) : null;
      })}
      {!percent && [0, last].map((i) => (
        <text key={i} x={xs(i)} y={y(totals[i]) - 7} textAnchor={i === 0 ? 'start' : 'end'} className="t-strong">{format(totals[i])}</text>
      ))}
      <line className="axis-line" x1={left} x2={width - right} y1={y(0)} y2={y(0)} />
      <BandLabels labels={labels} x={xs} y={height - 10} width={width - left - right} />
      {hover !== null && <line x1={xs(hover)} x2={xs(hover)} y1={top} y2={height - bottom} stroke="var(--gold)" strokeWidth="1" pointerEvents="none" />}
    </svg>
  );
}

// --- Scatter ---------------------------------------------------------------------
export type Shape = 'circle' | 'triangle' | 'square' | 'pentagon' | 'cross';

export interface Point {
  x: number;
  y: number;
  label: string;
  detail?: string;
  r?: number;
  color?: string;
  shape?: Shape;
  rotate?: number;
  dashed?: boolean;
  opacity?: number;
  icon?: string[];
}

interface ScatterProps {
  width: number;
  height?: number;
  points: Point[];
  xLabel: string;
  yLabel: string;
  xFormat?: (v: number) => string;
  yFormat?: (v: number) => string;
  lines?: { x1: number; y1: number; x2: number; y2: number; color?: string; label?: string }[];
  labeled?: string[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}

/** A marker outline centered on the origin with "radius" r. */
export function shapePath(shape: Shape, r: number): string {
  const polygon = (sides: number, offset = -Math.PI / 2) =>
    `M${Array.from({ length: sides }, (_, i) => {
      const a = offset + (i * 2 * Math.PI) / sides;
      return `${(Math.cos(a) * r * 1.15).toFixed(2)},${(Math.sin(a) * r * 1.15).toFixed(2)}`;
    }).join('L')}Z`;
  if (shape === 'triangle') return polygon(3);
  if (shape === 'pentagon') return polygon(5);
  if (shape === 'square') return `M${-r * 0.9},${-r * 0.9}h${r * 1.8}v${r * 1.8}h${-r * 1.8}Z`;
  if (shape === 'cross') {
    const a = r * 1.05;
    const b = r * 0.36;
    return `M${-b},${-a}h${2 * b}v${a - b}h${a - b}v${2 * b}h${-(a - b)}v${a - b}h${-2 * b}v${-(a - b)}h${-(a - b)}v${-2 * b}h${a - b}Z`;
  }
  return `M${r},0A${r},${r} 0 1 1 ${-r},0A${r},${r} 0 1 1 ${r},0Z`;
}

export function ScatterChart({ width, height = 340, points, xLabel, yLabel, xFormat = (v) => num(v, 1), yFormat = (v) => num(v, 1), lines, labeled, xMin, xMax, yMin, yMax }: ScatterProps) {
  const tip = useTip();
  const xsAll = points.map((p) => p.x);
  const ysAll = points.map((p) => p.y);
  const x0 = xMin ?? Math.min(0, ...xsAll);
  const x1 = xMax ?? niceMax(Math.max(...xsAll) * 1.05);
  const y0 = yMin ?? Math.min(0, ...ysAll);
  const y1 = yMax ?? niceMax(Math.max(...ysAll) * 1.08);
  const yTicks = ticks(y0, y1, 5);
  const left = Math.max(...yTicks.map((v) => textWidth(yFormat(v)))) + 30;
  const right = 16;
  const top = 14;
  const bottom = 44;
  const x = linear(x0, x1, left, width - right);
  const y = linear(y0, y1, height - bottom, top);
  return (
    <svg width={width} height={height} role="group" aria-label={`Scatter plot of ${yLabel} against ${xLabel}`}>
      <YAxis values={yTicks} y={y} x0={left} x1={width - right} format={yFormat} />
      <XAxis values={ticks(x0, x1, width < 480 ? 4 : 6)} x={x} y0={top} y1={height - bottom} format={xFormat} />
      <line className="axis-line" x1={left} x2={width - right} y1={height - bottom} y2={height - bottom} />
      <text x={(left + width - right) / 2} y={height - 6} textAnchor="middle">{xLabel}</text>
      <text transform={`translate(12 ${(height - bottom + top) / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>
      {lines?.map((line, i) => (
        <g key={i}>
          <line x1={x(line.x1)} y1={y(line.y1)} x2={x(line.x2)} y2={y(line.y2)} stroke={line.color ?? 'var(--text-2)'} strokeWidth="1.5" strokeDasharray="6 4" />
          {line.label && <text x={x(line.x2) - 4} y={y(line.y2) - 8} textAnchor="end" className="t-ink">{line.label}</text>}
        </g>
      ))}
      {points.map((p, i) => {
        const r = p.r ?? 5;
        const color = p.color ?? SERIES[1];
        const text = `${p.label}: ${xLabel} ${xFormat(p.x)}, ${yLabel} ${yFormat(p.y)}${p.detail ? `. ${p.detail}` : ''}`;
        return (
          <g key={i} transform={`translate(${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)})`} className="mark"
            {...tipProps(tip, <><strong>{p.label}</strong>{`${xLabel}: ${xFormat(p.x)}\n${yLabel}: ${yFormat(p.y)}${p.detail ? `\n${p.detail}` : ''}`}</>, text)}>
            <circle r={Math.max(14, r + 4)} fill="transparent" />
            {p.icon ? (
              <g transform={`scale(${(r * 2.4) / 24}) translate(-12 -12)`} fill="none" stroke={color} strokeWidth={24 / (r * 2.4) * 1.5} strokeLinecap="round" strokeLinejoin="round">
                {p.icon.map((d, k) => <path key={k} d={d} />)}
              </g>
            ) : (
              <path d={shapePath(p.shape ?? 'circle', r)} transform={p.rotate ? `rotate(${p.rotate})` : undefined} fill={color} fillOpacity={p.opacity ?? 1}
                stroke={p.dashed ? 'var(--text)' : 'var(--surface-1)'} strokeWidth={p.dashed ? 1.5 : 2} strokeDasharray={p.dashed ? '3 2' : undefined} />
            )}
          </g>
        );
      })}
      {labeled && points.filter((p) => labeled.includes(p.label)).map((p) => {
        const px = x(p.x);
        const anchor = px > width - 150 ? 'end' : px < left + 90 ? 'start' : 'middle';
        return (
          <text key={p.label} x={px} y={y(p.y) - (p.r ?? 5) - 8} textAnchor={anchor} className="t-ink" style={{ fontSize: 11 }} pointerEvents="none">
            {p.label}
          </text>
        );
      })}
    </svg>
  );
}
