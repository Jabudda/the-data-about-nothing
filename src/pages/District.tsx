/** Business District: the street map, the five dashboards and the scenario pages. */
import { useState } from 'react';
import { PageHead } from '../components/Layout';
import { Check, Controls, Joke, Lesson, OrgMark, OrgTag, Range, Segmented, Select, Synthetic, orgColor, orgIcon } from '../components/ui';
import { int, withUnit } from '../data/format';
import { asset, dataset, icons, orgById, orgMonthly, organizations, refTarget, scenarioById, scenarios, type Metric, type Org } from '../data/registry';
import { Link, href } from '../router';
import { SCENARIO_CHARTS } from '../visualizations';
import { AreaChart, LineChart } from '../visualizations/charts';
import { DataTable, Frame, SERIES } from '../visualizations/core';
import { MONTH_NAMES } from '../visualizations/data';

// --- Street map --------------------------------------------------------------------
function Street() {
  const lot = 190;
  return (
    <div className="district" style={{ overflowX: 'auto' }}>
      <svg viewBox="0 0 1000 310" role="group" aria-label="Map of the business district. Each building opens that organization's dashboard." style={{ minWidth: 640 }}>
        <rect x="0" y="0" width="1000" height="250" fill="var(--surface-2)" />
        <rect x="0" y="250" width="1000" height="60" fill="var(--surface-3)" />
        <line x1="0" y1="282" x2="1000" y2="282" stroke="var(--text-3)" strokeWidth="2" strokeDasharray="26 18" />
        {organizations.map((org, i) => {
          const x = 30 + i * lot;
          const tall = [150, 130, 185, 160, 170][i];
          const top = 250 - tall;
          const color = orgColor(org);
          return (
            <a key={org.id} href={href(`/district/${org.id}`)} className="building" aria-label={`${org.name}: ${org.industry}. Open the dashboard.`}>
              <rect x={x} y={top} width="150" height={tall} rx="4" fill="var(--surface-1)" stroke="var(--border-strong)" />
              <rect className="roof" x={x - 6} y={top - 14} width="162" height="18" rx="4" fill={color} />
              {i === 2 && [0, 1, 2, 3].map((c) => <rect key={c} x={x + 18 + c * 34} y={top + 44} width="12" height={tall - 44} fill="var(--surface-3)" />)}
              {i !== 2 && [0, 1, 2].map((c) => [0, 1].map((r) => (
                <rect key={`${c}-${r}`} x={x + 20 + c * 42} y={top + 46 + r * 34} width="26" height="20" rx="2" fill="var(--gold)" opacity={(c + r + i) % 3 === 0 ? 0.85 : 0.25} />
              )))}
              {(i === 0 || i === 1) && <path d={`M${x + 4},${250 - 40}h142l8,14h-158z`} fill={color} opacity="0.85" />}
              <rect x={x + 60} y={250 - 34} width="30" height="34" rx="2" fill="var(--surface-3)" stroke="var(--border-strong)" />
              <g transform={`translate(${x + 61} ${top + 10}) scale(1.15)`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <IconPaths name={orgIcon(org.id)} />
              </g>
              <text x={x + 75} y={top - 22} textAnchor="middle" className="t-strong" style={{ fontSize: 15 }}>{org.name}</text>
            </a>
          );
        })}
      </svg>
    </div>
  );
}

function IconPaths({ name }: { name: string }) {
  // The registry icon paths, drawn directly inside the street SVG.
  return <>{icons.icons[name].paths.map((d, i) => <path key={i} d={d} />)}</>;
}

export function District() {
  return (
    <>
      <PageHead kicker="Business District" title="Five businesses, one street, no real data"
        lede="Each organization has a personality, a dashboard and a few decisions worth analyzing. Pick a building, or go straight to a scenario." />
      <Street />
      <div className="grid wide" style={{ marginTop: 18 }}>
        {organizations.map((org) => (
          <Link key={org.id} to={`/district/${org.id}`} className="card">
            <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 10 }}>
              <OrgMark id={org.id} />
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0 }}>{org.name}</h2>
                <div className="small muted">{org.industry}</div>
              </div>
            </div>
            <p className="small" style={{ fontStyle: 'italic' }}>“{org.slogan}”</p>
            <p className="small muted" style={{ margin: 0 }}>{org.personality}</p>
            <div className="card-foot">Open the dashboard →</div>
          </Link>
        ))}
      </div>
      <section className="section" aria-labelledby="scenarios-title">
        <h2 id="scenarios-title">All {scenarios.length} scenarios</h2>
        <ScenarioGrid ids={scenarios.map((s) => s.id)} />
      </section>
    </>
  );
}

function ScenarioGrid({ ids }: { ids: string[] }) {
  return (
    <div className="grid">
      {ids.map((id) => {
        const scenario = scenarioById(id)!;
        return (
          <Link key={id} to={`/district/scenario/${id}`} className="card">
            <h3>{scenario.title}</h3>
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="tag accent">{scenario.visualization}</span>
            </div>
            <p className="small muted" style={{ margin: 0 }}>{scenario.lesson}</p>
          </Link>
        );
      })}
    </div>
  );
}

