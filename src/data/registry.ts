/**
 * The single source of truth. Everything the site says about visualizations,
 * organizations, scenarios, comparisons, crimes and datasets is read from
 * registry/*.json, the same files the Python examples and the Excel workbook read.
 */
import comparisonsJson from '@registry/comparisons.json';
import crimesJson from '@registry/crimes.json';
import datasetsJson from '@registry/datasets.json';
import iconsJson from '@registry/icons.json';
import insightsJson from '@registry/insights.json';
import organizationsJson from '@registry/organizations.json';
import referenceJson from '@registry/reference.json';
import scenariosJson from '@registry/scenarios.json';
import siteJson from '@registry/site.json';
import visualizationsJson from '@registry/visualizations.json';
import wizardJson from '@registry/wizard.json';

export type Cell = string | number | null;
export interface Table {
  columns: string[];
  rows: Cell[][];
}
export interface Dataset {
  key: string;
  title: string;
  org: string;
  description: string;
  table: Table;
  file: string;
  seed?: number;
  [extra: string]: unknown;
}
export interface Classification {
  id: string;
  name: string;
  description: string;
}
export interface Alternative {
  name: string;
  ref: string;
  why: string;
}
export interface Vis {
  id: string;
  name: string;
  classification: string;
  layer: string;
  purpose: string;
  org: string;
  scenario: string | null;
  dataset: string;
  scenarioText: string;
  objective: string;
  interpret: string;
  why: string;
  useCase: string;
  whenToUse: string[];
  whenNotToUse: string[];
  advantages: string[];
  disadvantages: string[];
  alternatives: Alternative[];
  dataRequirements: string;
  complexity: string;
  mode: string;
  matplotlib: { title: string; url: string }[];
  python: string;
  joke: string;
  insight: string;
}
export interface Foundation {
  id: string;
  name: string;
  use: string;
  dataset: string;
  python: string;
}
export interface Org {
  id: string;
  name: string;
  short: string;
  industry: string;
  personality: string;
  slogan: string;
  color: string;
  logo: string;
  profile: string;
  focus: string[];
  question: string;
  dashboardLesson: string;
  dataset: string;
  featuredMetrics: string[];
  scenarios: string[];
}
export interface Scenario {
  id: string;
  title: string;
  orgs: string[];
  visualization: string;
  chart: string;
  dataset: string;
  related: string[];
  lesson: string;
  story: string;
  question: string;
  reveal: string;
  action: string;
  joke: string;
}
export interface Metric {
  key: string;
  label: string;
  unit: string;
  values: number[];
  better: 'higher' | 'lower' | 'context';
  target: number | null;
  decimals: number;
  note: string;
}
export interface OrgMonthly {
  months: string[];
  metrics: Metric[];
  categories: { label: string; metric: string; names: string[]; values: number[][] };
}
export interface Criterion {
  id: string;
  name: string;
  weight: number;
  description: string;
}
export type AudienceId = 'executive' | 'analyst' | 'presentation';
export interface LabChart {
  name: string;
  ref: string;
  shapes: string[];
  needs: string;
  advantages: string[];
  disadvantages: string[];
  bestWhen: string;
  limitations: string;
}
export type Candidate = Record<AudienceId, number[]> & { note: string };
export interface LabCase {
  id: string;
  org: string;
  dataset: string;
  shape: string;
  dataShape: string;
  question: string;
  candidates: Record<string, Candidate>;
}
export interface Crime {
  id: string;
  title: string;
  crime: string;
  org: string;
  claim: string;
  misleading: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  corrected: string;
  takeaway: string;
  data?: Record<string, (string | number)[]>;
}
export interface Insight {
  org: string;
  joke: string;
  principle: string;
  takeaway: string;
}
export interface WizardChart {
  id: string;
  name: string;
  ref: string;
  scenario?: string;
  goals: Record<string, number>;
  variables: string[];
  items: string[];
  precision: number;
  engagement: number;
  audience: Record<string, number>;
  interaction: 'none' | 'bonus' | 'required';
  why: string;
}
export interface WizardQuestion {
  id: string;
  text: string;
  help: string;
  options: { id: string; label: string; example?: string }[];
}
export interface IconDef {
  label: string;
  meaning: string;
  paths: string[];
}

export const site = siteJson as {
  name: string;
  tagline: string;
  closing: string;
  philosophy: string;
  url: string;
  repository: string;
  disclaimer: string;
  workbook: string;
  guidingQuestions: string[];
};

const visFile = visualizationsJson as unknown as {
  galleryUrl: string;
  classifications: Classification[];
  items: Vis[];
  foundations: Foundation[];
};
export const galleryUrl = visFile.galleryUrl;
export const classifications = visFile.classifications;
export const visualizations = visFile.items;
export const foundations = visFile.foundations;

