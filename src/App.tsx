/** Routes. Hash URLs keep deep links working on GitHub Pages. */
import { useEffect, type ReactNode } from 'react';
import { Layout, PageHead } from './components/Layout';
import { orgById, scenarioById, site, visById } from './data/registry';
import { Compare } from './pages/Compare';
import { District, OrgDashboard, ScenarioPage } from './pages/District';
import { Detail, Foundations, Gallery } from './pages/Gallery';
import { Home } from './pages/Home';
import { Crimes, Nothing, Wizard } from './pages/Play';
import { About, CodeLibrary, Downloads } from './pages/Reference';
import { Link, useRoute } from './router';

function NotFound() {
  return (
    <PageHead kicker="404" title="This page is about nothing" lede="And not in the good way. The address does not match anything on the site.">
      <Link to="/" className="btn primary">Back to the home page</Link>
    </PageHead>
  );
}

function resolve(route: string[]): { title: string; page: ReactNode } {
  const [section, a, b] = route;
  switch (section) {
    case undefined:
      return { title: '', page: <Home /> };
    case 'district':
      if (!a) return { title: 'Business District', page: <District /> };
      if (a === 'scenario' && b && scenarioById(b)) return { title: scenarioById(b)!.title, page: <ScenarioPage key={b} id={b} /> };
      if (orgById(a)) return { title: orgById(a)!.name, page: <OrgDashboard key={a} id={a} /> };
      break;
    case 'gallery':
      if (!a) return { title: 'Visualization Gallery', page: <Gallery /> };
      if (a === 'foundations') return { title: 'Foundational charts', page: <Foundations /> };
      if (visById(a)) return { title: `${visById(a)!.id} ${visById(a)!.name}`, page: <Detail key={a} id={a} /> };
      break;
    case 'compare':
      return { title: 'Chart Comparison Lab', page: <Compare /> };
    case 'wizard':
      return { title: 'Find the Right Chart', page: <Wizard /> };
    case 'crimes':
      return { title: 'Chart Crimes', page: <Crimes /> };
    case 'nothing':
      return { title: 'Data About Nothing', page: <Nothing /> };
    case 'code':
      return { title: 'Python Code Library', page: <CodeLibrary /> };
    case 'downloads':
      return { title: 'Download Center', page: <Downloads /> };
    case 'about':
      return { title: 'About', page: <About /> };
    default:
      break;
  }
  return { title: 'Not found', page: <NotFound /> };
}

export function App() {
  const route = useRoute();
  const key = route.join('/');
  const { title, page } = resolve(route);

  useEffect(() => {
    document.title = title ? `${title} · ${site.name}` : `${site.name}: ${site.tagline}`;
    window.scrollTo(0, 0);
    // Move focus to the new page's heading so keyboard and screen-reader users land on it.
    const heading = document.querySelector<HTMLElement>('main h1');
    if (heading && document.activeElement !== document.body) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }, [key, title]);

  return <Layout section={route[0] ?? ''}>{page}</Layout>;
}
