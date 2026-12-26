/** The registry must be complete and internally consistent. */
import { describe, expect, it } from 'vitest';
import {
  classifications, col, crimes, dataset, datasets, foundations, insights, organizations, pythonExamples, scenarios, visById, visualizations, wizard,
} from '../src/data/registry';
import { CRIME_CHARTS } from '../src/quiz/crimeCharts';
import { DEMOS, FOUNDATION_DEMOS, SCENARIO_CHARTS } from '../src/visualizations';
import { recommend } from '../src/wizard';

const refExists = (ref: string) => Boolean(visById(ref)) || foundations.some((f) => f.id === ref);

describe('31 visualization components', () => {
  it('are numbered VIS-001 to VIS-031 with no gaps', () => {
    expect(visualizations.map((v) => v.id)).toEqual(Array.from({ length: 31 }, (_, i) => `VIS-${String(i + 1).padStart(3, '0')}`));
  });
  it.each(visualizations.map((v) => [v.id, v] as const))('%s is fully documented', (_, v) => {
    expect(DEMOS[v.id], 'interactive demo').toBeDefined();
    expect(pythonExamples[v.python], 'python source').toBeTruthy();
    expect(pythonExamples[v.python]).toContain('def main()');
    expect(datasets[v.dataset], 'dataset').toBeDefined();
    expect(classifications.some((c) => c.id === v.classification)).toBe(true);
    expect(v.org === 'all' || organizations.some((o) => o.id === v.org)).toBe(true);
    if (v.scenario) expect(scenarios.some((s) => s.id === v.scenario)).toBe(true);
    for (const list of [v.whenToUse, v.whenNotToUse, v.advantages, v.disadvantages]) expect(list.length).toBeGreaterThanOrEqual(3);
    expect(v.alternatives.length).toBeGreaterThanOrEqual(2);
    for (const alternative of v.alternatives) expect(refExists(alternative.ref), alternative.ref).toBe(true);
    for (const text of [v.scenarioText, v.objective, v.interpret, v.why, v.useCase, v.dataRequirements, v.joke, v.insight]) expect(text.length).toBeGreaterThan(20);
    for (const ref of v.matplotlib) expect(ref.url).toMatch(/^https:\/\/matplotlib\.org\/stable\/gallery\//);
    expect(['Low', 'Medium', 'High']).toContain(v.complexity);
  });
  it('distinguishes chart types from other kinds of component', () => {
    const kinds = new Set(visualizations.map((v) => v.classification));
    expect(kinds.size).toBe(7);
    expect(visualizations.filter((v) => v.classification === 'analytical').length).toBeLessThan(31);
  });
  it('has six foundational charts, each with a demo', () => {
    expect(foundations).toHaveLength(6);
    for (const f of foundations) expect(FOUNDATION_DEMOS[f.id]).toBeDefined();
  });
});

describe('organizations and scenarios', () => {
  it('has five organizations, each with a monthly dataset and scenarios', () => {
    expect(organizations).toHaveLength(5);
    for (const org of organizations) {
      expect(datasets[org.dataset]).toBeDefined();
      for (const id of org.scenarios) expect(scenarios.some((s) => s.id === id), id).toBe(true);
      expect(org.focus.length).toBeGreaterThanOrEqual(7);
    }
  });
  it('has twenty scenarios, each with a chart, a dataset and valid links', () => {
    expect(scenarios).toHaveLength(20);
    for (const s of scenarios) {
      expect(SCENARIO_CHARTS[s.chart], s.id).toBeDefined();
      expect(datasets[s.dataset], s.id).toBeDefined();
      for (const ref of s.related) expect(refExists(ref), ref).toBe(true);
      for (const org of s.orgs) expect(organizations.some((o) => o.id === org)).toBe(true);
    }
  });
});

describe('datasets from the brief', () => {
  it('Coffee Feud: 94% vs 91% satisfaction, 8.2 vs 4.1 minutes', () => {
    const rows = dataset('coffee_feud').table.rows;
    expect(rows[0].slice(2, 4)).toEqual([94, 91]);
    expect(rows[1].slice(2, 4)).toEqual([8.2, 4.1]);
  });
  it('meetings grow 300%, from 12 to 48', () => {
    const meetings = col(dataset('meetings'), 'Meetings held');
    expect(meetings).toEqual([12, 16, 23, 28, 36, 48]);
    expect(((meetings[5] - meetings[0]) / meetings[0]) * 100).toBe(300);
  });
  it('inventory reconciles from 1,000 to 500', () => {
    const units = col(dataset('inventory'), 'Units');
    expect(units[0] + units[1] + units[2] + units[3]).toBe(units[4]);
    expect(units).toEqual([1000, -300, -75, -125, 500]);
  });
  it('complaints: 40% of exceptions is 6% of all requests', () => {
    const rows = dataset('complaints').table.rows as [string, string, number][];
    const total = rows.filter((r) => r[0] === 'All requests').reduce((a, r) => a + r[2], 0);
    const exceptions = rows.filter((r) => r[0] === 'Exceptions').reduce((a, r) => a + r[2], 0);
    expect(total).toBe(10000);
    expect(exceptions).toBe(1500);
    expect((600 / exceptions) * 100).toBe(40);
    expect((600 / total) * 100).toBe(6);
  });
  it('every survey statement sums to 100%', () => {
    const expected = [[10, 15, 17, 32, 26], [26, 22, 29, 10, 13], [35, 37, 7, 2, 19], [32, 11, 9, 15, 33], [21, 29, 5, 5, 40], [8, 19, 5, 30, 38]];
    const rows = dataset('survey').table.rows.map((row) => row.slice(2));
    expect(rows).toEqual(expected);
    for (const row of rows) expect((row as number[]).reduce((a, b) => a + b, 0)).toBe(100);
  });
  it('every dataset is marked synthetic and has a CSV file', () => {
    for (const data of Object.values(datasets)) {
      expect(data.synthetic).toBe(true);
      expect(data.file).toMatch(/^datasets\/.+\.csv$/);
      expect(data.table.rows.length).toBeGreaterThan(0);
    }
  });
});

describe('Chart Crimes', () => {
  it('has thirteen cases covering thirteen different offenses, each with both charts', () => {
    expect(crimes.items).toHaveLength(13);
    expect(new Set(crimes.items.map((c) => c.crime)).size).toBe(13);
    for (const crime of crimes.items) {
      expect(CRIME_CHARTS[crime.id], crime.id).toBeDefined();
      const pair = CRIME_CHARTS[crime.id]();
      expect(typeof pair.misleading.render).toBe('function');
      expect(typeof pair.corrected.render).toBe('function');
      expect(crime.answer).toBeGreaterThanOrEqual(0);
      expect(crime.answer).toBeLessThan(crime.options.length);
    }
  });
  it('The Coffee Conspiracy asks the question from the brief', () => {
    const crime = crimes.items[0];
    expect(crime.title).toBe('The Coffee Conspiracy');
    expect(crime.options[crime.answer]).toBe('The vertical axis starts at 90% instead of zero.');
  });
  it('has the five achievement titles in order', () => {
    expect(crimes.achievements.map((a) => a.title)).toEqual([
      'Junior Chart Detective', 'Certified Axis Inspector', 'Percentage Police', 'Master of Misleading Metrics', 'Senior Analyst About Nothing',
    ]);
    expect(crimes.achievements.at(-1)!.solved).toBe(crimes.items.length);
  });
});

describe('wizard and insights', () => {
  it('returns three recommendations for every business question', () => {
    const goal = wizard.questions.find((q) => q.id === 'goal')!;
    for (const option of goal.options) {
      const results = recommend({ goal: option.id, variables: 'two', items: 'few', precision: 'exact', audience: 'executive', medium: 'static' });
      expect(results, option.id).toHaveLength(3);
      for (const r of results) expect(refExists(r.chart.ref), r.chart.ref).toBe(true);
    }
  });
  it('does not recommend charts that need interaction for a static report first', () => {
    const [top] = recommend({ goal: 'time', variables: 'two', items: 'some', precision: 'exact', audience: 'analytical', medium: 'static' });
    expect(top.chart.interaction).not.toBe('required');
  });
  it('pairs every joke with a real analytical takeaway', () => {
    expect(insights.length).toBeGreaterThanOrEqual(20);
    for (const insight of insights) {
      expect(insight.joke.length).toBeGreaterThan(20);
      expect(insight.principle.length).toBeGreaterThan(3);
      expect(insight.takeaway.length).toBeGreaterThan(40);
    }
    expect(insights.some((i) => i.joke === 'Meetings increased by 300%. Decisions remained unchanged.')).toBe(true);
  });
});
