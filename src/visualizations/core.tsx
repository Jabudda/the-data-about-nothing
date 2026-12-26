/**
 * Shared chart plumbing: sizing, scales, ticks, the chart frame (title, legend,
 * tooltip, data table, downloads) and export of a live SVG to SVG or PNG.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { Cell, Table } from '../data/registry';
import { int, num } from '../data/format';

// --- Sizing ------------------------------------------------------------------
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(node);
    setWidth(Math.floor(node.getBoundingClientRect().width));
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

// --- Scales ------------------------------------------------------------------
export const linear = (d0: number, d1: number, r0: number, r1: number) => (value: number) =>
  d1 === d0 ? r0 : r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);

/** "Nice" tick values covering [min, max]. */
export function ticks(min: number, max: number, count = 5): number[] {
  if (min === max) return [min];
  const span = max - min;
  const raw = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const first = Math.ceil(min / step - 1e-9) * step;
  const out: number[] = [];
  for (let v = first; v <= max + step * 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

/** Upper bound rounded up to a tick. */
export function niceMax(max: number, count = 10): number {
  const t = ticks(0, max, count);
  const step = t.length > 1 ? t[1] - t[0] : max || 1;
  return Math.ceil(max / step - 1e-9) * step;
}

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Approximate pixel width of a label at the chart font size. */
export const textWidth = (text: string, size = 11.5) => text.length * size * 0.56;

/** Break a label into lines of at most `chars` characters. */
export function wrap(text: string, chars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > chars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// --- Colors ------------------------------------------------------------------
export const SERIES = [1, 2, 3, 4, 5, 6].map((n) => `var(--series-${n})`);
export const DIVERGING = [1, 2, 3, 4, 5].map((n) => `var(--div-${n})`);
export const ORDINAL = [1, 2, 3].map((n) => `var(--ord-${n})`);
const SEQ = [0, 1, 2, 3, 4];

/** Read the sequential ramp's stops from CSS so both themes work. */
export function useSeqStops(): number[][] {
  const [stops, setStops] = useState<number[][]>([]);
  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setStops(SEQ.map((n) => hexToRgb(style.getPropertyValue(`--seq-${n}`).trim())));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return stops;
}

export function useRamp(): (t: number) => string {
  const stops = useSeqStops();
  return useCallback((t: number) => mix(stops, t), [stops]);
}

export function hexToRgb(hex: string): number[] {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return [128, 128, 128];
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16));
}

export function mixRgb(stops: number[][], t: number): number[] {
  if (!stops.length) return [128, 128, 128];
  const position = clamp(t, 0, 1) * (stops.length - 1);
  const low = Math.floor(position);
  const high = Math.min(stops.length - 1, low + 1);
  const share = position - low;
  return stops[low].map((c, i) => Math.round(c + (stops[high][i] - c) * share));
}

export function mix(stops: number[][], t: number): string {
  if (!stops.length) return 'transparent';
  return `rgb(${mixRgb(stops, t).join(',')})`;
}

/** Luminance of an rgb() string, to pick black or white text on a fill. */
export function isLight(rgb: string): boolean {
  const parts = rgb.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
  return (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255 > 0.55;
}

/** Fixed colormaps requested for the 3D cube (viridis, magma, plasma). */
export const COLORMAPS: Record<string, number[][]> = {
  viridis: [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]],
  magma: [[0, 0, 4], [81, 18, 124], [183, 55, 121], [252, 137, 97], [252, 253, 191]],
  plasma: [[13, 8, 135], [126, 3, 168], [204, 71, 120], [248, 149, 64], [240, 249, 33]],
};

// --- Tooltip -----------------------------------------------------------------
export interface Tip {
  show(event: { clientX: number; clientY: number } | Element, content: ReactNode): void;
  hide(): void;
}
const TipContext = createContext<Tip>({ show: () => {}, hide: () => {} });
export const useTip = () => useContext(TipContext);

/** Props that make an SVG mark show a tooltip on hover and on keyboard focus. */
export function tipProps(tip: Tip, content: ReactNode, label: string, focusable = true) {
  return {
    tabIndex: focusable ? 0 : undefined,
    role: 'img',
    'aria-label': label,
    onPointerEnter: (e: PointerEvent) => tip.show(e, content),
    onPointerMove: (e: PointerEvent) => tip.show(e, content),
    onPointerLeave: () => tip.hide(),
    onFocus: (e: FocusEvent) => tip.show(e.currentTarget, content),
    onBlur: () => tip.hide(),
  };
}

// --- Frame -------------------------------------------------------------------
export interface LegendItem {
  label: string;
  color: string;
  kind?: 'rect' | 'line' | 'dot';
}

interface FrameProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  legend?: LegendItem[];
  table?: Table;
  name?: string;
  note?: ReactNode;
  minWidth?: number;
  downloads?: boolean;
  children: (width: number) => ReactNode;
}

