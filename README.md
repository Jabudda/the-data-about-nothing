# The Data About Nothing

**Data is everywhere. Presenting it properly is everything.**

An interactive learning site about choosing and presenting charts, taught through five fictional businesses and their analytical mistakes.

**Live site: https://jabudda.github.io/the-data-about-nothing/**

> **Unofficial educational project. All data is synthetic.** Every organization, person, scenario and number here is fictional. The site is not affiliated with, endorsed by or connected to any television program, network, bank or business, and nothing in it is real business information.

![A coffee cup containing a rising bar chart, beside the words The Data About Nothing](public/branding/social-card.png)

## What is in it

| Section | What it does |
|---|---|
| Home | Introduction and the featured Coffee Feud, where the winner depends on which KPIs you weight |
| Business District | Five fictional organizations, each with a dashboard, and 20 scenario pages |
| Visualization Gallery | All 31 components, each with a 20-part detail page |
| Chart Comparison Lab | Two charts side by side on the same data, scored with weights you can edit |
| Find the Right Chart | A six-question wizard that returns three recommendations with reasons |
| Chart Crimes | Thirteen misleading charts to diagnose, with progress and achievements saved in the browser |
| Data About Nothing | A seeded generator of jokes, each paired with a real analytical principle |
| Python Code Library | The Matplotlib source for every component, with copy and download |
| Download Center | The Excel guide, every dataset and every rendered chart |
| About | Purpose, methodology, accessibility, credits and known limitations |

The 31 components are not all chart types. The site classifies each as an analytical chart type, a labeling technique, a styling technique, a custom graphic, an animation, an interface component or reporting infrastructure, and only compares like with like.

## Quick start

You need Node.js 20 or later.

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

`npm run dev` serves the site locally with live reload. `npm run build` type-checks and writes the static site to `dist/`. `npm run preview` serves that build.

## Python: reference charts, datasets and the workbook

You need Python 3.9 or later. Everything installs into a virtual environment inside the project.

```bash
python3 -m venv .venv
```

```bash
.venv/bin/pip install -r requirements.txt
```

| Command | What it writes |
|---|---|
| `.venv/bin/python python/generate_datasets.py` | `registry/datasets.json` and one CSV per dataset in `public/datasets/` |
| `.venv/bin/python python/generate_icons.py` | `registry/icons.json`, the icon set shared by the site and Matplotlib |
| `.venv/bin/python python/generate_assets.py` | PNG, SVG and PDF for all 31 components (plus two GIFs) in `public/charts/` |
| `.venv/bin/python python/generate_assets.py vis-005` | One component only |
| `.venv/bin/python python/generate_branding.py` | Icons and the social card, from `branding-source/icon-source.webp` |
| `.venv/bin/python python/generate_workbook.py` | `public/downloads/The_Data_About_Nothing_Visualization_Guide.xlsx` |
| `.venv/bin/python python/check_links.py` | Checks every external link in the registry (needs a network connection) |
| `.venv/bin/python -m unittest tests.test_python` | The Python test suite |

Run them in that order after changing the registry. The generated files are committed, so the website builds without Python.

To try an interactive Matplotlib example in a desktop window:

```bash
cd python && ../.venv/bin/python -m visualizations.vis_017_tracking_cursor --show
```

## How it fits together

One set of JSON files, the **registry**, is the single source of truth. The website, the Python examples and the Excel workbook all read it, so they cannot disagree.

| Registry file | Holds | Edited by hand? |
|---|---|---|
| `registry/site.json` | Name, tagline, published URL, disclaimer | Yes |
| `registry/visualizations.json` | The 31 components and the six foundational charts | Yes |
| `registry/organizations.json` | The five fictional organizations | Yes |
| `registry/scenarios.json` | The 20 scenarios | Yes |
| `registry/comparisons.json` | Criteria, weights, ratings and the ten preset comparisons | Yes |
| `registry/crimes.json` | The 13 Chart Crimes and the achievements | Yes |
| `registry/insights.json` | Jokes and their analytical takeaways | Yes |
| `registry/wizard.json` | Wizard questions and the chart catalog | Yes |
| `registry/reference.json` | KPI definitions, design standards, glossary, resources | Yes |
| `registry/datasets.json` | Every synthetic dataset | No: written by `generate_datasets.py` |
| `registry/icons.json` | Icon paths | No: written by `generate_icons.py` |

