/**
 * Browser-native 3D: a hillshaded surface, an animated wireframe and a cube of
 * three heatmaps, drawn as SVG with a small orthographic projection. Also the
 * double-pendulum illustration. None of this is Matplotlib output.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { num } from '../data/format';
import { COLORMAPS, clamp, mix, mixRgb, tipProps, useSeqStops, useTip } from './core';

type Vec = [number, number, number];

export interface View {
  azimuth: number;   // degrees, rotation about the vertical axis
  elevation: number; // degrees above the horizon
}

/** Rotate, tilt and flatten a point in the unit box to screen coordinates. */
export function projector(view: View, width: number, height: number, scale: number, lift = 0) {
  const theta = (view.azimuth * Math.PI) / 180;
  const phi = (view.elevation * Math.PI) / 180;
  const [ct, st, cp, sp] = [Math.cos(theta), Math.sin(theta), Math.cos(phi), Math.sin(phi)];
  return ([x, y, z]: Vec) => {
    const xr = x * ct - y * st;
    const yr = x * st + y * ct;
    return {
      x: width / 2 + scale * xr,
      y: height / 2 + lift - scale * (yr * sp + z * cp),
      depth: yr * cp - z * sp,
    };
  };
}

const poly = (points: { x: number; y: number }[]) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Linear interpolation of a matrix onto a finer grid. It adds no peaks of its own. */
export function refine(matrix: number[][], factor: number): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const out: number[][] = [];
  for (let i = 0; i <= (rows - 1) * factor; i += 1) {
    const r = i / factor;
    const r0 = Math.min(rows - 1, Math.floor(r));
    const r1 = Math.min(rows - 1, r0 + 1);
    const row: number[] = [];
    for (let j = 0; j <= (cols - 1) * factor; j += 1) {
      const c = j / factor;
      const c0 = Math.min(cols - 1, Math.floor(c));
      const c1 = Math.min(cols - 1, c0 + 1);
      const a = matrix[r0][c0] + (matrix[r0][c1] - matrix[r0][c0]) * (c - c0);
      const b = matrix[r1][c0] + (matrix[r1][c1] - matrix[r1][c0]) * (c - c0);
      row.push(a + (b - a) * (r - r0));
    }
    out.push(row);
  }
  return out;
}

interface GridProps {
  width: number;
  matrix: number[][];        // [weekday][hour]
  rows: string[];
  cols: string[];
  max: number;
  view: View;
  zLabel?: string;
}

const BOX = { x: 2.3, y: 1.5, z: 0.95 };

function useLayout(width: number, view: View) {
  const height = clamp(width * 0.62, 250, 430);
  const scale = Math.min(width / 3.5, height / 2.3);
  const project = projector(view, width, height, scale, scale * 0.42);
  return { height, project };
}

/** Floor outline, axis labels and height ticks shared by the surface and wireframe. */
function Axes3D({ rows, cols, max, project, zLabel, width }: { rows: string[]; cols: string[]; max: number; project: ReturnType<typeof projector>; zLabel?: string; width: number }) {
  const nx = cols.length - 1;
  const ny = rows.length - 1;
  const at = (i: number, j: number, z = 0): Vec => [(j / nx - 0.5) * BOX.x, (i / ny - 0.5) * BOX.y, z * BOX.z];
  const corners = [at(0, 0), at(0, nx), at(ny, nx), at(ny, 0)].map(project);
  const every = width < 480 ? 3 : 2;
  const zTicks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <g aria-hidden="true">
      <polygon points={poly(corners)} fill="none" className="axis-line" />
      {zTicks.map((t) => {
        const a = project(at(ny, 0, t));
        const b = project(at(ny, nx, t));
        const c = project(at(0, 0, t));
        return (
          <g key={t}>
            <polyline points={poly([c, a, b])} fill="none" className="grid-line" />
            <text x={c.x - 6} y={c.y} textAnchor="end" dominantBaseline="middle">{num(max * t, 0)}</text>
          </g>
        );
      })}
      {cols.map((label, j) => (j % every ? null : (() => {
        const p = project(at(0, j));
        return <text key={label} x={p.x - 4} y={p.y + 15} textAnchor="middle">{label}</text>;
      })()))}
      {rows.map((label, i) => {
        const p = project(at(i, nx));
        return <text key={label} x={p.x + 8} y={p.y + 5}>{label}</text>;
      })}
      {zLabel && (() => {
        const p = project(at(0, 0, 1.12));
        return <text x={p.x - 6} y={p.y} textAnchor="end">{zLabel}</text>;
      })()}
    </g>
  );
}

