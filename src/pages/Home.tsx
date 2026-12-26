import { OrgMark } from '../components/ui';
import { asset, classifications, crimes, organizations, scenarios, site, visualizations } from '../data/registry';
import { Link } from '../router';
import { CoffeeFeud } from '../visualizations/scenarioCharts';

const FEATURES = [
  { to: '/district', title: 'Business District', text: 'Five fictional organizations, each with a dashboard and a set of questionable decisions to analyze.' },
  { to: '/gallery', title: 'Visualization Gallery', text: `${visualizations.length} components: when to use each, when not to, the data, and the Python that draws it.` },
  { to: '/compare', title: 'Chart Comparison Lab', text: 'Put two charts side by side on the same data and score them with weights you control.' },
  { to: '/wizard', title: 'Find the Right Chart', text: 'Six questions about what you are trying to show. Three recommendations, with reasons.' },
  { to: '/crimes', title: 'Chart Crimes', text: `${crimes.items.length} misleading charts. Spot the offense, see the fix, earn a title.` },
  { to: '/nothing', title: 'Data About Nothing', text: 'Randomized business observations. Each joke comes with a real analytical lesson.' },
];

export function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="kicker">Unofficial educational project · synthetic data</span>
          <h1 tabIndex={-1}>
            The Data <em>About Nothing</em>
          </h1>
          <p className="hero-tag">{site.tagline}</p>
          <p className="lede">
            A hands-on guide to choosing and presenting charts, taught through five fictional businesses and their very real
            analytical mistakes. The goal is not to make every chart impressive. It is to make every chart meaningful.
          </p>
          <div className="row" style={{ marginTop: 18 }}>
            <Link to="/gallery" className="btn primary">Browse the 31 visualizations</Link>
            <Link to="/crimes" className="btn">Solve a chart crime</Link>
          </div>
        </div>
        <div className="card flat" style={{ padding: 12, background: 'var(--surface-2)' }}>
          <img src={asset('branding/social-card.png')} alt="A coffee cup containing a rising bar chart, beside the words The Data About Nothing." style={{ borderRadius: 10, display: 'block' }} width="1200" height="630" />
        </div>
      </section>

      <section className="section" aria-labelledby="feud-title">
        <span className="kicker">Featured visualization</span>
        <h2 id="feud-title">The Coffee Feud</h2>
        <p className="lede">
          Latté Larry claims superior customer satisfaction. Mocha Joe claims faster service. Decide which KPIs matter, and how
          much, and watch the winner change.
        </p>
        <div style={{ marginTop: 16 }}>
          <CoffeeFeud />
        </div>
        <p className="small" style={{ marginTop: 10 }}>
          <Link to="/district/scenario/coffee-feud">Open the full scenario</Link>
        </p>
      </section>

      <section className="section" aria-labelledby="explore-title">
        <h2 id="explore-title">Explore</h2>
        <div className="grid">
          {FEATURES.map((feature) => (
            <Link key={feature.to} to={feature.to} className="card">
              <h3>{feature.title}</h3>
              <p className="muted small" style={{ margin: 0 }}>{feature.text}</p>
              <div className="card-foot">Open →</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="orgs-title">
        <h2 id="orgs-title">The business district</h2>
        <div className="grid">
          {organizations.map((org) => (
            <Link key={org.id} to={`/district/${org.id}`} className="card">
              <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 8 }}>
                <OrgMark id={org.id} />
                <div>
                  <h3 style={{ margin: 0 }}>{org.name}</h3>
                  <div className="small muted">{org.industry}</div>
                </div>
              </div>
              <p className="small" style={{ margin: 0, fontStyle: 'italic' }}>“{org.slogan}”</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="questions-title">
        <h2 id="questions-title">Five questions every chart must answer</h2>
        <ol className="prose">
          {site.guidingQuestions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
        <div className="flow" role="list" aria-label={site.philosophy}>
          {[['Data', 'What was measured, and how.'], ['Insight', 'What it reveals.'], ['Action', 'What to do about it.'], ['Impact', 'What changed as a result.']].map(([step, text]) => (
            <div className="flow-step" role="listitem" key={step}>
              <b>{step}</b>
              <span className="small muted">{text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>By the numbers</h2>
        <dl className="metrics">
          <div className="metric"><dt className="metric-label">Visualization components</dt><dd className="metric-value" style={{ margin: 0 }}>{visualizations.length}</dd></div>
          <div className="metric"><dt className="metric-label">Kinds of component</dt><dd className="metric-value" style={{ margin: 0 }}>{classifications.length}</dd></div>
          <div className="metric"><dt className="metric-label">Business scenarios</dt><dd className="metric-value" style={{ margin: 0 }}>{scenarios.length}</dd></div>
          <div className="metric"><dt className="metric-label">Chart crimes</dt><dd className="metric-value" style={{ margin: 0 }}>{crimes.items.length}</dd></div>
          <div className="metric"><dt className="metric-label">Real business data used</dt><dd className="metric-value" style={{ margin: 0 }}>None</dd></div>
        </dl>
        <p className="notice">{site.disclaimer}</p>
      </section>
    </>
  );
}