// --- Dashboard ---------------------------------------------------------------------
function delta(metric: Metric, month: number) {
  if (month === 0) return null;
  const change = metric.values[month] - metric.values[month - 1];
  if (change === 0) return { text: 'No change', tone: 'flat' };
  const up = change > 0;
  const tone = metric.better === 'context' ? 'flat' : (metric.better === 'higher') === up ? 'good' : 'bad';
  const word = tone === 'good' ? 'better' : tone === 'bad' ? 'worse' : 'context only';
  return { text: `${up ? '▲' : '▼'} ${withUnit(Math.abs(change), metric.unit, metric.decimals)} vs ${'previous month'} (${word})`, tone };
}

export function OrgDashboard({ id }: { id: string }) {
  const org = orgById(id) as Org;
  const monthly = orgMonthly(id);
  const [month, setMonth] = useState(11);
  const [metricKey, setMetricKey] = useState(org.featuredMetrics[0]);
  const [targets, setTargets] = useState<Record<string, number>>({});
  const [hidden, setHidden] = useState<string[]>([]);
  const [share, setShare] = useState<'total' | 'percent'>('total');
  const metric = monthly.metrics.find((m) => m.key === metricKey) ?? monthly.metrics[0];
  const target = targets[metric.key] ?? metric.target;
  const categories = monthly.categories;
  const categorySeries = categories.names.map((name, k) => ({ name, values: categories.values.map((row) => row[k]), color: SERIES[k] })).filter((s) => !hidden.includes(s.name));
  const zero = ['count', '$', '$K', 'hrs', 'units', 'drinks', 'min'].includes(metric.unit);
  const low = Math.min(...metric.values, target ?? Infinity);
  const high = Math.max(...metric.values, target ?? -Infinity);
  const met = target === null ? null : metric.better === 'lower' ? metric.values[month] <= target : metric.values[month] >= target;
  const step = metric.decimals ? 0.1 : Math.max(1, Math.round((high - low) / 40));
  const table = dataset(org.dataset);
  return (
    <>
      <p className="small"><Link to="/district">← Business District</Link></p>
      <header className="page-head">
        <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <OrgMark id={org.id} size={64} />
          <div>
            <span className="kicker">{org.industry}</span>
            <h1 tabIndex={-1} style={{ marginBottom: 4 }}>{org.name}</h1>
            <p className="lede" style={{ fontStyle: 'italic', margin: 0 }}>“{org.slogan}”</p>
          </div>
        </div>
        <p style={{ marginTop: 14 }}>{org.profile}</p>
        <p className="small muted"><b>Business personality:</b> {org.personality}</p>
        <div className="row">{org.focus.map((f) => <span className="tag" key={f}>{f}</span>)}<Synthetic /></div>
      </header>

      <section aria-labelledby="dash-title">
        <h2 id="dash-title">Dashboard</h2>
        <p className="muted">{org.question}</p>
        <Controls label="Dashboard filters">
          <Select label="Reporting month" value={String(month)} options={monthly.months.map((m, i) => ({ value: String(i), label: MONTH_NAMES[m] }))} onChange={(v) => setMonth(Number(v))} />
          <Select label="KPI to chart" value={metric.key} options={monthly.metrics.map((m) => ({ value: m.key, label: m.label }))} onChange={setMetricKey} />
          {metric.target !== null && target !== null && (
            <Range label="KPI target" value={target} min={Math.floor(Math.min(low, metric.target) * 0.8)} max={Math.ceil(Math.max(high, metric.target) * 1.2)} step={step}
              format={(v) => withUnit(v, metric.unit, metric.decimals)} onChange={(v) => setTargets({ ...targets, [metric.key]: v })} />
          )}
          {metric.target !== null && targets[metric.key] !== undefined && (
            <button type="button" className="btn" onClick={() => setTargets(Object.fromEntries(Object.entries(targets).filter(([key]) => key !== metric.key)))}>Reset target</button>
          )}
        </Controls>

        <dl className="metrics" aria-label={`Key metrics for ${MONTH_NAMES[monthly.months[month]]}`}>
          {org.featuredMetrics.map((key) => {
            const m = monthly.metrics.find((x) => x.key === key)!;
            const d = delta(m, month);
            return (
              <div className="metric" key={key}>
                <dt className="metric-label">{m.label}</dt>
                <dd className="metric-value" style={{ margin: 0 }}>{withUnit(m.values[month], m.unit, m.decimals)}</dd>
                {d && <div className={`delta ${d.tone}`}>{d.text}</div>}
                {m.target !== null && <div className="metric-note">Target {withUnit(targets[m.key] ?? m.target, m.unit, m.decimals)} · {m.better} is better</div>}
              </div>
            );
          })}
        </dl>

        <div className="two-col">
          <Frame title={`${metric.label} by month`} name={`${org.id}-${metric.key}`}
            subtitle={`${MONTH_NAMES[monthly.months[month]]}: ${withUnit(metric.values[month], metric.unit, metric.decimals)}${met === null ? '. ' + (metric.note || 'Context, not a score.') : met ? '. Meets the target.' : '. Misses the target.'}`}
            table={{ columns: ['Month', `${metric.label} (${metric.unit})`], rows: monthly.months.map((m, i) => [m, metric.values[i]]) }}>
            {(width) => (
              <LineChart width={width} x={monthly.months} series={[{ name: metric.label, values: metric.values, color: SERIES[1] }]} endLabels={false} markers cursor={month} onCursor={(i) => i !== null && setMonth(i)}
                yMin={zero ? 0 : Math.floor(low * 0.97)} yMax={zero ? undefined : Math.ceil(high * 1.02)} format={(v) => withUnit(v, metric.unit, metric.decimals)}
                target={target !== null ? { value: target, label: `Target ${withUnit(target, metric.unit, metric.decimals)}` } : undefined} />
            )}
          </Frame>
          <div>
            <Controls label="Category filters">
              <div className="field">
                <span>{categories.label}</span>
                <div className="row">
                  {categories.names.map((name) => (
                    <Check key={name} label={name} checked={!hidden.includes(name)}
                      onChange={(checked) => setHidden(checked ? hidden.filter((n) => n !== name) : hidden.length < categories.names.length - 1 ? [...hidden, name] : hidden)} />
                  ))}
                </div>
              </div>
              <Segmented label="Show" value={share} options={[{ value: 'total', label: 'Totals' }, { value: 'percent', label: 'Percentages' }]} onChange={setShare} />
            </Controls>
            <Frame title={categories.label} subtitle={`${MONTH_NAMES[monthly.months[month]]}: ${categorySeries.map((s) => `${s.name} ${int(s.values[month])}`).join(' · ')}`}
              legend={categorySeries.map((s) => ({ label: s.name, color: s.color }))} name={`${org.id}-categories`}
              table={{ columns: ['Month', ...categories.names], rows: monthly.months.map((m, i) => [m, ...categories.values[i]]) }}>
              {(width) => <AreaChart width={width} height={300} x={monthly.months} series={categorySeries} percent={share === 'percent'} format={(v) => int(v)} />}
            </Frame>
          </div>
        </div>
        <div style={{ marginTop: 16 }}><Lesson label="What this dashboard teaches">{org.dashboardLesson}</Lesson></div>
        <div style={{ marginTop: 14 }}>
          <DataTable label="All monthly KPIs as a table" table={table.table} />
          <p className="small"><a href={asset(table.file)} download>Download this dataset (CSV)</a></p>
        </div>
      </section>

      <section className="section" aria-labelledby="org-scenarios">
        <h2 id="org-scenarios">Scenarios at {org.name}</h2>
        <ScenarioGrid ids={org.scenarios} />
      </section>
      <nav className="section row" aria-label="Other organizations">
        {organizations.filter((o) => o.id !== org.id).map((o) => (
          <Link key={o.id} to={`/district/${o.id}`} className="btn">{o.name}</Link>
        ))}
      </nav>
    </>
  );
}