/** A shaded 3D surface. Height is the value; shading is a simulated light. */
export function Surface3D({ width, matrix, rows, cols, max, view, zLabel, shade = true }: GridProps & { shade?: boolean }) {
  const stops = useSeqStops();
  const { height, project } = useLayout(width, view);
  const factor = width < 480 ? 2 : 3;
  const quads = useMemo(() => {
    const fine = refine(matrix, factor);
    const ny = fine.length - 1;
    const nx = fine[0].length - 1;
    const at = (i: number, j: number): Vec => [(j / nx - 0.5) * BOX.x, (i / ny - 0.5) * BOX.y, (fine[i][j] / max) * BOX.z];
    const light: Vec = [-0.45, -0.5, 0.74];
    const out: { points: Vec[]; value: number; shade: number }[] = [];
    for (let i = 0; i < ny; i += 1) {
      for (let j = 0; j < nx; j += 1) {
        const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
        const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
        const v = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const length = Math.hypot(n[0], n[1], n[2]) || 1;
        const lit = (n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / length;
        out.push({ points: p, value: (fine[i][j] + fine[i][j + 1] + fine[i + 1][j + 1] + fine[i + 1][j]) / 4, shade: clamp(0.5 + 0.55 * lit, 0.3, 1.08) });
      }
    }
    return out;
  }, [matrix, max, factor]);
  const drawn = quads
    .map((q) => {
      const pts = q.points.map(project);
      return { q, pts, depth: (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4 };
    })
    .sort((a, b) => b.depth - a.depth);
  return (
    <svg width={width} height={height} role="img" aria-label="3D surface of orders per hour by weekday and hour. Use the table or the heatmap for exact values.">
      <Axes3D rows={rows} cols={cols} max={max} project={project} zLabel={zLabel} width={width} />
      {drawn.map(({ q, pts }, i) => {
        const rgb = mixRgb(stops, q.value / max).map((c) => Math.round(clamp(c * (shade ? q.shade : 1), 0, 255)));
        const fill = `rgb(${rgb.join(',')})`;
        return <polygon key={i} points={poly(pts)} fill={fill} stroke={fill} strokeWidth="0.6" />;
      })}
    </svg>
  );
}

/** A wire mesh of the same surface. It does not hide what is behind it. */
export function Wire3D({ width, matrix, rows, cols, max, view, zLabel }: GridProps) {
  const { height, project } = useLayout(width, view);
  const ny = matrix.length - 1;
  const nx = matrix[0].length - 1;
  const at = (i: number, j: number) => project([(j / nx - 0.5) * BOX.x, (i / ny - 0.5) * BOX.y, (matrix[i][j] / max) * BOX.z]);
  const lines: string[] = [];
  for (let i = 0; i <= ny; i += 1) lines.push(poly(matrix[i].map((_, j) => at(i, j))));
  for (let j = 0; j <= nx; j += 1) lines.push(poly(matrix.map((_, i) => at(i, j))));
  return (
    <svg width={width} height={height} role="img" aria-label="3D wireframe of orders per hour by weekday and hour">
      <Axes3D rows={rows} cols={cols} max={max} project={project} zLabel={zLabel} width={width} />
      {lines.map((points, i) => (
        <polyline key={i} points={points} fill="none" stroke="var(--series-1)" strokeWidth="1.3" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

// --- Cube of three heatmaps --------------------------------------------------------
interface CubeProps {
  width: number;
  cube: number[][][];       // [month][weekday][hour]
  months: string[];
  days: string[];
  hours: string[];
  view: View;
}

export interface Plane {
  name: string;
  cmap: keyof typeof COLORMAPS;
  min: number;
  max: number;
}

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** The three two-way summaries of the cube and their own color ranges. */
export function cubePlanes(cube: number[][][]) {
  const nm = cube.length;
  const nd = cube[0].length;
  const nh = cube[0][0].length;
  const floor = Array.from({ length: nd }, (_, d) => Array.from({ length: nh }, (_, h) => average(cube.map((m) => m[d][h]))));
  const left = Array.from({ length: nm }, (_, m) => Array.from({ length: nd }, (_, d) => average(cube[m][d])));
  const rear = Array.from({ length: nm }, (_, m) => Array.from({ length: nh }, (_, h) => average(cube[m].map((row) => row[h]))));
  const range = (matrix: number[][]) => ({ min: Math.min(...matrix.flat()), max: Math.max(...matrix.flat()) });
  return {
    floor, left, rear,
    info: [
      { name: 'Floor: hour × weekday (all months)', cmap: 'viridis', ...range(floor) },
      { name: 'Left wall: weekday × month (all hours)', cmap: 'magma', ...range(left) },
      { name: 'Rear wall: hour × month (all weekdays)', cmap: 'plasma', ...range(rear) },
    ] as Plane[],
  };
}

export function Cube3D({ width, cube, months, days, hours, view }: CubeProps) {
  const tip = useTip();
  const height = clamp(width * 0.7, 280, 480);
  const scale = Math.min(width / 3.3, height / 2.35);
  const project = projector(view, width, height, scale, scale * 0.5);
  const size = { x: 2.2, y: 1.5, z: 1.15 };
  const nm = months.length;
  const nd = days.length;
  const nh = hours.length;
  const { floor, left, rear, info } = useMemo(() => cubePlanes(cube), [cube]);
  const X = (h: number) => (h / nh - 0.5) * size.x;
  const Y = (d: number) => (d / nd - 0.5) * size.y;
  const Z = (m: number) => (m / nm) * size.z;
  const color = (plane: Plane, value: number) => mix(COLORMAPS[plane.cmap], (value - plane.min) / (plane.max - plane.min || 1));
  const cells: { points: string; fill: string; label: string; value: number }[] = [];
  for (let d = 0; d < nd; d += 1) for (let h = 0; h < nh; h += 1) {
    cells.push({ points: poly([[X(h), Y(d), 0], [X(h + 1), Y(d), 0], [X(h + 1), Y(d + 1), 0], [X(h), Y(d + 1), 0]].map((p) => project(p as Vec))), fill: color(info[0], floor[d][h]), value: floor[d][h], label: `${days[d]} · ${hours[h]} · all months` });
  }
  for (let m = 0; m < nm; m += 1) for (let d = 0; d < nd; d += 1) {
    cells.push({ points: poly([[X(0), Y(d), Z(m)], [X(0), Y(d + 1), Z(m)], [X(0), Y(d + 1), Z(m + 1)], [X(0), Y(d), Z(m + 1)]].map((p) => project(p as Vec))), fill: color(info[1], left[m][d]), value: left[m][d], label: `${days[d]} · ${months[m]} · all hours` });
  }
  for (let m = 0; m < nm; m += 1) for (let h = 0; h < nh; h += 1) {
    cells.push({ points: poly([[X(h), Y(nd), Z(m)], [X(h + 1), Y(nd), Z(m)], [X(h + 1), Y(nd), Z(m + 1)], [X(h), Y(nd), Z(m + 1)]].map((p) => project(p as Vec))), fill: color(info[2], rear[m][h]), value: rear[m][h], label: `${hours[h]} · ${months[m]} · all weekdays` });
  }
  const every = width < 480 ? 3 : 2;
  return (
    <svg width={width} height={height} role="img" aria-label="Open cube with three heatmaps: orders by hour and weekday on the floor, by weekday and month on the left wall, by hour and month on the rear wall. Use the table for exact values.">
      {cells.map((cell, i) => (
        <polygon key={i} className="mark" points={cell.points} fill={cell.fill} stroke="var(--surface-1)" strokeWidth="0.8"
          {...tipProps(tip, <><strong>{num(cell.value, 1)} orders per hour</strong>{cell.label}</>, `${cell.label}: ${num(cell.value, 1)}`, false)} />
      ))}
      <g aria-hidden="true">
        {hours.map((label, h) => (h % every ? null : (() => {
          const p = project([X(h + 0.5), Y(0), 0]);
          return <text key={label} x={p.x - 4} y={p.y + 16} textAnchor="middle">{label}</text>;
        })()))}
        {days.map((label, d) => {
          const p = project([X(nh), Y(d + 0.5), 0]);
          return <text key={label} x={p.x + 8} y={p.y + 6}>{label}</text>;
        })}
        {months.map((label, m) => {
          const p = project([X(nh), Y(nd), Z(m + 0.5)]);
          return <text key={label} x={p.x + 8} y={p.y + 4}>{label}</text>;
        })}
        {(() => {
          const a = project([X(nh / 2), Y(0), 0]);
          const b = project([X(nh), Y(nd / 2), 0]);
          const c = project([X(nh), Y(nd), Z(nm)]);
          return (
            <>
              <text x={a.x - 30} y={a.y + 36} textAnchor="middle" className="t-ink">Hour of day</text>
              <text x={b.x + 40} y={b.y + 28} className="t-ink">Weekday</text>
              <text x={c.x + 8} y={c.y - 8} className="t-ink">Month</text>
            </>
          );
        })()}
      </g>
    </svg>
  );
}

/** Horizontal color bars, one per plane, each with its own labeled scale. */
export function PlaneScales({ planes }: { planes: Plane[] }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 8 }}>
      {planes.map((plane) => (
        <div key={plane.name} className="small">
          <div style={{ fontWeight: 650 }}>{plane.name}</div>
          <div aria-hidden="true" style={{ height: 10, borderRadius: 3, margin: '4px 0', background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((t) => mix(COLORMAPS[plane.cmap], t)).join(',')})` }} />
          <div className="row muted" style={{ justifyContent: 'space-between' }}>
            <span>{num(plane.min, 0)}</span>
            <span>Average orders per hour ({plane.cmap})</span>
            <span>{num(plane.max, 0)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// --- Double pendulum ---------------------------------------------------------------
const G = 9.8;

export interface PendulumParams {
  upperDeg: number;
  lowerDeg: number;
  l1?: number;
  l2?: number;
  m1?: number;
  m2?: number;
  dt?: number;
  duration?: number;
}

export interface PendulumRun {
  dt: number;
  x1: number[];
  y1: number[];
  x2: number[];
  y2: number[];
}

/** Integrate the double pendulum with fourth-order Runge-Kutta steps. */
export function simulatePendulum({ upperDeg, lowerDeg, l1 = 1, l2 = 1, m1 = 1, m2 = 1, dt = 0.01, duration = 12 }: PendulumParams): PendulumRun {
  const derivatives = (s: number[]) => {
    const [th1, w1, th2, w2] = s;
    const delta = th2 - th1;
    const den1 = (m1 + m2) * l1 - m2 * l1 * Math.cos(delta) ** 2;
    const den2 = (l2 / l1) * den1;
    const a1 = (m2 * l1 * w1 * w1 * Math.sin(delta) * Math.cos(delta) + m2 * G * Math.sin(th2) * Math.cos(delta) + m2 * l2 * w2 * w2 * Math.sin(delta) - (m1 + m2) * G * Math.sin(th1)) / den1;
    const a2 = (-m2 * l2 * w2 * w2 * Math.sin(delta) * Math.cos(delta) + (m1 + m2) * G * Math.sin(th1) * Math.cos(delta) - (m1 + m2) * l1 * w1 * w1 * Math.sin(delta) - (m1 + m2) * G * Math.sin(th2)) / den2;
    return [w1, a1, w2, a2];
  };
  const add = (s: number[], k: number[], f: number) => s.map((v, i) => v + k[i] * f);
  let state = [(upperDeg * Math.PI) / 180, 0, (lowerDeg * Math.PI) / 180, 0];
  const run: PendulumRun = { dt, x1: [], y1: [], x2: [], y2: [] };
  const steps = Math.round(duration / dt);
  for (let i = 0; i <= steps; i += 1) {
    const x1 = l1 * Math.sin(state[0]);
    const y1 = -l1 * Math.cos(state[0]);
    run.x1.push(x1);
    run.y1.push(y1);
    run.x2.push(x1 + l2 * Math.sin(state[2]));
    run.y2.push(y1 - l2 * Math.cos(state[2]));
    const k1 = derivatives(state);
    const k2 = derivatives(add(state, k1, dt / 2));
    const k3 = derivatives(add(state, k2, dt / 2));
    const k4 = derivatives(add(state, k3, dt));
    state = state.map((v, j) => v + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return run;
}

export function PendulumView({ width, run, ghost, step, trail = 160 }: { width: number; run: PendulumRun; ghost?: PendulumRun; step: number; trail?: number }) {
  const size = Math.min(width, 420);
  const scale = size / 4.6;
  const px = (x: number) => size / 2 + x * scale;
  const py = (y: number) => size / 2 - y * scale - size * 0.02;
  const start = Math.max(0, step - trail);
  const path = (r: PendulumRun) => r.x2.slice(start, step + 1).map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(r.y2[start + i]).toFixed(1)}`).join('');
  const arm = (r: PendulumRun) => `M${px(0)},${py(0)}L${px(r.x1[step]).toFixed(1)},${py(r.y1[step]).toFixed(1)}L${px(r.x2[step]).toFixed(1)},${py(r.y2[step]).toFixed(1)}`;
  return (
    <svg width={size} height={size} role="img" style={{ margin: '0 auto' }}
      aria-label="Double pendulum: the upper arm stands for a decision, the lower arm for everything downstream. A conceptual illustration, not a model of business operations.">
      <circle cx={px(0)} cy={py(0)} r={scale * 2} fill="none" className="grid-line" />
      {ghost && (
        <g opacity="0.55">
          <path d={path(ghost)} fill="none" stroke="var(--gold)" strokeWidth="1" />
          <path d={arm(ghost)} fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      <path d={path(run)} fill="none" stroke="var(--series-6)" strokeWidth="1.3" />
      <path d={arm(run)} fill="none" stroke="var(--text)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={px(0)} cy={py(0)} r="4" fill="var(--text-2)" />
      <circle cx={px(run.x1[step])} cy={py(run.y1[step])} r="8" fill="var(--series-2)" stroke="var(--surface-1)" strokeWidth="2" />
      <circle cx={px(run.x2[step])} cy={py(run.y2[step])} r="8" fill="var(--series-6)" stroke="var(--surface-1)" strokeWidth="2" />
      <text x={px(run.x1[step]) + 12} y={py(run.y1[step]) - 8} className="t-ink">Decision</text>
      <text x={px(run.x2[step]) + 12} y={py(run.y2[step]) + 14} className="t-ink">Downstream</text>
    </svg>
  );
}

/** Advance a playback position while playing. Returns [position, setPosition]. */
export function usePlayback(playing: boolean, max: number, unitsPerSecond: number, onEnd?: () => void) {
  const [position, setPosition] = useState(0);
  const frame = useRef(0);
  const last = useRef(0);
  const ended = useRef(onEnd);
  ended.current = onEnd;
  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - last.current) / 1000;
      last.current = now;
      setPosition((p) => {
        const next = p + elapsed * unitsPerSecond;
        if (next >= max) {
          ended.current?.();
          return max;
        }
        return next;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, max, unitsPerSecond]);
  return [position, setPosition] as const;
}
