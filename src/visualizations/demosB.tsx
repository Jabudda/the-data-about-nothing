/** Interactive browser demonstrations for VIS-011 to VIS-021. */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Check, Controls, Icon, Metrics, Range, Segmented, Select } from '../components/ui';
import { int, num, pct, sum, withUnit } from '../data/format';
import { asset, col, dataset, icons, orgMonthly } from '../data/registry';
import { useSettings } from '../settings';
import { HBar, LineChart, VBar } from './charts';
import { Heatmap, Workflow, type Step } from './charts2';
import { COLORMAPS, DataTable, Frame, SERIES, clamp, mix, useWidth } from './core';
import { MONTH_NAMES, rushTable, tradeSeries, useRush } from './data';
import { Cube3D, PendulumView, PlaneScales, Surface3D, Wire3D, cubePlanes, simulatePendulum, usePlayback } from './three';

// --- VIS-011 -----------------------------------------------------------------------
export function Vis011() {
  const data = dataset('policy_workflow');
  const steps: Step[] = data.table.rows.map((row) => ({ name: row[0] as string, kind: row[1] as string, seconds: row[2] as number }));
  const [emphasize, setEmphasize] = useState<'all' | 'value' | 'policy'>('all');
  const total = sum(steps.map((s) => s.seconds));
  const value = sum(steps.filter((s) => s.kind === 'Value-adding').map((s) => s.seconds));
  return (
    <div className="stack">
      <Controls>
        <Segmented label="Highlight" value={emphasize} options={[{ value: 'all', label: 'Every step' }, { value: 'value', label: 'Value-adding steps' }, { value: 'policy', label: 'Policy steps' }]} onChange={setEmphasize} />
      </Controls>
      <Frame title="Ordering one coffee at Latté Larry" subtitle="Solid green boxes add value for the customer. Dashed gold boxes are policy steps. The bar in each box shows its share of the longest step."
        legend={[{ label: 'Value-adding step', color: 'var(--series-1)' }, { label: 'Policy step (dashed outline)', color: 'var(--gold)' }]} name="vis-011-workflow" table={data.table}>
        {(width) => <Workflow width={width} steps={steps} emphasize={emphasize} />}
      </Frame>
      <Metrics items={[
        { label: 'Steps', value: String(steps.length) },
        { label: 'Total time', value: `${num(total / 60, 1)} min`, note: `${total} seconds` },
        { label: 'Value-adding time', value: `${value} s`, note: `${pct((value / total) * 100)} of the total` },
        { label: 'Longest step', value: `${Math.max(...steps.map((s) => s.seconds))} s`, note: steps.find((s) => s.seconds === Math.max(...steps.map((x) => x.seconds)))!.name },
      ]} />
    </div>
  );
}

// --- VIS-012 -----------------------------------------------------------------------
const EMBLEM_COLORS = { emerald: 'var(--series-1)', gold: 'var(--gold)', blue: 'var(--series-2)' } as const;