export const organizations = (organizationsJson as unknown as { items: Org[]; note: string }).items;
export const scenarios = (scenariosJson as unknown as { items: Scenario[] }).items;
export const datasets = datasetsJson as unknown as Record<string, Dataset>;
export const comparisons = comparisonsJson as unknown as {
  disclaimer: string;
  formula: string;
  criteria: Criterion[];
  rubric: { score: number; label: string }[];
  audiences: { id: AudienceId; name: string; description: string; weights: Record<string, number> }[];
  charts: Record<string, LabChart>;
  cases: LabCase[];
  presets: { title: string; case: string; a: string; b: string }[];
  incompatibility: Record<string, string>;
};
export const crimes = crimesJson as unknown as {
  intro: string;
  achievements: { id: string; title: string; solved: number; description: string }[];
  items: Crime[];
};
export const insights = (insightsJson as unknown as { items: Insight[] }).items;
export const wizard = wizardJson as unknown as {
  intro: string;
  method: string;
  questions: WizardQuestion[];
  charts: WizardChart[];
};
export const reference = referenceJson as unknown as {
  kpis: { name: string; org: string; definition: string; formula: string; unit: string; direction: string; watch: string }[];
  designStandards: { standard: string; rule: string; why: string }[];
  profiles: { id: string; name: string; description: string }[];
  glossary: { term: string; definition: string }[];
  resources: { title: string; type: string; url: string; note: string }[];
};
export const icons = iconsJson as unknown as {
  grid: number;
  strokeWidth: number;
  emblemSymbols: string[];
  icons: Record<string, IconDef>;
};

// --- Lookups -----------------------------------------------------------------
export const dataset = (key: string): Dataset => {
  const found = datasets[key];
  if (!found) throw new Error(`Unknown dataset: ${key}`);
  return found;
};

/** One column of a dataset's table. */
export function col<T extends Cell = number>(data: Dataset | Table, name: string): T[] {
  const table = 'table' in data ? (data.table as Table) : (data as Table);
  const index = table.columns.indexOf(name);
  if (index < 0) throw new Error(`Unknown column: ${name}`);
  return table.rows.map((row) => row[index] as T);
}

export const visById = (id: string) => visualizations.find((v) => v.id.toLowerCase() === id.toLowerCase());
export const orgById = (id: string) => organizations.find((o) => o.id === id);
export const scenarioById = (id: string) => scenarios.find((s) => s.id === id);
export const classificationOf = (v: Vis) => classifications.find((c) => c.id === v.classification)!;
export const orgName = (id: string) => (id === 'all' ? 'All five organizations' : orgById(id)?.name ?? id);
export const orgMonthly = (id: string) =>
  (datasets.org_monthly as unknown as { orgs: Record<string, OrgMonthly> }).orgs[id];

/** Path of a file in /public, valid under any deployment sub-path. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

/** Where a "ref" such as VIS-005 or foundation-bar points on this site. */
export function refTarget(ref: string): { to: string; label: string } {
  const vis = visById(ref);
  if (vis) return { to: `/gallery/${vis.id.toLowerCase()}`, label: `${vis.id} ${vis.name}` };
  const foundation = foundations.find((f) => f.id === ref);
  return { to: '/gallery/foundations', label: foundation ? foundation.name : ref };
}

// --- Python sources ----------------------------------------------------------
const exampleSources = import.meta.glob('../../python/visualizations/*.py', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const helperSources = import.meta.glob('../../python/tdan/*.py', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const byFile = (sources: Record<string, string>) =>
  Object.fromEntries(Object.entries(sources).map(([path, text]) => [path.split('/').pop()!, text]));

export const pythonExamples: Record<string, string> = byFile(exampleSources);
export const pythonHelpers: Record<string, string> = byFile(helperSources);

/** Files produced by python/generate_assets.py for one component. */
export function chartFiles(id: string) {
  const slug = id.toLowerCase();
  const files = [
    { label: 'PNG', path: `charts/${slug}.png` },
    { label: 'SVG', path: `charts/${slug}.svg` },
    { label: 'PDF', path: `charts/${slug}.pdf` },
  ];
  if (slug === 'vis-015' || slug === 'vis-016') files.push({ label: 'Animated GIF', path: `charts/${slug}.gif` });
  if (slug === 'vis-023') files.push({ label: 'SVG before post-processing', path: 'charts/vis-023-before.svg' });
  if (slug === 'vis-031') files.push({ label: 'All statuses (PNG)', path: 'charts/vis-031-statuses.png' });
  return files;
}
