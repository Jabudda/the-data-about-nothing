/** Python Code Library, Download Center and About. */
import { useState } from 'react';
import { PageHead } from '../components/Layout';
import { CodeBlock, Select } from '../components/ui';
import { int } from '../data/format';
import {
  asset, chartFiles, classificationOf, classifications, comparisons, datasets, foundations, galleryUrl, orgName, pythonExamples, pythonHelpers,
  reference, site, visualizations,
} from '../data/registry';
import { Link } from '../router';

const INSTALL = `git clone ${site.repository}.git
cd the-data-about-nothing
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt

python python/generate_assets.py            # every example
python python/generate_assets.py vis-005    # one example
python python/visualizations/vis_017_tracking_cursor.py --show   # interactive, from the python folder`;

// --- Python Code Library -----------------------------------------------------------
export function CodeLibrary() {
  const [kind, setKind] = useState('all');
  const [open, setOpen] = useState<string | null>('VIS-005');
  const shown = visualizations.filter((v) => kind === 'all' || v.classification === kind);
  return (
    <>
      <PageHead kicker="Python Code Library" title="The Matplotlib behind every component"
        lede="Each of the 31 components has a real, runnable Python implementation. These scripts produced the reference images on this site and in the Excel guide." />
      <p className="notice">The charts you interact with on this site are drawn by your browser. The images labeled “Python-generated” were rendered by the scripts below. Both read the same registry data.</p>

      <section className="section" aria-labelledby="run-title">
        <h2 id="run-title">Run the examples</h2>
        <p className="prose muted">Python 3.9 or later. Dependencies are pinned in <code>requirements.txt</code>: Matplotlib, NumPy, pandas, Pillow and XlsxWriter. No API keys, accounts or network access are needed.</p>
        <CodeBlock code={INSTALL} filename="Terminal" language="shell" />
        <p className="small muted" style={{ marginTop: 10 }}>
          Every example imports three things from the shared <code>tdan</code> helper: <code>dataset()</code> to load the synthetic data from the registry,
          <code> apply_theme()</code> for the dark theme and <code>finish()</code> to save PNG, SVG and PDF. To use your own data, replace the <code>dataset(…)</code> call with your own lists or DataFrame.
        </p>
      </section>

      <section className="section" aria-labelledby="examples-title">
        <h2 id="examples-title">Examples</h2>
        <div className="controls">
          <Select label="Kind of component" value={kind} options={[{ value: 'all', label: 'All kinds' }, ...classifications.map((c) => ({ value: c.id, label: c.name }))]} onChange={setKind} />
          <span className="small muted" role="status">{shown.length} examples</span>
        </div>
        <div className="stack">
          {shown.map((v) => {
            const isOpen = open === v.id;
            return (
              <div className="card flat" key={v.id}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">
                    <span className="tag id">{v.id}</span>
                    <h3 style={{ margin: 0 }}>{v.name}</h3>
                    <span className="tag">{classificationOf(v).name}</span>
                  </div>
                  <div className="row">
                    <Link to={`/gallery/${v.id.toLowerCase()}`} className="btn small ghost">Detail page</Link>
                    <button type="button" className="btn small" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : v.id)}>{isOpen ? 'Hide code' : 'Show code'}</button>
                  </div>
                </div>
                <p className="small muted" style={{ margin: '8px 0 0' }}>
                  Based on: {v.matplotlib.map((m, i) => <span key={m.url}>{i > 0 && ', '}<a href={m.url} rel="noreferrer">{m.title}</a></span>)}
                </p>
                {isOpen && <div style={{ marginTop: 12 }}><CodeBlock code={pythonExamples[v.python]} filename={`python/visualizations/${v.python}`} /></div>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="shared-title">
        <h2 id="shared-title">Foundational charts and shared helpers</h2>
        <div className="stack">
          {[
            { key: 'foundations', title: 'Foundational charts: bar, line, scatter, histogram, box plot, waterfall', file: 'python/visualizations/foundations.py', code: pythonExamples['foundations.py'] },
            { key: 'tdan', title: 'tdan: theme, registry loader, save, seeded random numbers', file: 'python/tdan/__init__.py', code: pythonHelpers['__init__.py'] },
            { key: 'effects', title: 'tdan.effects: Gaussian blur, drop shadow and lighting filters', file: 'python/tdan/effects.py', code: pythonHelpers['effects.py'] },
            { key: 'svgpath', title: 'tdan.svgpath: SVG path data to Matplotlib paths', file: 'python/tdan/svgpath.py', code: pythonHelpers['svgpath.py'] },
          ].map((item) => (
            <details className="card flat disclose" key={item.key}>
              <summary>{item.title}</summary>
              <CodeBlock code={item.code} filename={item.file} />
            </details>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Adapted from the <a href={galleryUrl} rel="noreferrer">Matplotlib example gallery</a> under the <a href="https://matplotlib.org/stable/project/license.html" rel="noreferrer">Matplotlib license</a>. Each script names the example it is based on.
        </p>
      </section>
    </>
  );
}

// --- Download Center ---------------------------------------------------------------
export function Downloads() {
  const list = Object.values(datasets).filter((d) => d.key !== 'org_monthly');
  return (
    <>
      <PageHead kicker="Download Center" title="Take it with you" lede="The Excel guide, every synthetic dataset and every Python-rendered visualization. All free, all generated from the same registry." />
      <section className="card" style={{ borderColor: 'var(--accent)' }}>
        <span className="kicker">Excel takeaway workbook</span>
        <h2>The Data About Nothing Visualization Guide</h2>
        <p className="prose">A standalone quick reference in 14 worksheets: the master index of all 31 components, a chart selection guide, an editable comparison matrix with working formulas, the Python source, the scenarios and datasets, native Excel charts, Chart Crimes, KPI definitions, design standards and a glossary.</p>
        <a className="btn primary" href={asset(site.workbook)} download>Download the Excel guide (.xlsx)</a>
        <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>Gold cells are inputs. Grey cells hold formulas. The comparison sheet is protected without a password.</p>
      </section>

      <section className="section" aria-labelledby="data-title">
        <h2 id="data-title">Synthetic datasets</h2>
        <p className="muted prose">None of this is real business data. Fixed tables come from the project brief; seeded tables are reproducible from the seed shown.</p>
        <p><a className="btn" href={asset('datasets/all-datasets.json')} download>All datasets in one JSON file</a></p>
        <div className="table-wrap" style={{ maxHeight: 520 }}>
          <table className="data">
            <thead><tr><th scope="col">Dataset</th><th scope="col">Organization</th><th scope="col" className="num">Rows</th><th scope="col">Seed</th><th scope="col">File</th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.key}>
                  <td><b>{d.title}</b><div className="small muted">{d.description}</div></td>
                  <td>{orgName(d.org)}</td>
                  <td className="num">{int(d.table.rows.length)}</td>
                  <td>{d.seed ?? 'Fixed values'}</td>
                  <td><a href={asset(d.file)} download>CSV</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="charts-title">
        <h2 id="charts-title">Python-rendered visualizations</h2>
        <p className="muted prose">Rendered by Matplotlib. PNG for documents, SVG for the web, PDF for print. Animations also come as GIF. To download a chart you have adjusted yourself, use the buttons under any interactive chart.</p>
        <div className="table-wrap" style={{ maxHeight: 620 }}>
          <table className="data">
            <thead><tr><th scope="col">ID</th><th scope="col">Component</th><th scope="col">Files</th></tr></thead>
            <tbody>
              {visualizations.map((v) => (
                <tr key={v.id}>
                  <td><span className="tag id">{v.id}</span></td>
                  <td><Link to={`/gallery/${v.id.toLowerCase()}`}>{v.name}</Link></td>
                  <td>{chartFiles(v.id).map((f, i) => <span key={f.path}>{i > 0 && ' · '}<a href={asset(f.path)} download>{f.label}</a></span>)}</td>
                </tr>
              ))}
              {foundations.map((f) => (
                <tr key={f.id}>
                  <td><span className="tag id">Base</span></td>
                  <td><Link to="/gallery/foundations">{f.name}</Link></td>
                  <td>{['png', 'svg', 'pdf'].map((ext, i) => <span key={ext}>{i > 0 && ' · '}<a href={asset(`charts/${f.id}.${ext}`)} download>{ext.toUpperCase()}</a></span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Source code</h2>
        <p className="muted prose">The website, the Python examples and the scripts that build the datasets and the workbook are all in one repository.</p>
        <div className="row">
          <a className="btn" href={site.repository}>Open the repository</a>
          <Link className="btn" to="/code">Browse the Python code here</Link>
        </div>
      </section>
    </>
  );
}

// --- About -------------------------------------------------------------------------
export function About() {
  return (
    <>
      <PageHead kicker="About" title="Why this exists, and how it was built"
        lede="The Data About Nothing teaches one skill: choosing how to present data so that it means something. The jokes are there to make the lessons stick." />
      <p className="notice">{site.disclaimer}</p>

      <div className="prose">
        <section className="section">
          <h2>Educational purpose</h2>
          <p>Most charting tutorials show what a library can draw. This site is about a different question: given a business question, which chart answers it, why, and when would another chart answer it better? Every visualization here is tied to a scenario, a decision and an honest list of its weaknesses.</p>
          <p>The premise is that sophisticated graphics are not automatically superior to simple ones. A plain bar chart beats a 3D surface for most decisions, and the Comparison Lab is built to show when that is true and when it is not.</p>
          <ol>{site.guidingQuestions.map((q) => <li key={q}>{q}</li>)}</ol>
          <p><b>{site.philosophy}</b></p>
        </section>

        <section className="section">
          <h2>The fictional universe</h2>
          <p>Five invented organizations share one street: two rival coffee shops, a bank, an importer-exporter and an innovation lab. Their names, slogans, people, scenarios and dialogue are original to this project. The tone is inspired by observational workplace comedy in general; nothing here reproduces scripts, characters, artwork, logos or music from any television program, and the site is not affiliated with or endorsed by anyone.</p>
        </section>

        <section className="section">
          <h2>Synthetic data</h2>
          <p>Every number on this site is made up. Small tables, such as the Coffee Feud and the inventory reconciliation, are fixed values. Larger ones are generated by a seeded random number generator, so the same seed always produces the same data, in Python and in your browser alike. A test checks that the two agree exactly.</p>
          <p>Where a chart needed data to be simulated or interpolated, the chart says so. No result here should be read as information about any real business.</p>
        </section>

        <section className="section">
          <h2>Methodology: one registry, three outputs</h2>
          <p>All content lives in a set of JSON files called the registry: the 31 components, the organizations, the scenarios, the comparison ratings, the chart crimes and the datasets. Three things are generated from it:</p>
          <ul>
            <li><b>This website</b>, whose interactive charts are drawn by your browser as SVG.</li>
            <li><b>The Python examples</b>, which render the reference images with Matplotlib.</li>
            <li><b>The Excel guide</b>, built by a Python script with XlsxWriter.</li>
          </ul>
          <p>Because all three read the same files, a number or a sentence cannot say one thing on the site and another in the workbook.</p>
        </section>

        <section className="section">
          <h2>Not all 31 components are charts</h2>
          <p>The list of 31 mixes different kinds of thing, and treating them as interchangeable would be a mistake. The site classifies each one:</p>
          <ul>{classifications.map((c) => <li key={c.id}><b>{c.name}</b> ({visualizations.filter((v) => v.classification === c.id).length}): {c.description}</li>)}</ul>
          <p>Only analytical chart types compete with each other. A watermark is not an alternative to a heatmap.</p>
        </section>

        <section className="section">
          <h2>How the comparison scores work</h2>
          <p>{comparisons.formula}</p>
          <p>Each chart is rated from 1 to 5 on six criteria for a specific question and a specific audience. The ratings are judgments, written down so that you can inspect and dispute them. {comparisons.disclaimer}</p>
        </section>

        <section className="section">
          <h2>Interactive demonstrations and Python output</h2>
          <p>Two kinds of picture appear on the detail pages, and they are labeled. <b>Interactive browser demonstrations</b> are native SVG, built for this site, so that you can change the data and the settings. <b>Python-generated output</b> is the image Matplotlib produced from the published script. Interface components such as cursors, buttons and menus are real widgets in the browser; in the Python image they appear as a still.</p>
        </section>

        <section className="section">
          <h2>Presentation profiles</h2>
          <ul>{reference.profiles.map((p) => <li key={p.id}><b>{p.name}:</b> {p.description}</li>)}</ul>
          <p>Switch profile in the header. Effects are off unless you choose Presentation or turn them on yourself.</p>
        </section>

        <section className="section">
          <h2>Accessibility</h2>
          <ul>
            <li>Every chart has a data table beneath it, and its marks can be reached with the keyboard where the number of marks allows.</li>
            <li>Colors were checked for color-vision-deficiency separation in both themes, and no chart relies on color alone.</li>
            <li>Animations never start by themselves, have pause, reset and timeline controls, and have a static alternative. Reduced-motion settings are respected.</li>
            <li>Dark mode is the default; a light mode is in the header.</li>
          </ul>
        </section>

        <section className="section">
          <h2>Privacy</h2>
          <p>The site has no accounts, no analytics, no cookies and no server. Your theme, your presentation profile and your Chart Crimes progress are stored in your own browser and nowhere else.</p>
        </section>

        <section className="section">
          <h2>Credits and licenses</h2>
          <p>The Python examples are adapted from the <a href={galleryUrl} rel="noreferrer">Matplotlib example gallery</a> and used under the <a href="https://matplotlib.org/stable/project/license.html" rel="noreferrer">Matplotlib license</a>. Each script and each detail page names the example it draws on. The viridis, magma and plasma colormaps are Matplotlib's. Icons, logos and the business district artwork are original to this project.</p>
          <p>Built with React, TypeScript and Vite for the site, and Python, Matplotlib, NumPy, pandas, Pillow and XlsxWriter for the examples and the workbook.</p>
        </section>

        <section className="section">
          <h2>Known limitations</h2>
          <ul>
            <li>The browser charts are equivalents of the Matplotlib examples, not pixel copies. Layout, fonts and some effects differ.</li>
            <li>The 3D charts use a simple orthographic projection and cannot be rotated freely in every direction.</li>
            <li>Lifecycle events and cursors behave differently in a browser than in a Matplotlib desktop window; each detail page explains the difference.</li>
            <li>The SVG post-processing example needs a viewer that supports SVG filters. PNG and PDF exports of that example show the chart without the filter.</li>
            <li>Comparison ratings are educational judgments, not research findings.</li>
          </ul>
        </section>

        <section className="section">
          <h2>Further reading</h2>
          <ul>{reference.resources.map((r) => <li key={r.title}>{r.url ? <a href={r.url} rel="noreferrer">{r.title}</a> : r.title} <span className="muted small">({r.type}) {r.note}</span></li>)}</ul>
        </section>

        <p style={{ marginTop: 36 }}><b>{site.name}:</b> {site.closing}</p>
      </div>
    </>
  );
}
