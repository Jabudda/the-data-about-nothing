# Guide for contributors and coding agents

Read this before changing anything. It explains how the project is put together and the rules its content follows.

## The one rule that matters most

`registry/*.json` is the single source of truth. The website, the Python examples and the Excel workbook all read it. Change content there, then regenerate. Never edit a generated file by hand.

Generated, do not hand-edit:

- `registry/datasets.json` and `public/datasets/*` (from `python/generate_datasets.py`)
- `registry/icons.json` (from `python/generate_icons.py`)
- `public/charts/*` (from `python/generate_assets.py`)
- `public/downloads/*.xlsx` (from `python/generate_workbook.py`)
- `public/apple-touch-icon.png`, `public/favicon.*`, `public/branding/*` (from `python/generate_branding.py`)
- `dist/` (from `npm run build`)

## Commands

```bash
npm ci
npm run dev
npm test
npm run build
.venv/bin/python python/generate_datasets.py
.venv/bin/python python/generate_assets.py
.venv/bin/python python/generate_workbook.py
.venv/bin/python -m unittest tests.test_python
```

After changing the registry: regenerate datasets, charts and the workbook, then run both test suites and the build. All of them must pass before a change is finished.

Python packages go in `.venv/` and JavaScript packages in `node_modules/`, both inside the project. Do not install anything system-wide.

## Content rules

- **Synthetic data only.** Never present an illustrative number as a real business result. Seeded data states its seed; simulated or interpolated data says so on the chart.
- **Original writing only.** The tone is observational workplace comedy. Do not reproduce television scripts, character names, artwork, logos, catchphrases or music. The five organizations and everyone in them are this project's own inventions.
- **Unofficial.** The site must keep saying it is an unofficial educational project.
- **The joke serves the lesson.** Every joke is paired with a genuine analytical takeaway, and the two are shown in separately labeled blocks.
- **Numbers in prose must match the data.** If a sentence quotes a figure, add or update a check in `tests/test_python.py` (`Claims`) or `tests/registry.test.ts`.
- **American English**, plain words, no hype.
- **Classify honestly.** Not all 31 components are chart types. Keep `classification` and `layer` accurate, and never score a labeling technique against a chart type.

## Chart rules

These apply to every "good" chart. Chart Crimes break them on purpose and are labeled as deliberately misleading.

- Bars start at zero. One value axis per chart: never two scales on one plot.
- Categorical colors come from the fixed series order in `src/styles/index.css` (mirrored in `python/tdan/__init__.py`). The order was validated for color-vision-deficiency separation; do not reorder it or add a seventh hue.
- Color follows the entity, not its rank. Hiding a series must not repaint the others.
- Magnitude uses one hue from light to dark. Polarity uses two hues with a neutral midpoint.
- Text uses text colors, never a series color. Status is never shown by color alone: pair it with a symbol or word.
- Label selectively: endpoints, extremes, exceptions. Prefer direct labels to a legend.
- Every chart on the site sits in a `Frame`, which supplies the data table and the SVG and PNG downloads.
- Effects (gradient, shadow, lighting, 3D) are optional, removable and off by default outside the Presentation profile.
- Animations need play, pause, reset and a timeline, must not autoplay, and need a static alternative.

## Code map

- `src/visualizations/core.tsx`: sizing, scales, ticks, `Frame`, tooltip, export.
- `src/visualizations/charts.tsx`, `charts2.tsx`, `three.tsx`: reusable SVG charts.
- `src/visualizations/demosA.tsx`, `demosB.tsx`, `demosC.tsx`: the 31 interactive demonstrations.
- `src/visualizations/scenarioCharts.tsx`: charts for scenarios that are not one of the 31.
- `src/visualizations/index.tsx`: maps registry IDs to components. Register new demos here.
- `src/comparison/scoring.ts`, `src/quiz/progress.ts`, `src/wizard.ts`: pure logic, covered by tests.
- `src/data/generators.ts` mirrors three functions in `python/generate_datasets.py`. Change both together; `tests/parity.test.ts` enforces it. Use only `+ - * /` on random numbers so the two languages stay identical.
- `python/tdan/`: theme, registry loader, `finish()` to save figures, raster effects, SVG path parser.

## Deployment

The site builds with relative asset paths and hash routes, so it runs under any folder. Do not introduce absolute paths (`/assets/...`) or history-API routing. Reference files in `public/` through `asset()` in `src/data/registry.ts`.

Publishing is the owner's decision. Do not push, deploy or change repository settings without being asked.

## Accessibility checklist for any change

- Works with the keyboard alone, with a visible focus indicator.
- Has a text alternative: a data table, an `aria-label`, or both.
- Readable in dark and light mode and at 375px wide, with no horizontal scrolling of the page.
- Does not rely on color, hover or motion alone.
