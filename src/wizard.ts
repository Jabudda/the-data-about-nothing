/** Find the Right Chart: score every chart in the catalog against the answers. */
import { wizard, type WizardChart } from './data/registry';

export type Answers = Partial<Record<'goal' | 'variables' | 'items' | 'precision' | 'audience' | 'medium', string>>;

export interface Recommendation {
  chart: WizardChart;
  score: number;
  reasons: string[];
  cautions: string[];
}

export function scoreChart(chart: WizardChart, answers: Answers): Recommendation {
  const reasons: string[] = [];
  const cautions: string[] = [];
  const fit = answers.goal ? chart.goals[answers.goal] ?? 0 : 0;
  let score = fit * 10;
  if (fit === 3) reasons.push('Built for this kind of question.');
  else if (fit === 2) reasons.push('A good fit for this kind of question.');
  else if (fit === 1) reasons.push('Can answer this question, though it is not its main job.');

  if (answers.variables) {
    if (chart.variables.includes(answers.variables)) score += 3;
    else {
      score -= 4;
      cautions.push(answers.variables === 'many' ? 'It cannot show three or more variables at once.' : 'It is built for more variables than you have.');
    }
  }
  if (answers.items) {
    if (chart.items.includes(answers.items)) score += 2;
    else {
      score -= 5;
      cautions.push(answers.items === 'lots' ? 'It gets crowded with more than about 20 items.' : 'It needs more items than you have to be worthwhile.');
    }
  }
  if (answers.precision === 'exact') {
    score += (chart.precision - 2) * 3;
    if (chart.precision === 3) reasons.push('Values can be read exactly.');
    if (chart.precision <= 1) cautions.push('Exact values are hard to read from it: add labels or a table.');
  } else if (answers.precision === 'approx') {
    score += chart.precision >= 2 ? 1 : -1;
  } else if (answers.precision === 'impression') {
    score += chart.engagement;
    if (chart.engagement >= 2) reasons.push('It makes a strong first impression.');
  }
  if (answers.audience) {
    const suit = chart.audience[answers.audience] ?? 0;
    score += suit * 2 - 2;
    if (suit === 2) reasons.push(`Reads well for ${answers.audience === 'general' ? 'a general' : answers.audience === 'executive' ? 'an executive' : 'an analytical'} audience.`);
    if (suit === 0) cautions.push('This audience may need it explained.');
  }
  if (answers.medium === 'static') {
    if (chart.interaction === 'required') {
      score -= 8;
      cautions.push('It depends on interaction or animation, which a static report cannot provide.');
    } else if (chart.interaction === 'none') reasons.push('Works as a static image.');
  } else if (answers.medium === 'interactive' && chart.interaction !== 'none') {
    score += 2;
    reasons.push('It takes advantage of an interactive report.');
  }
  return { chart, score, reasons, cautions };
}

/** The three best-scoring charts for a set of answers. */
export function recommend(answers: Answers, count = 3): Recommendation[] {
  return wizard.charts
    .map((chart) => scoreChart(chart, answers))
    .filter((r) => !answers.goal || (r.chart.goals[answers.goal] ?? 0) > 0)
    .sort((a, b) => b.score - a.score || b.chart.precision - a.chart.precision)
    .slice(0, count);
}