export function Vis012() {
  const metrics = Object.fromEntries(orgMonthly('kra-america').metrics.map((m) => [m.key, m]));
  const results = {
    savings_real: { value: `$${metrics.savings_real.values[11]}K`, label: 'Cost savings', kind: 'Realized', symbol: 'dollar' },
    savings_est: { value: `$${metrics.savings_est.values[11]}K`, label: 'Cost savings', kind: 'Estimated', symbol: 'dollar' },
    time_saved: { value: `${metrics.time_saved.values[11]} hrs`, label: 'Time saved a month', kind: 'Estimated', symbol: 'clock' },
    automations: { value: String(metrics.automations.values[11]), label: 'Tasks automated', kind: 'Realized', symbol: 'robot' },
  } as const;
  type ResultKey = keyof typeof results;
  const [result, setResult] = useState<ResultKey>('savings_real');
  const [symbol, setSymbol] = useState<string>('dollar');
  const [color, setColor] = useState<keyof typeof EMBLEM_COLORS>('emerald');
  const [mark, setMark] = useState<'symbol' | 'logo'>('symbol');
  const [logo, setLogo] = useState<string | null>(null);
  const id = useId().replace(/:/g, '');
  const chosen = results[result];
  const estimated = chosen.kind === 'Estimated';
  useEffect(() => setSymbol(results[result].symbol), [result]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (mark !== 'logo' || logo) return;
    // Embed the logo as data so it survives SVG and PNG export.
    fetch(asset('branding/icon-192.png'))
      .then((response) => response.blob())
      .then((blob) => new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      }))
      .then(setLogo)
      .catch(() => setLogo(null));
  }, [mark, logo]);
  const ink = EMBLEM_COLORS[color];
  return (
    <div className="stack">
      <Controls>
        <Select label="Result" value={result} options={[
          { value: 'savings_real', label: 'Realized cost savings' }, { value: 'savings_est', label: 'Estimated cost savings' },
          { value: 'time_saved', label: 'Estimated time saved' }, { value: 'automations', label: 'Tasks automated' }]} onChange={setResult} />
        <Select label="Symbol" value={symbol} options={icons.emblemSymbols.map((name) => ({ value: name, label: icons.icons[name].label }))} onChange={setSymbol} />
        <Segmented label="Center mark" value={mark} options={[{ value: 'symbol', label: 'Symbol' }, { value: 'logo', label: 'Site logo' }]} onChange={setMark} />
        <Segmented label="Color" value={color} options={[{ value: 'emerald', label: 'Emerald' }, { value: 'gold', label: 'Gold' }, { value: 'blue', label: 'Blue' }]} onChange={setColor} />
      </Controls>
      <Frame title="A badge generated from the monthly figures" subtitle="Solid ring: a realized result. Dashed ring: an estimate that has not been earned yet. The word on the ring matters as much as the number." name="vis-012-impact-emblem"
        table={{ columns: ['Result', 'Value', 'Kind'], rows: Object.values(results).map((r) => [r.label, r.value, r.kind]) }}>
        {(width) => {
          const size = Math.min(width, 340);
          return (
            <svg width={size} height={size} viewBox="-120 -120 240 240" role="img" style={{ margin: '0 auto' }}
              aria-label={`Emblem: ${chosen.value}, ${chosen.label}, ${chosen.kind.toLowerCase()}. Symbol: ${icons.icons[symbol].label}.`}>
              <defs>
                <path id={`${id}-top`} d="M-86,0A86,86 0 0 1 86,0" />
                <path id={`${id}-bottom`} d="M-93,0A93,93 0 0 0 93,0" />
                <clipPath id={`${id}-clip`}><circle cx="0" cy="-26" r="26" /></clipPath>
              </defs>
              <circle r="110" fill="var(--surface-2)" stroke={ink} strokeWidth="4" strokeDasharray={estimated ? '9 7' : undefined} />
              <circle r="72" fill="var(--surface-1)" stroke={ink} strokeWidth="1.5" />
              {mark === 'symbol' ? (
                <g transform="translate(-27 -53) scale(2.25)" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {icons.icons[symbol].paths.map((d, i) => <path key={i} d={d} />)}
                </g>
              ) : (
                // preserveAspectRatio keeps a logo's proportions whatever box it is given.
                logo && <image href={logo} x="-26" y="-52" width="52" height="52" preserveAspectRatio="xMidYMid meet" clipPath={`url(#${id}-clip)`} />
              )}
              <text y="32" textAnchor="middle" className="t-strong" style={{ fontSize: chosen.value.length > 6 ? 27 : 34 }}>{chosen.value}</text>
              <text className="t-strong" style={{ fontSize: 13, letterSpacing: 2.2 }}>
                <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">{chosen.label.toUpperCase()}</textPath>
              </text>
              <text style={{ fontSize: 13, letterSpacing: 2.2, fontWeight: 800, fill: estimated ? 'var(--text-2)' : ink }}>
                <textPath href={`#${id}-bottom`} startOffset="50%" textAnchor="middle" dominantBaseline="hanging">{chosen.kind.toUpperCase()}</textPath>
              </text>
            </svg>
          );
        }}
      </Frame>
      <div className="row small muted" aria-label="Available symbols">
        {icons.emblemSymbols.map((name) => (
          <span key={name} className="tag" style={{ color: symbol === name ? 'var(--accent-text)' : undefined }}><Icon name={name} size={14} /> {icons.icons[name].meaning}</span>
        ))}
      </div>
      <Metrics items={[
        { label: 'Realized savings', value: `$${metrics.savings_real.values[11]}K` },
        { label: 'Estimated savings', value: `$${metrics.savings_est.values[11]}K`, note: 'Not yet earned' },
        { label: 'Realized as a share of estimated', value: pct((metrics.savings_real.values[11] / metrics.savings_est.values[11]) * 100) },
      ]} />
    </div>
  );
}

