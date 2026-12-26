/** Visualization Gallery, the detail page for each component, and foundational charts. */
import { useState } from 'react';
import { PageHead } from '../components/Layout';
import { CodeBlock, Joke, Lesson, OrgTag, Select, Synthetic } from '../components/ui';
import {
  asset, chartFiles, classificationOf, classifications, dataset, foundations, galleryUrl, orgName, organizations, pythonExamples,
  refTarget, scenarioById, visById, visualizations, type Vis,
} from '../data/registry';
import { Link } from '../router';
import { useSettings } from '../settings';
import { DEMOS, FOUNDATION_DEMOS } from '../visualizations';
import { DataTable, downloadText, tableToCsv } from '../visualizations/core';

const List = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export function Gallery() {
  const [kind, setKind] = useState('all');
  const [org, setOrg] = useState('all');
  const [query, setQuery] = useState('');
  const shown = visualizations.filter(
    (v) =>
      (kind === 'all' || v.classification === kind) &&
      (org === 'all' || v.org === org || v.org === 'all') &&
      (!query.trim() || `${v.id} ${v.name} ${v.purpose}`.toLowerCase().includes(query.trim().toLowerCase())),
  );
  return (
    <>
      <PageHead kicker="Visualization Gallery" title="31 components, and what each is for"
        lede="Not all 31 are chart types. Some encode data, some label it, some style it, and some are the plumbing around a report. Knowing which is which is the first step to choosing well." />
      <div className="controls" role="search" aria-label="Filter the gallery">
        <Select label="Kind of component" value={kind} options={[{ value: 'all', label: 'All kinds' }, ...classifications.map((c) => ({ value: c.id, label: c.name }))]} onChange={setKind} />
        <Select label="Organization" value={org} options={[{ value: 'all', label: 'All organizations' }, ...organizations.map((o) => ({ value: o.id, label: o.name }))]} onChange={setOrg} />
        <label className="field" style={{ flex: '1 1 200px' }}>
          <span>Search</span>
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Heatmap, labels, VIS-014…" />
        </label>
        <span className="small muted" role="status" aria-live="polite">{shown.length} of {visualizations.length} shown</span>
      </div>
      {kind !== 'all' && <p className="notice">{classifications.find((c) => c.id === kind)!.description}</p>}
      <div className="grid" style={{ marginTop: 16 }}>
        {shown.map((v) => (
          <Link key={v.id} to={`/gallery/${v.id.toLowerCase()}`} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img src={asset(`charts/${v.id.toLowerCase()}.png`)} alt="" loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', objectPosition: 'left top', background: '#1d2128' }} />
            <div style={{ padding: 14 }}>
              <div className="row" style={{ marginBottom: 6 }}>
                <span className="tag id">{v.id}</span>
                <span className="tag">{classificationOf(v).name}</span>
              </div>
              <h2 style={{ fontSize: '1.02rem', marginBottom: 4 }}>{v.name}</h2>
              <p className="small muted" style={{ margin: 0 }}>{v.purpose}</p>
            </div>
          </Link>
        ))}
      </div>
      {shown.length === 0 && <p className="muted">Nothing matches those filters.</p>}

      <section className="section" aria-labelledby="kinds-title">
        <h2 id="kinds-title">Seven kinds of component</h2>
        <div className="grid wide">
          {classifications.map((c) => (
            <div className="card flat" key={c.id}>
              <h3>{c.name} <span className="muted small">({visualizations.filter((v) => v.classification === c.id).length})</span></h3>
              <p className="small muted" style={{ margin: 0 }}>{c.description}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>Foundational charts</h2>
        <p className="muted prose">The plain bar, line, scatter, histogram, box plot and waterfall are the baseline every component above is compared against.</p>
        <Link to="/gallery/foundations" className="btn">See the six foundational charts</Link>
      </section>
    </>
  );
}

function PythonOutput({ vis }: { vis: Vis }) {
  const { reducedMotion } = useSettings();
  const slug = vis.id.toLowerCase();
  const animated = slug === 'vis-015' || slug === 'vis-016';
  const [playing, setPlaying] = useState(false);
  const files = chartFiles(vis.id);
  return (
    <div className="stack">
      <figure className="py-figure" style={{ margin: 0 }}>
        <img src={asset(playing ? `charts/${slug}.gif` : slug === 'vis-023' ? 'charts/vis-023.svg' : `charts/${slug}.png`)} loading="lazy"
          alt={`${vis.name}: reference image rendered by Python and Matplotlib from the synthetic ${dataset(vis.dataset).title} data.`} />
      </figure>
      <div className="row">
        {animated && (
          <button type="button" className="btn" onClick={() => setPlaying(!playing)}>
            {playing ? 'Show the still image' : 'Play the animated GIF'}
          </button>
        )}
        {files.map((file) => (
          <a key={file.path} className="btn" href={asset(file.path)} download>Download {file.label}</a>
        ))}
      </div>
      {animated && reducedMotion && !playing && <p className="small muted">The animation is not started automatically because your device asks for reduced motion.</p>}
    </div>
  );
}

export function Detail({ id }: { id: string }) {
  const vis = visById(id);
  if (!vis) {
    return (
      <PageHead title="No such visualization" lede="That ID is not one of the 31 components.">
        <Link to="/gallery" className="btn">Back to the gallery</Link>
      </PageHead>
    );
  }
  const Demo = DEMOS[vis.id];
  const kind = classificationOf(vis);
  const data = dataset(vis.dataset);
  const scenario = vis.scenario ? scenarioById(vis.scenario) : undefined;
  const index = visualizations.indexOf(vis);
  const previous = visualizations[(index - 1 + visualizations.length) % visualizations.length];
  const next = visualizations[(index + 1) % visualizations.length];
  const source = pythonExamples[vis.python] ?? '';
  return (
    <div className="numbered">
      <p className="small"><Link to="/gallery">← Visualization Gallery</Link></p>
      <PageHead kicker={`${vis.id} · ${kind.name}`} title={vis.name} lede={vis.purpose}>
        <div className="row">
          <span className="tag id">{vis.id}</span>
          <span className="tag accent">{kind.name}</span>
          <span className="tag">{vis.layer}</span>
          <span className="tag">Complexity: {vis.complexity}</span>
          <span className="tag">{vis.mode}</span>
          {vis.org === 'all' ? <span className="tag">{orgName('all')}</span> : <OrgTag id={vis.org} />}
          <Synthetic />
        </div>
      </PageHead>
      <p className="notice"><b>{kind.name}.</b> {kind.description}</p>

      <section className="section">
        <h2>Fictional business scenario</h2>
        <p className="prose">{vis.scenarioText}</p>
        {scenario && <p className="small"><Link to={`/district/scenario/${scenario.id}`}>Related scenario: {scenario.title}</Link></p>}
      </section>

      <section className="section">
        <h2>Analytical objective</h2>
        <p className="lede">{vis.objective}</p>
      </section>

      <section className="section">
        <h2>Interactive visualization and key metrics</h2>
        <p className="small muted">Interactive browser demonstration, drawn natively in your browser. The Matplotlib version is further down the page.</p>
        <Demo />
      </section>

      <section className="section">
        <h2>How to interpret it</h2>
        <p className="prose">{vis.interpret}</p>
      </section>

      <section className="section">
        <h2>Why this visualization is appropriate</h2>
        <p className="prose">{vis.why}</p>
        <p className="small muted">Recommended use case: {vis.useCase}</p>
      </section>

      <section className="section">
        <h2>When to use it, and when not to</h2>
        <div className="spec">
          <div className="card flat"><h3>When to use</h3><List items={vis.whenToUse} /></div>
          <div className="card flat"><h3>When not to use</h3><List items={vis.whenNotToUse} /></div>
        </div>
      </section>

      <section className="section">
        <h2>Advantages and disadvantages</h2>
        <div className="spec">
          <div className="card flat"><h3>Advantages</h3><List items={vis.advantages} /></div>
          <div className="card flat"><h3>Disadvantages</h3><List items={vis.disadvantages} /></div>
        </div>
      </section>

      <section className="section">
        <h2>Recommended alternatives</h2>
        <div className="grid">
          {vis.alternatives.map((alternative) => {
            const target = refTarget(alternative.ref);
            const self = alternative.ref === vis.id;
            return (
              <div className="card flat" key={alternative.name}>
                <h3>{alternative.name}</h3>
                <p className="small muted">{alternative.why}</p>
                {!self && <Link to={target.to} className="small">See {target.label}</Link>}
              </div>
            );
          })}
        </div>
        <p className="small" style={{ marginTop: 10 }}><Link to="/compare">Compare two charts in the Comparison Lab</Link></p>
      </section>

      <section className="section">
        <h2>Synthetic source data</h2>
        <p className="prose"><b>{data.title}.</b> {data.description} {data.seed ? `Generated with seed ${data.seed}.` : ''}</p>
        <p className="small muted">Data requirements: {vis.dataRequirements}</p>
        <DataTable table={data.table} open label="Source data table" limit={12} />
        <div className="row" style={{ marginTop: 10 }}>
          <a className="btn primary" href={asset(data.file)} download>Download dataset (CSV)</a>
          <button type="button" className="btn" onClick={() => downloadText(tableToCsv(data.table), `${data.key}.csv`, 'text/csv')}>Save table as shown</button>
        </div>
      </section>

      <section className="section">
        <h2>Python source code</h2>
        <p className="small muted">
          This is the Matplotlib implementation that produced the reference image below. It imports a small shared helper,
          <code> tdan</code>, for the theme and the dataset loader; see the <Link to="/code">Python Code Library</Link> for how to run it.
        </p>
        <CodeBlock code={source} filename={`python/visualizations/${vis.python}`} />
      </section>

      <section className="section">
        <h2>Download the visualization</h2>
        <p className="small muted">Python-generated output: rendered by Matplotlib from the same registry data. Use the Download buttons under the interactive chart for the browser version.</p>
        <PythonOutput vis={vis} />
      </section>

      <section className="section">
        <h2>Matplotlib reference</h2>
        <ul>
          {vis.matplotlib.map((ref) => (
            <li key={ref.url}><a href={ref.url} rel="noreferrer">{ref.title}</a> <span className="muted small">(Matplotlib example gallery)</span></li>
          ))}
          <li><a href={galleryUrl} rel="noreferrer">The full Matplotlib gallery</a></li>
        </ul>
      </section>

      <section className="section two-col">
        <div>
          <h2>A brief observation</h2>
          <Joke>{vis.joke}</Joke>
        </div>
        <div>
          <h2>Actionable business insight</h2>
          <Lesson label="What to do">{vis.insight}</Lesson>
        </div>
      </section>

      <nav className="section row" aria-label="More visualizations" style={{ justifyContent: 'space-between' }}>
        <Link to={`/gallery/${previous.id.toLowerCase()}`} className="btn">← {previous.id} {previous.name}</Link>
        <Link to={`/gallery/${next.id.toLowerCase()}`} className="btn">{next.id} {next.name} →</Link>
      </nav>
    </div>
  );
}

export function Foundations() {
  return (
    <>
      <p className="small"><Link to="/gallery">← Visualization Gallery</Link></p>
      <PageHead kicker="Foundational charts" title="The plain charts everything else is compared with"
        lede="Six forms with no effects at all. Most of the time one of these is the right answer, which is why the 31 components are always judged against them." />
      {foundations.map((f) => {
        const entry = FOUNDATION_DEMOS[f.id];
        const scenario = scenarioById(entry.scenario)!;
        return (
          <section className="section" key={f.id} id={f.id}>
            <div className="row"><span className="tag id">{f.id}</span><Synthetic /></div>
            <h2 style={{ marginTop: 8 }}>{f.name}</h2>
            <p className="lede">{f.use}</p>
            <div className="two-col">
              <figure className="py-figure" style={{ margin: 0 }}>
                <img src={asset(`charts/${f.id}.png`)} loading="lazy" alt={`${f.name}: reference image rendered by Python and Matplotlib from synthetic data.`} />
              </figure>
              <div className="card flat">
                <h3>See it in a scenario</h3>
                <p className="small muted">{scenario.title}: {scenario.lesson}</p>
                <div className="row">
                  <Link to={`/district/scenario/${scenario.id}`} className="btn primary">Open the interactive scenario</Link>
                  {['png', 'svg', 'pdf'].map((ext) => (
                    <a key={ext} className="btn" href={asset(`charts/${f.id}.${ext}`)} download>{ext.toUpperCase()}</a>
                  ))}
                </div>
                <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>Python: <code>python/visualizations/{f.python}</code>, in the <Link to="/code">Code Library</Link>.</p>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