export function Frame({ title, subtitle, legend, table, name = 'chart', note, minWidth, downloads = true, children }: FrameProps) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);
  const width = Math.max(measured, minWidth ?? 0);

  const api: Tip = {
    show(source, content) {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      let x: number;
      let y: number;
      if (source instanceof Element) {
        const rect = source.getBoundingClientRect();
        x = rect.left + rect.width / 2 - box.left;
        y = rect.top - box.top;
      } else {
        x = source.clientX - box.left;
        y = source.clientY - box.top;
      }
      setTip({ x: clamp(x, 70, Math.max(70, box.width - 70)), y: Math.max(y, 44), content });
    },
    hide: () => setTip(null),
  };

  const svg = () => ref.current?.querySelector('svg') as SVGSVGElement | null;

  return (
    <figure className="viz" style={{ margin: 0 }}>
      {title && <figcaption className="viz-title">{title}</figcaption>}
      {subtitle && <p className="viz-sub">{subtitle}</p>}
      {legend && legend.length > 0 && (
        <div className="legend" aria-label="Legend">
          {legend.map((item) => (
            <span key={item.label}>
              <i className={`swatch ${item.kind ?? 'rect'}`} style={{ background: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      )}
      <div className="viz-body" ref={ref} style={minWidth ? { overflowX: 'auto' } : undefined}>
        <TipContext.Provider value={api}>{width > 0 && children(width)}</TipContext.Provider>
        {tip && (
          <div className="tip" role="status" style={{ left: tip.x, top: tip.y }}>
            {tip.content}
          </div>
        )}
      </div>
      {(table || downloads || note) && (
        <div className="viz-foot">
          {note && <span>{note}</span>}
          <span className="spacer" />
          {downloads && (
            <>
              <button type="button" className="btn small ghost" onClick={() => { const s = svg(); if (s) downloadSvg(s, name); }}>
                Download SVG
              </button>
              <button type="button" className="btn small ghost" onClick={() => { const s = svg(); if (s) void downloadPng(s, name); }}>
                Download PNG
              </button>
            </>
          )}
        </div>
      )}
      {table && <DataTable table={table} />}
    </figure>
  );
}

/** The accessible twin of a chart: the same values as a table. */
export function DataTable({ table, open = false, label = 'View as a table', limit = 60 }: { table: Table; open?: boolean; label?: string; limit?: number }) {
  const id = useId();
  const shown = table.rows.slice(0, limit);
  return (
    <details className="disclose" open={open}>
      <summary>{label}</summary>
      <div className="table-wrap" tabIndex={0} role="region" aria-labelledby={id}>
        <table className="data">
          <caption id={id} className="sr-only">
            Data table
          </caption>
          <thead>
            <tr>
              {table.columns.map((column, i) => (
                <th key={column} scope="col" className={typeof shown[0]?.[i] === 'number' ? 'num' : undefined}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c} className={typeof cell === 'number' ? 'num' : undefined}>
                    {formatCell(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.rows.length > limit && (
        <p className="small muted" style={{ marginTop: 6 }}>
          Showing the first {limit} of {int(table.rows.length)} rows. Download the dataset for all of them.
        </p>
      )}
    </details>
  );
}

export const formatCell = (cell: Cell) => (cell === null ? '—' : typeof cell === 'number' ? num(cell, 2) : cell);

// --- Export ------------------------------------------------------------------
const STYLE_PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'stroke-opacity', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor',
  'dominant-baseline', 'letter-spacing', 'display', 'visibility', 'paint-order', 'filter', 'clip-path', 'mask',
  'stop-color', 'stop-opacity', 'flood-color', 'flood-opacity', 'lighting-color',
];

/** Copy a live SVG with every CSS-variable color resolved to a real value. */
export function serializeSvg(svg: SVGSVGElement): { text: string; width: number; height: number } {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const source = svg.querySelectorAll('*');
  const target = clone.querySelectorAll('*');
  source.forEach((element, i) => {
    const computed = getComputedStyle(element);
    const copy = target[i] as SVGElement;
    for (const prop of STYLE_PROPS) {
      const value = computed.getPropertyValue(prop);
      if (value) copy.style.setProperty(prop, value);
    }
    copy.removeAttribute('tabindex');
  });
  const box = svg.getBoundingClientRect();
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  background.setAttribute('width', '100%');
  background.setAttribute('height', '100%');
  background.setAttribute('fill', getComputedStyle(document.documentElement).getPropertyValue('--surface-1').trim() || '#1d2128');
  clone.insertBefore(background, clone.firstChild);
  return { text: new XMLSerializer().serializeToString(clone), width, height };
}

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadSvg(svg: SVGSVGElement, name: string) {
  save(new Blob([serializeSvg(svg).text], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`);
}

export function downloadPng(svg: SVGSVGElement, name: string, scale = 2): Promise<void> {
  const { text, width, height } = serializeSvg(svg);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext('2d');
      if (!context) return reject(new Error('Canvas is not available'));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) save(blob, `${name}.png`);
        resolve();
      }, 'image/png');
    };
    image.onerror = () => reject(new Error('The chart could not be converted to an image'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  });
}

export function downloadText(text: string, filename: string, type = 'text/plain') {
  save(new Blob([text], { type: `${type};charset=utf-8` }), filename);
}

export function tableToCsv(table: Table): string {
  const escape = (cell: Cell) => {
    const text = cell === null ? '' : String(cell);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [table.columns, ...table.rows].map((row) => row.map(escape).join(',')).join('\n');
}

// --- Axes --------------------------------------------------------------------
interface YAxisProps {
  values: number[];
  y: (v: number) => number;
  x0: number;
  x1: number;
  format?: (v: number) => string;
  grid?: boolean;
}

export function YAxis({ values, y, x0, x1, format = (v) => num(v, 1), grid = true }: YAxisProps) {
  return (
    <g aria-hidden="true">
      {values.map((value) => (
        <g key={value}>
          {grid && <line className="grid-line" x1={x0} x2={x1} y1={y(value)} y2={y(value)} />}
          <text x={x0 - 8} y={y(value)} textAnchor="end" dominantBaseline="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {format(value)}
          </text>
        </g>
      ))}
    </g>
  );
}

interface XAxisProps {
  values: number[];
  x: (v: number) => number;
  y0: number;
  y1: number;
  format?: (v: number) => string;
  grid?: boolean;
}

export function XAxis({ values, x, y0, y1, format = (v) => num(v, 1), grid = true }: XAxisProps) {
  return (
    <g aria-hidden="true">
      {values.map((value) => (
        <g key={value}>
          {grid && <line className="grid-line" x1={x(value)} x2={x(value)} y1={y0} y2={y1} />}
          <text x={x(value)} y={y1 + 16} textAnchor="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {format(value)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Category labels along the bottom, thinned out when they would collide. */
export function BandLabels({ labels, x, y, width }: { labels: string[]; x: (i: number) => number; y: number; width: number }) {
  const longest = Math.max(...labels.map((l) => textWidth(l)));
  const every = Math.max(1, Math.ceil((longest + 10) / (width / Math.max(1, labels.length))));
  return (
    <g aria-hidden="true">
      {labels.map((label, i) =>
        i % every === 0 ? (
          <text key={i} x={x(i)} y={y} textAnchor="middle">
            {label}
          </text>
        ) : null,
      )}
    </g>
  );
}

/** A rounded-top rectangle path: 4px corners at the data end, square at the baseline. */
export function barPath(x: number, y: number, w: number, h: number, horizontal = false, r = 4): string {
  if (h <= 0 || w <= 0) return '';
  const radius = Math.min(r, horizontal ? h / 2 : w / 2, horizontal ? w : h);
  if (horizontal) {
    return `M${x},${y}h${w - radius}a${radius},${radius} 0 0 1 ${radius},${radius}v${h - 2 * radius}a${radius},${radius} 0 0 1 ${-radius},${radius}h${-(w - radius)}z`;
  }
  return `M${x},${y + h}v${-(h - radius)}a${radius},${radius} 0 0 1 ${radius},${-radius}h${w - 2 * radius}a${radius},${radius} 0 0 1 ${radius},${radius}v${h - radius}z`;
}

export const tipRow = (label: string, value: string) => `${label}: ${value}`;