// --- VIS-013 -----------------------------------------------------------------------
export function Vis013({ flat = true }: { flat?: boolean }) {
  const rush = useRush();
  const [month, setMonth] = useState(5);
  const [azimuth, setAzimuth] = useState(-34);
  const [elevation, setElevation] = useState(32);
  const [shade, setShade] = useState(true);
  const [alternative, setAlternative] = useState(flat);
  const matrix = rush.cube[month];
  return (
    <div className="stack">
      <Controls>
        <Select label="Reporting month" value={String(month)} options={rush.months.map((m, i) => ({ value: String(i), label: MONTH_NAMES[m] }))} onChange={(v) => setMonth(Number(v))} />
        <Range label="Rotate" value={azimuth} min={-75} max={-10} format={(v) => `${v}°`} onChange={setAzimuth} />
        <Range label="Tilt" value={elevation} min={12} max={65} format={(v) => `${v}°`} onChange={setElevation} />
        <Check label="Hillshading" checked={shade} onChange={setShade} />
        <Check label="Show the 2D alternative" checked={alternative} onChange={setAlternative} />
      </Controls>
      <div className={alternative ? 'two-col' : undefined}>
        <Frame title={`3D surface · ${MONTH_NAMES[rush.months[month]]}`} subtitle="Height is orders per hour. Synthetic data, linearly interpolated between the hourly values. Peaks hide what is behind them: rotate to check." name="vis-013-surface">
          {(width) => <Surface3D width={width} matrix={matrix} rows={rush.days} cols={rush.hours} max={rush.max} view={{ azimuth, elevation }} zLabel="Orders/hr" shade={shade} />}
        </Frame>
        {alternative && (
          <Frame title="2D alternative: the same data, readable" subtitle="Use this one to set a rota. Every value is printed." name="vis-013-heatmap" table={rushTable(matrix, rush.days, rush.hours)}>
            {(width) => <Heatmap width={width} rows={rush.days} cols={rush.hours} values={matrix} max={rush.max} legend="Orders per hour" compact />}
          </Frame>
        )}
      </div>
      <Metrics items={[
        { label: 'Tallest peak', value: `${Math.max(...matrix.flat())} orders/hr` },
        { label: 'Values you can read from the surface', value: 'None exactly', note: 'Shape only' },
        { label: 'Values in the heatmap', value: String(matrix.length * matrix[0].length), note: 'All printed' },
      ]} />
    </div>
  );
}

// --- VIS-014 -----------------------------------------------------------------------
export function Vis014() {
  const rush = useRush();
  const [azimuth, setAzimuth] = useState(-34);
  const [elevation, setElevation] = useState(26);
  const planes = useMemo(() => cubePlanes(rush.cube), [rush.cube]);
  const flat = [
    { plane: planes.info[0], values: planes.floor, rows: rush.days, cols: rush.hours },
    { plane: planes.info[1], values: planes.left, rows: rush.months, cols: rush.days },
    { plane: planes.info[2], values: planes.rear, rows: rush.months, cols: rush.hours },
  ];
  return (
    <div className="stack">
      <Controls>
        <Range label="Rotate" value={azimuth} min={-70} max={-15} format={(v) => `${v}°`} onChange={setAzimuth} />
        <Range label="Tilt" value={elevation} min={12} max={55} format={(v) => `${v}°`} onChange={setElevation} />
      </Controls>
      <Frame title="One data cube, three views" subtitle="Floor: when in the day and week. Left wall: weekdays by month. Rear wall: hours by month. Each plane has its own color scale, so compare colors within a plane only." name="vis-014-cube">
        {(width) => <Cube3D width={width} cube={rush.cube} months={rush.months} days={rush.days} hours={rush.hours} view={{ azimuth, elevation }} />}
      </Frame>
      <PlaneScales planes={planes.info} />
      <details className="disclose">
        <summary>2D alternative: the three planes as flat heatmaps</summary>
        <div className="grid wide">
          {flat.map(({ plane, values, rows, cols }) => (
            <Frame key={plane.name} title={plane.name} name={`vis-014-${plane.cmap}`} table={{ columns: ['', ...cols], rows: values.map((row, i) => [rows[i], ...row.map((v) => Math.round(v * 10) / 10)]) }}>
              {(width) => <Heatmap width={width} rows={rows} cols={cols} values={values} min={plane.min} max={plane.max} format={(v) => num(v, 0)} colorOf={(t) => mix(COLORMAPS[plane.cmap], t)} compact />}
            </Frame>
          ))}
        </div>
      </details>
      <Metrics items={[
        { label: 'Cells in the cube', value: int(rush.months.length * rush.days.length * rush.hours.length), note: '6 months × 7 weekdays × 12 hours' },
        { label: 'Views shown', value: '3', note: 'Every pairing of the dimensions' },
        { label: 'Color scales', value: '3', note: 'Viridis, magma, plasma' },
      ]} />
    </div>
  );
}