```
registry/                 single source of truth (JSON)
src/
  components/             layout, controls, code block, icons
  pages/                  one file per group of pages
  visualizations/         SVG chart components and the 31 interactive demos
  comparison/             scoring and the side-by-side chart renderer
  quiz/                   Chart Crimes charts and progress
  data/                   registry loader, formatting, seeded generators
  styles/                 design tokens and components (dark and light)
python/
  tdan/                   shared theme, loader, effects, SVG path parser
  visualizations/         vis_001 … vis_031 and foundations.py
  generate_*.py           datasets, icons, charts, branding, workbook
public/                   icons, manifest, charts, datasets, downloads
tests/                    Vitest (site logic) and unittest (Python)
.github/workflows/        build, test and deploy to GitHub Pages
```

The interactive charts on the site are native SVG drawn by the browser. The images labeled "Python-generated" were rendered by the scripts in `python/visualizations`. The two are equivalents, not copies, and the site says which is which.

Seeded datasets are generated by the same algorithm in Python and in TypeScript. `tests/parity.test.ts` checks that both produce identical numbers.

## Deploying to GitHub Pages

1. Create a GitHub repository named `the-data-about-nothing` and push this project to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes the site.

The build uses relative asset paths (`base: './'`) and hash-based routes (`#/gallery/vis-005`), so it works under `https://<user>.github.io/the-data-about-nothing/` or any other folder with no extra configuration, and deep links survive a reload.

If the repository or account name differs, update `url` and `repository` in `registry/site.json`. They are used for social-sharing metadata and for the hyperlinks inside the Excel workbook, so rebuild the workbook afterwards.

## Adding or changing a visualization

1. Edit its entry in `registry/visualizations.json`.
2. Put its data in `python/generate_datasets.py` and run the script.
3. Write `python/visualizations/vis_NNN_name.py` with a `main()` that saves through `tdan.finish()`.
4. Add the interactive component in `src/visualizations/` and register it in `src/visualizations/index.tsx`.
5. Run the generators and both test suites. The tests fail if a component lacks a demo, a script, a dataset or valid links.

## Accessibility and privacy

- Dark mode by default, with a light mode. Chart colors were checked for color-vision-deficiency separation in both.
- Every chart has a data table and visible labels; nothing depends on color alone.
- Keyboard: skip link, focus styles, arrow-key cursors on line charts, a keyboard-operable custom menu.
- Animations never start by themselves, have play, pause, reset and timeline controls and a static alternative, and respect `prefers-reduced-motion`.
- No accounts, analytics, cookies, API keys or server. Theme, presentation profile and Chart Crimes progress stay in the visitor's browser.

## What was tested

| Check | How |
|---|---|
| All 31 components documented, with demo, script and dataset | `tests/registry.test.ts` |
| Five dashboards, 20 scenarios, 13 Chart Crimes, wizard returns three results | `tests/registry.test.ts`, and every route opened in a browser with no errors |
| Comparison scoring, weight normalization, ties, incompatible charts | `tests/scoring.test.ts` |
| Progress saved, reloaded and reset; achievement thresholds | `tests/progress.test.ts` |
| JavaScript and Python generate identical seeded data | `tests/parity.test.ts` |
| Numbers quoted in the text match the data | `tests/test_python.py` (`Claims`) |
| Every Python example renders PNG, SVG and PDF, plus GIFs for the animations | `tests/test_python.py` (`Examples`) |
| Workbook: 14 sheets, 31 images, native charts, working formulas, protection | `tests/test_python.py` (`Workbook`), and opened in Microsoft Excel, where changing a weight recalculated the scores |
| External links | `python/check_links.py` |
| Deployment | The GitHub Actions workflow built, tested and deployed the site; the live pages, icons, charts, datasets and workbook were then requested and returned successfully |
| Layout | All 67 routes checked at desktop, tablet (768px) and phone (375px) widths, with no errors and no horizontal overflow |

## Known limitations

- Browser charts are equivalents of the Matplotlib examples, not pixel copies.
- The 3D charts use a simple orthographic projection with limited rotation.
- Cursors and lifecycle events behave differently in a browser than in a Matplotlib window; the detail pages explain the differences.
- The SVG post-processing example needs a viewer that supports SVG filters. Its PNG and PDF show the chart without the filter.
- Comparison ratings are educational judgments, not research findings.
- The JavaScript bundle is a single file of about 820 KB (250 KB compressed), because all content ships with the site.

## Credits and licenses

The Python examples are adapted from the [Matplotlib example gallery](https://matplotlib.org/stable/gallery/index.html) and used under the [Matplotlib license](https://matplotlib.org/stable/project/license.html). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the list. Icons, logos, scenarios and text are original to this project.

No license has been chosen for this project's own code and content yet. Add a `LICENSE` file before inviting others to reuse it.

**The Data About Nothing: because even nothing deserves a properly labeled chart.**
