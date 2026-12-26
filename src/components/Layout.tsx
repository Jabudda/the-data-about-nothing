/** Site chrome: skip link, header, primary navigation, settings and footer. */
import { useEffect, useState, type ReactNode } from 'react';
import { asset, reference, site } from '../data/registry';
import { Link } from '../router';
import { useSettings, type ProfileId } from '../settings';

export const NAV = [
  { to: '/', label: 'Home', match: '' },
  { to: '/district', label: 'Business District', match: 'district' },
  { to: '/gallery', label: 'Visualization Gallery', match: 'gallery' },
  { to: '/compare', label: 'Chart Comparison Lab', match: 'compare' },
  { to: '/wizard', label: 'Find the Right Chart', match: 'wizard' },
  { to: '/crimes', label: 'Chart Crimes', match: 'crimes' },
  { to: '/nothing', label: 'Data About Nothing', match: 'nothing' },
  { to: '/code', label: 'Python Code Library', match: 'code' },
  { to: '/downloads', label: 'Download Center', match: 'downloads' },
  { to: '/about', label: 'About', match: 'about' },
];

export function Layout({ section, children }: { section: string; children: ReactNode }) {
  const { theme, setTheme, profile, setProfile } = useSettings();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [section]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-bar">
          <Link to="/" className="brand" aria-label={`${site.name}, home`}>
            <img src={asset('branding/icon-192.png')} alt="" width="38" height="38" />
            <span className="brand-name">
              {site.name}
              <span className="brand-tag">{site.tagline}</span>
            </span>
          </Link>
          <div className="header-tools">
            <span className="profile-field">
              <label className="sr-only" htmlFor="profile-select">Presentation profile</label>
              <select id="profile-select" value={profile.id} onChange={(e) => setProfile(e.target.value as ProfileId)} title="Presentation profile: how charts are drawn">
                {reference.profiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </span>
            <button type="button" className="btn icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            </button>
            <button type="button" className="btn menu-btn" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}>
              <span aria-hidden="true">{open ? '✕' : '☰'}</span> Menu
            </button>
          </div>
        </div>
        <nav id="primary-nav" className="nav" aria-label="Primary" data-open={open}>
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} aria-current={item.match === section ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
          <label className="nav-settings">
            Presentation profile
            <select value={profile.id} onChange={(e) => setProfile(e.target.value as ProfileId)}>
              {reference.profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.name}: {p.description.split('.')[0]}</option>
              ))}
            </select>
          </label>
        </nav>
      </header>
      <main id="main" className="page" tabIndex={-1} style={{ outline: 'none' }}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="inner">
          <p style={{ margin: 0 }}><b style={{ color: 'var(--text)' }}>{site.name}.</b> {site.closing}</p>
          <p style={{ margin: 0 }}>{site.disclaimer}</p>
          <p style={{ margin: 0 }}>
            <Link to="/about">About and methodology</Link> · <Link to="/downloads">Downloads</Link> · <a href={site.repository}>Source code</a> ·
            Matplotlib examples adapted under the <a href="https://matplotlib.org/stable/project/license.html">Matplotlib license</a>.
          </p>
        </div>
      </footer>
    </>
  );
}

/** Page heading that takes focus on navigation, so screen readers announce the new page. */
export function PageHead({ kicker, title, lede, children }: { kicker?: string; title: string; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      {kicker && <span className="kicker">{kicker}</span>}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {children}
    </header>
  );
}