// --- VIS-015 -----------------------------------------------------------------------
export function Vis015() {
  const rush = useRush();
  const { reducedMotion } = useSettings();
  const [playing, setPlaying] = useState(false);
  const last = rush.months.length - 1;
  const [position, setPosition] = usePlayback(playing, last, 0.9, () => setPlaying(false));
  const low = Math.min(last, Math.floor(position));
  const high = Math.min(last, low + 1);
  const share = position - low;
  const matrix = rush.cube[low].map((row, d) => row.map((v, h) => v * (1 - share) + rush.cube[high][d][h] * share));
  const nearest = Math.round(position);
  return (
    <div className="stack">
      <Controls label="Animation controls">
        <button type="button" className="btn primary" onClick={() => { if (position >= last) setPosition(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" className="btn" onClick={() => { setPlaying(false); setPosition(0); }}>Reset</button>
        <label className="field" style={{ flex: '1 1 220px' }}>
          <span>Timeline: <b style={{ color: 'var(--text)' }}>{MONTH_NAMES[rush.months[nearest]]}</b></span>
          <input type="range" min={0} max={last} step={0.01} value={position} style={{ width: '100%' }} aria-valuetext={MONTH_NAMES[rush.months[nearest]]}
            onChange={(e) => { setPlaying(false); setPosition(Number(e.target.value)); }} />
        </label>
      </Controls>
      {reducedMotion && <p className="notice">Your device asks for reduced motion, so the animation never starts by itself. Use the timeline to step through the months, or open the static alternative below.</p>}
      <Frame title={`Orders per hour · ${MONTH_NAMES[rush.months[nearest]]}`} subtitle="Watch the weekday morning ridge move earlier and the mid-afternoon hill rise between January and June." name="vis-015-wireframe"
        table={rushTable(rush.cube[nearest], rush.days, rush.hours)}>
        {(width) => <Wire3D width={width} matrix={matrix} rows={rush.days} cols={rush.hours} max={rush.max} view={{ azimuth: -34, elevation: 30 }} zLabel="Orders/hr" />}
      </Frame>
      <details className="disclose">
        <summary>Static alternative: January, March and June side by side</summary>
        <div className="grid wide">
          {[0, 2, 5].map((m) => (
            <Frame key={m} title={MONTH_NAMES[rush.months[m]]} downloads={false}>
              {(width) => <Heatmap width={width} rows={rush.days} cols={rush.hours} values={rush.cube[m]} max={rush.max} compact />}
            </Frame>
          ))}
        </div>
      </details>
      <Metrics items={[
        { label: 'Weekday peak hour in January', value: rush.hours[rush.cube[0][0].indexOf(Math.max(...rush.cube[0][0]))], note: 'Monday' },
        { label: 'Weekday peak hour in June', value: rush.hours[rush.cube[5][0].indexOf(Math.max(...rush.cube[5][0]))], note: 'Monday' },
        { label: 'Monday 3 p.m. orders', value: `${rush.cube[0][0][9]} → ${rush.cube[5][0][9]}`, note: 'January to June' },
      ]} />
    </div>
  );
}

// --- VIS-016 -----------------------------------------------------------------------
export function Vis016() {
  const rows = Object.fromEntries(dataset('ripple').table.rows.map((row) => [row[0] as string, row[1] as number]));
  const { reducedMotion } = useSettings();
  const [upper, setUpper] = useState(rows['Upper start angle (degrees)']);
  const [ghost, setGhost] = useState(true);
  const [playing, setPlaying] = useState(false);
  const duration = rows['Duration (seconds)'];
  const run = useMemo(() => simulatePendulum({ upperDeg: upper, lowerDeg: rows['Lower start angle (degrees)'], duration }), [upper]);  // eslint-disable-line react-hooks/exhaustive-deps
  const other = useMemo(() => simulatePendulum({ upperDeg: upper + 1, lowerDeg: rows['Lower start angle (degrees)'], duration }), [upper]);  // eslint-disable-line react-hooks/exhaustive-deps
  const [time, setTime] = usePlayback(playing, duration, 1, () => setPlaying(false));
  const step = clamp(Math.round(time / run.dt), 0, run.x1.length - 1);
  const sample = (values: number[]) => values.filter((_, i) => i % 10 === 0);
  const seconds = sample(run.x1).map((_, i) => num(i * 0.1, 1));
  const apart = Math.hypot(run.x2[step] - other.x2[step], run.y2[step] - other.y2[step]);
  return (
    <div className="stack">
      <p className="callout warn"><span className="callout-label">Conceptual illustration</span>This is a physics toy used as a metaphor for connected processes. It is not a validated model of business operations and it predicts nothing about any organization.</p>
      <Controls label="Animation controls">
        <button type="button" className="btn primary" onClick={() => { if (time >= duration) setTime(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" className="btn" onClick={() => { setPlaying(false); setTime(0); }}>Reset</button>
        <label className="field" style={{ flex: '1 1 200px' }}>
          <span>Timeline: <b style={{ color: 'var(--text)' }}>{num(time, 1)} s</b></span>
          <input type="range" min={0} max={duration} step={0.05} value={time} style={{ width: '100%' }} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} />
        </label>
        <Range label="How bold the decision was" value={upper} min={30} max={170} format={(v) => `${v}° start`} onChange={(v) => { setUpper(v); setTime(0); setPlaying(false); }} />
        <Check label="Also show the same decision, 1° bolder" checked={ghost} onChange={setGhost} />
      </Controls>
      {reducedMotion && <p className="notice">Reduced motion is on, so nothing moves until you press Play or drag the timeline. The chart below is the static alternative.</p>}
      <div className="two-col">
        <Frame title="A decision and what is downstream of it" subtitle="Blue: the decision (upper arm). Coral: everything downstream (lower arm) and its recent path." name="vis-016-pendulum">
          {(width) => <PendulumView width={width} run={run} ghost={ghost ? other : undefined} step={step} />}
        </Frame>
        <Frame title="Static alternative: height of the downstream end over time" subtitle="Two runs that start one degree apart follow each other, then part company."
          legend={[{ label: `Start ${upper}°`, color: SERIES[5], kind: 'line' }, { label: `Start ${upper + 1}°`, color: 'var(--gold)', kind: 'line' }]} name="vis-016-static">
          {(width) => (
            <LineChart width={width} height={340} x={seconds} endLabels={false} yMin={-2.2} yMax={1} format={(v) => num(v, 2)}
              series={[{ name: `Start ${upper}°`, values: sample(run.y2), color: SERIES[5] }, { name: `Start ${upper + 1}°`, values: sample(other.y2), color: 'var(--gold)' }]}
              readout={(i) => <><strong>{seconds[i]} seconds</strong>{`Start ${upper}°: ${num(sample(run.y2)[i], 2)}\nStart ${upper + 1}°: ${num(sample(other.y2)[i], 2)}`}</>} />
          )}
        </Frame>
      </div>
      <Metrics items={[
        { label: 'Difference at the start', value: '1°' },
        { label: `Distance apart at ${num(time, 1)} s`, value: num(apart, 2), note: 'In arm lengths' },
        { label: 'Business data in this chart', value: 'None', note: 'It is a metaphor' },
      ]} />
    </div>
  );
}

// --- VIS-017 -----------------------------------------------------------------------
export function Vis017() {
  const data = dataset('forecast');
  const months = col<string>(data, 'Month');
  const forecast = col(data, 'Forecast (units)');
  const actual = col(data, 'Actual (units)');
  const [cursor, setCursor] = useState<number | null>(3);
  const [tolerance, setTolerance] = useState(15);
  const gap = (i: number) => ((forecast[i] - actual[i]) / actual[i]) * 100;
  const index = cursor ?? 3;
  const breach = months.findIndex((_, i) => gap(i) > tolerance);
  const mape = sum(months.map((_, i) => Math.abs(gap(i)))) / months.length;
  return (
    <div className="stack">
      <Controls>
        <button type="button" className="btn" onClick={() => setCursor(Math.max(0, index - 1))} disabled={index === 0}>◀ Previous month</button>
        <button type="button" className="btn" onClick={() => setCursor(Math.min(months.length - 1, index + 1))} disabled={index === months.length - 1}>Next month ▶</button>
        <Range label="Reforecast when the gap exceeds" value={tolerance} min={5} max={50} format={(v) => `${v}%`} onChange={setTolerance} />
      </Controls>
      <Frame title="Forecast and actual sales" subtitle="Point at the chart, drag on a touch screen, or focus it and use the arrow keys. The crosshair snaps to the nearest month."
        legend={[{ label: 'Forecast (dashed)', color: SERIES[1], kind: 'line' }, { label: 'Actual', color: SERIES[0], kind: 'line' }]} name="vis-017-tracking-cursor" table={data.table}>
        {(width) => (
          <LineChart width={width} height={330} x={months} yMin={0} yMax={2500} format={int} cursor={index} onCursor={(i) => i !== null && setCursor(i)}
            series={[{ name: 'Forecast', values: forecast, color: SERIES[1], dashed: true }, { name: 'Actual', values: actual, color: SERIES[0] }]}
            readout={(i) => <><strong>{MONTH_NAMES[months[i]]}</strong>{`Forecast: ${int(forecast[i])}\nActual: ${int(actual[i])}\nGap: +${num(gap(i), 1)}%`}</>} />
        )}
      </Frame>
      <p className="small" role="status" aria-live="polite">
        <b>{MONTH_NAMES[months[index]]}:</b> forecast {int(forecast[index])}, actual {int(actual[index])}, gap +{num(gap(index), 1)}%.
        {gap(index) > tolerance ? ` Above the ${tolerance}% tolerance.` : ` Within the ${tolerance}% tolerance.`}
      </p>
      <Metrics items={[
        { label: 'Gap in the selected month', value: `+${num(gap(index), 1)}%`, note: MONTH_NAMES[months[index]] },
        { label: `First month over ${tolerance}%`, value: breach < 0 ? 'Never' : MONTH_NAMES[months[breach]], note: 'When a reforecast should have been triggered' },
        { label: 'Mean absolute percentage error', value: pct(mape, 1), note: 'Across the year' },
        { label: 'December gap', value: `+${num(gap(11), 0)}%` },
      ]} />
    </div>
  );
}

// --- VIS-018 -----------------------------------------------------------------------
export function Vis018() {
  const rows = dataset('annual_review').table.rows as [string, string, number, string, number, string, string][];
  const companies = [...new Set(rows.map((r) => r[0]))];
  const quarters = [...new Set(rows.map((r) => r[1]))];
  const [quarter, setQuarter] = useState(0);
  const [company, setCompany] = useState(companies[1]);
  const current = rows.filter((r) => r[1] === quarters[quarter]);
  const focus = current.find((r) => r[0] === company)!;
  const history = rows.filter((r) => r[0] === company);
  const top = Math.max(...history.map((r) => r[2]));
  return (
    <div className="stack">
      <Controls label="Report navigation">
        <Select label="Organization" value={company} options={companies} onChange={setCompany} />
        <div className="field">
          <span>Reporting period</span>
          <div className="row">
            <button type="button" className="btn" onClick={() => setQuarter(quarter - 1)} disabled={quarter === 0}>◀ Previous</button>
            <b aria-live="polite" style={{ minWidth: 92, textAlign: 'center' }}>{quarters[quarter]} · {quarter + 1} of {quarters.length}</b>
            <button type="button" className="btn" onClick={() => setQuarter(quarter + 1)} disabled={quarter === quarters.length - 1}>Next ▶</button>
          </div>
        </div>
      </Controls>
      <Frame title={`${company} · revenue by quarter`} subtitle={`The selected quarter is highlighted. The scale stays fixed as you step, so bars are comparable between periods.`} name="vis-018-navigation"
        table={{ columns: ['Quarter', 'Revenue ($K)', focus[3], 'Headline'], rows: history.map((r) => [r[1], r[2], `${r[4]} ${r[5]}`, r[6]]) }}>
        {(width) => (
          <VBar width={width} height={280} categories={quarters} series={[{ name: 'Revenue', values: history.map((r) => r[2]) }]} format={(v) => `$${int(v)}K`} yMax={Math.ceil((top * 1.15) / 10) * 10}
            colors={quarters.map((_, i) => (i === quarter ? 'var(--series-2)' : 'var(--neutral-mark)'))} />
        )}
      </Frame>
      <p className="callout"><span className="callout-label">{quarters[quarter]} headline</span>{focus[6]}</p>
      <Metrics items={[
        { label: `Revenue in ${quarters[quarter]}`, value: `$${int(focus[2])}K` },
        { label: focus[3], value: withUnit(focus[4], focus[5] === 'members' ? 'count' : focus[5], Number.isInteger(focus[4]) ? 0 : 1) },
        { label: 'Change from the previous quarter', value: quarter === 0 ? '—' : `${num(((focus[2] - history[quarter - 1][2]) / history[quarter - 1][2]) * 100, 1)}%`, note: 'Revenue' },
      ]} />
      <DataTable label="All five organizations this quarter" table={{ columns: ['Organization', 'Revenue ($K)', 'Headline KPI', 'Value', 'Headline'], rows: current.map((r) => [r[0], r[2], r[3], `${r[4]} ${r[5]}`, r[6]]) }} />
    </div>
  );
}

// --- VIS-019 -----------------------------------------------------------------------
export function Vis019() {
  const monthly = orgMonthly('chemical-bank');
  const [selected, setSelected] = useState(2);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(2);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const metric = monthly.metrics[selected];
  const change = ((metric.values[11] - metric.values[0]) / metric.values[0]) * 100;
  useEffect(() => {
    if (open) list.current?.focus();
  }, [open]);
  const choose = (i: number) => {
    setSelected(i);
    setOpen(false);
    button.current?.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((active + 1) % monthly.metrics.length); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((active - 1 + monthly.metrics.length) % monthly.metrics.length); }
    else if (event.key === 'Home') { event.preventDefault(); setActive(0); }
    else if (event.key === 'End') { event.preventDefault(); setActive(monthly.metrics.length - 1); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(active); }
    else if (event.key === 'Escape') { setOpen(false); button.current?.focus(); }
  };
  const zero = metric.unit === 'count' || metric.unit === 'hrs' || metric.unit === '$';
  return (
    <div className="stack">
      <div className="controls" style={{ position: 'relative' }}>
        <div className="field">
          <span id="v19-label">Report</span>
          <button ref={button} type="button" className="btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby="v19-label v19-value"
            onClick={() => { setActive(selected); setOpen(!open); }}>
            <span id="v19-value">{metric.label}</span> <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <ul ref={list} role="listbox" tabIndex={-1} aria-labelledby="v19-label" aria-activedescendant={`v19-item-${active}`} onKeyDown={onKey} onBlur={() => setOpen(false)}
              style={{ position: 'absolute', zIndex: 10, top: '100%', left: 14, margin: 0, padding: 6, listStyle: 'none', minWidth: 260, background: 'var(--surface-3)', border: '1px solid var(--border-strong)', borderRadius: 10, boxShadow: 'var(--shadow)' }}>
              {monthly.metrics.map((m, i) => (
                <li key={m.key} id={`v19-item-${i}`} role="option" aria-selected={i === selected}
                  onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); choose(i); }}
                  style={{ padding: '9px 10px', borderRadius: 7, cursor: 'pointer', margin: 0, display: 'flex', gap: 8, fontSize: '0.9rem', fontWeight: i === selected ? 700 : 500, color: 'var(--text)', background: i === active ? 'var(--accent-wash)' : 'transparent', outline: i === active ? '1px solid var(--accent)' : 'none' }}>
                  <span aria-hidden="true" style={{ width: 14, color: 'var(--accent-text)' }}>{i === selected ? '✓' : ''}</span>{m.label}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="small muted" style={{ margin: 0, flex: '1 1 200px' }}>A custom menu: open it with Enter or Space, move with the arrow keys, choose with Enter, close with Escape.</p>
      </div>
      <Frame title={`${metric.label}: ${change >= 0 ? '+' : ''}${num(change, 0)}% from January to December`} subtitle={metric.note || 'Chemical Bank, monthly.'} name="vis-019-menu"
        table={{ columns: ['Month', `${metric.label} (${metric.unit})`], rows: monthly.months.map((m, i) => [m, metric.values[i]]) }}>
        {(width) => (
          <LineChart width={width} x={monthly.months} series={[{ name: metric.label, values: metric.values, color: SERIES[1] }]} endLabels={false} markers
            yMin={zero ? 0 : Math.floor(Math.min(...metric.values, metric.target ?? Infinity) * 0.97)} yMax={zero ? undefined : Math.ceil(Math.max(...metric.values, metric.target ?? -Infinity) * 1.02)}
            format={(v) => withUnit(v, metric.unit, metric.decimals)} target={metric.target !== null ? { value: metric.target, label: `Target ${withUnit(metric.target, metric.unit, metric.decimals)}` } : undefined} />
        )}
      </Frame>
      <Metrics items={[
        { label: 'Reports in the menu', value: String(monthly.metrics.length) },
        { label: 'December value', value: withUnit(metric.values[11], metric.unit, metric.decimals) },
        { label: 'Change across the year', value: `${change >= 0 ? '+' : ''}${num(change, 1)}%` },
      ]} />
    </div>
  );
}

// --- VIS-020 -----------------------------------------------------------------------
const CURSOR_NOTES: Record<string, string> = {
  crosshair: 'Crosshair: you can read values here.',
  pointer: 'Pointing hand: click a name to show or hide that series.',
  'ew-resize': 'Resize arrows: drag to change the months shown.',
  help: 'Help cursor: hover or focus for an explanation.',
  'not-allowed': 'Not-allowed cursor: this total is locked and cannot be edited.',
  default: 'Move the pointer over the panel. Each region sets its own cursor.',
};

export function Vis020() {
  const trade = tradeSeries();
  const [hidden, setHidden] = useState<string[]>([]);
  const [from, setFrom] = useState(0);
  const [zone, setZone] = useState('default');
  const visible = trade.series.map((s, k) => ({ ...s, color: SERIES[k] })).filter((s) => !hidden.includes(s.name));
  const months = trade.months.slice(from);
  const total = sum(trade.series.map((s) => s.values[11]));
  const zoneProps = (cursor: string, style: CSSProperties = {}) => ({ style: { ...style, cursor }, onPointerEnter: () => setZone(cursor), onPointerLeave: () => setZone('default'), onFocus: () => setZone(cursor), onBlur: () => setZone('default') });
  return (
    <div className="stack">
      <p className="callout" role="status" aria-live="polite"><span className="callout-label">Cursor in this region</span>{CURSOR_NOTES[zone]}</p>
      <div className="viz">
        <p className="viz-title">Vandelay Industries · revenue by shipment type ($K)</p>
        <div className="row" style={{ alignItems: 'stretch', gap: 14 }}>
          <div {...zoneProps('crosshair', { flex: '3 1 320px', minWidth: 0, borderRadius: 8 })}>
            <CursorPlot months={months} series={visible.map((s) => ({ ...s, values: s.values.slice(from) }))} />
          </div>
          <div style={{ flex: '1 1 180px', display: 'grid', gap: 10, alignContent: 'start' }}>
            <div className="card flat" {...zoneProps('pointer')}>
              <div className="small muted" style={{ marginBottom: 6 }}>Series (click to toggle)</div>
              {trade.series.map((s, k) => (
                <button key={s.name} type="button" className="btn small ghost" aria-pressed={!hidden.includes(s.name)} style={{ cursor: 'pointer', width: '100%', justifyContent: 'flex-start', marginBottom: 4, opacity: hidden.includes(s.name) ? 0.45 : 1 }}
                  onClick={() => setHidden(hidden.includes(s.name) ? hidden.filter((n) => n !== s.name) : hidden.length < 3 ? [...hidden, s.name] : hidden)}>
                  <i className="swatch line" style={{ background: SERIES[k] }} /> {s.name}
                </button>
              ))}
            </div>
            <div className="card flat" {...zoneProps('not-allowed')} aria-disabled="true">
              <div className="small muted">December revenue (locked)</div>
              <div className="metric-value">${int(total)}K</div>
            </div>
            <button type="button" className="btn small ghost" {...zoneProps('help')} title="Unclassified revenue could not be assigned to a shipment type.">What is "Unclassified"?</button>
          </div>
        </div>
        <label className="field" {...zoneProps('ew-resize', { marginTop: 12 })}>
          <span>First month shown: <b style={{ color: 'var(--text)' }}>{MONTH_NAMES[trade.months[from]]}</b></span>
          <input type="range" min={0} max={9} value={from} onChange={(e) => setFrom(Number(e.target.value))} style={{ width: '100%', cursor: 'ew-resize' }} />
        </label>
      </div>
      <p className="notice">A cursor is a hint, not a label. Touch screens have no cursor and screen readers never announce one, so every region here also says what it does in words.</p>
      <Metrics items={[
        { label: 'Regions with their own cursor', value: '5' },
        { label: 'Series shown', value: `${visible.length} of ${trade.series.length}` },
        { label: 'Months shown', value: String(months.length) },
      ]} />
    </div>
  );
}

function CursorPlot({ months, series }: { months: string[]; series: { name: string; values: number[]; color: string }[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  return (
    <div ref={ref} className="viz-body">
      {width > 0 && <Frame downloads={false}>{(w) => <LineChart width={w} height={300} x={months} series={series} format={(v) => `$${int(v)}K`} yMin={0} yMax={350} />}</Frame>}
    </div>
  );
}

// --- VIS-021 -----------------------------------------------------------------------
interface LogEntry {
  event: string;
  action: string;
}
const VIEW_KEY = 'tdan.vis021.view';

export function Vis021() {
  const data = dataset('transactions_by_channel');
  const [open, setOpen] = useState(true);
  const [sorted, setSorted] = useState(() => {
    try { return sessionStorage.getItem(VIEW_KEY) !== 'as-listed'; } catch { return true; }
  });
  const [log, setLog] = useState<LogEntry[]>([]);
  const add = (event: string, action: string) => setLog((entries) => [...entries.slice(-11), { event, action }]);
  return (
    <div className="stack">
      <Controls>
        <button type="button" className="btn primary" onClick={() => setOpen(!open)}>{open ? 'Close the report' : 'Reopen the report'}</button>
        <Check label="Sort largest first (saved as the view)" checked={sorted} onChange={setSorted} />
        <button type="button" className="btn" onClick={() => setLog([])}>Clear the log</button>
      </Controls>
      <div className="two-col">
        {open ? <LifecycleReport sorted={sorted} onEvent={add} /> : (
          <div className="card flat" style={{ display: 'grid', placeItems: 'center', minHeight: 220, textAlign: 'center' }}>
            <p className="muted">The report is closed. Its view was saved on the way out.<br />Reopen it to see the saved view restored.</p>
          </div>
        )}
        <div className="card flat">
          <h3>Session log</h3>
          <p className="small muted">Written by the lifecycle callbacks, newest last. Resize the window or switch tabs to add entries.</p>
          <ol className="small" aria-live="polite" style={{ fontFamily: 'var(--mono)', paddingLeft: '1.6em' }}>
            {log.length === 0 && <li className="muted">No events yet.</li>}
            {log.map((entry, i) => (
              <li key={i}><b>{entry.event}</b><span className="muted"> → {entry.action}</span></li>
            ))}
          </ol>
        </div>
      </div>
      <Metrics items={[
        { label: 'Events logged', value: String(log.length) },
        { label: 'Saved view', value: sorted ? 'Largest first' : 'As listed', note: 'Kept for this browser session' },
        { label: 'Transactions in the report', value: int(sum(col(data, 'Transactions'))) },
      ]} />
    </div>
  );
}

function LifecycleReport({ sorted, onEvent }: { sorted: boolean; onEvent: (event: string, action: string) => void }) {
  const data = dataset('transactions_by_channel');
  const emit = useRef(onEvent);
  emit.current = onEvent;
  const renders = useRef(0);
  const width = useRef(0);
  const view = useRef(sorted);
  view.current = sorted;
  useEffect(() => {
    let restored = 'default view';
    try { if (sessionStorage.getItem(VIEW_KEY)) restored = `saved view restored (${sessionStorage.getItem(VIEW_KEY)})`; } catch { /* storage unavailable */ }
    emit.current('figure opened', `session started, ${restored}`);
    const onVisibility = () => emit.current('visibility change', document.hidden ? 'updates paused' : 'updates resumed');
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      try { sessionStorage.setItem(VIEW_KEY, view.current ? 'largest-first' : 'as-listed'); } catch { /* storage unavailable */ }
      emit.current('close event', 'view saved, audit entry written');
    };
  }, []);
  useEffect(() => {
    renders.current += 1;
    emit.current('draw event', `render ${renders.current} recorded (${sorted ? 'largest first' : 'as listed'})`);
  }, [sorted]);
  const rows = data.table.rows.map((row) => ({ name: row[0] as string, value: row[1] as number }));
  const shown = sorted ? [...rows].sort((a, b) => b.value - a.value) : [...rows].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Frame title="Transactions by channel" subtitle="An ordinary chart. The housekeeping around it is the feature." name="vis-021-lifecycle" table={data.table}>
      {(w) => {
        if (width.current && Math.abs(width.current - w) > 24) queueMicrotask(() => emit.current('resize event', `layout recalculated at ${w}px wide`));
        width.current = w;
        return <HBar width={w} categories={shown.map((r) => r.name)} series={[{ name: 'Transactions', values: shown.map((r) => r.value), color: SERIES[1] }]} format={int} tickFormat={(v) => (v ? `${v / 1000}K` : '0')} />;
      }}
    </Frame>
  );
}