// --- Scenario ----------------------------------------------------------------------
export function ScenarioPage({ id }: { id: string }) {
  const scenario = scenarioById(id)!;
  const Chart = SCENARIO_CHARTS[scenario.chart];
  const data = dataset(scenario.dataset);
  const index = scenarios.findIndex((s) => s.id === id);
  const previous = scenarios[(index - 1 + scenarios.length) % scenarios.length];
  const next = scenarios[(index + 1) % scenarios.length];
  return (
    <>
      <p className="small"><Link to="/district">← Business District</Link></p>
      <PageHead kicker={`Scenario ${index + 1} of ${scenarios.length} · ${scenario.visualization}`} title={scenario.title} lede={scenario.story}>
        <div className="row">
          {scenario.orgs.length === organizations.length ? <span className="tag">All five organizations</span> : scenario.orgs.map((o) => <OrgTag key={o} id={o} />)}
          <Synthetic />
        </div>
      </PageHead>
      <section>
        <h2>The business question</h2>
        <p className="lede">{scenario.question}</p>
        <p className="small muted">Analytical lesson: {scenario.lesson}</p>
        <Chart />
      </section>
      <section className="section two-col">
        <div className="card flat">
          <h2 style={{ fontSize: '1.1rem' }}>What the data reveals</h2>
          <p style={{ margin: 0 }}>{scenario.reveal}</p>
        </div>
        <Lesson label="What to do about it">{scenario.action}</Lesson>
      </section>
      <section className="section">
        <Joke label="Meanwhile, in the district">{scenario.joke}</Joke>
      </section>
      <section className="section">
        <h2>Go deeper</h2>
        <div className="row">
          {scenario.related.map((ref) => {
            const target = refTarget(ref);
            return <Link key={ref} to={target.to} className="btn">{target.label}</Link>;
          })}
          <a className="btn" href={asset(data.file)} download>Download the dataset (CSV)</a>
        </div>
      </section>
      <nav className="section row" aria-label="More scenarios" style={{ justifyContent: 'space-between' }}>
        <Link to={`/district/scenario/${previous.id}`} className="btn">← {previous.title}</Link>
        <Link to={`/district/scenario/${next.id}`} className="btn">{next.title} →</Link>
      </nav>
    </>
  );
}

