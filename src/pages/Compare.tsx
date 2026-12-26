/** Chart Comparison Lab: two charts, the same data, a transparent weighted score. */
import { useMemo, useState } from 'react';
import { PageHead } from '../components/Layout';
import { OrgTag, Select, Synthetic } from '../components/ui';
import { LabChart } from '../comparison/labCharts';
import {
  biggestGap, breakdown, caseById, criteria, defaultWeights, incompatibility, isCompatible, normalize, ratingsFor, suitability, verdict,
  type Contribution, type Weights,
} from '../comparison/scoring';
import { num } from '../data/format';
import { comparisons, dataset, organizations, refTarget, type AudienceId, type LabCase } from '../data/registry';
import { Link } from '../router';

const chartName = (id: string) => comparisons.charts[id].name;

function ScoreCard({ side, chart, labCase, parts, score, recommended, tied }: { side: 'A' | 'B'; chart: string; labCase: LabCase; parts: Contribution[]; score: number; recommended: boolean; tied: boolean }) {
  const info = comparisons.charts[chart];
  const target = refTarget(info.ref);
  return (
    <div className="card flat" style={recommended ? { borderColor: 'var(--accent)', borderWidth: 2 } : undefined}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="tag">Visualization {side}</span>
        {recommended && <span className="tag accent">✓ Recommended for this question</span>}
        {tied && <span className="tag">Too close to call</span>}
      </div>
      <h3 style={{ marginTop: 8 }}>{info.name}</h3>
      <div className="big-score" aria-label={`Suitability score ${score} out of 100`}>{num(score, 1)}<span className="muted" style={{ fontSize: '1rem', fontWeight: 600 }}> / 100</span></div>
      <p className="small muted" style={{ marginTop: 6 }}>{labCase.candidates[chart].note}</p>
      <div className="stack" style={{ marginTop: 10 }} role="list" aria-label={`Criterion ratings for ${info.name}`}>
        {parts.map((part) => (
          <div className="score-bar" role="listitem" key={part.id}>
            <span>{part.name}</span>
            <span className="track" aria-hidden="true"><i style={{ width: `${(part.rating / 5) * 100}%`, background: 'var(--series-2)' }} /></span>
            <b aria-label={`rated ${part.rating} of 5`}>{part.rating}/5</b>
          </div>
        ))}
      </div>
      <div className="spec" style={{ marginTop: 14 }}>
        <div><h3>Advantages</h3><ul className="small">{info.advantages.map((a) => <li key={a}>{a}</li>)}</ul></div>
        <div><h3>Disadvantages</h3><ul className="small">{info.disadvantages.map((d) => <li key={d}>{d}</li>)}</ul></div>
      </div>
      <p className="small"><b>Data requirements:</b> {info.needs}.</p>
      <p className="small"><b>Important limitations:</b> {info.limitations}</p>
      <Link to={target.to} className="small">Gallery example: {target.label}</Link>
    </div>
  );
}

export function Compare() {
  const first = comparisons.presets[0];
  const [caseId, setCaseId] = useState(first.case);
  const [audience, setAudience] = useState<AudienceId>('analyst');
  const [a, setA] = useState(first.a);
  const [b, setB] = useState(first.b);
  const [weights, setWeights] = useState<Weights>(defaultWeights);
  const labCase = caseById(caseId);
  const org = labCase.org;
  const data = dataset(labCase.dataset);
  const share = useMemo(() => normalize(weights), [weights]);
  const total = criteria.reduce((sum, c) => sum + (Number(weights[c.id]) || 0), 0);

  const chooseCase = (id: string) => {
    const next = caseById(id);
    const keys = Object.keys(next.candidates);
    setCaseId(id);
    setA(keys[0]);
    setB(keys[1]);
  };
  const chooseOrg = (id: string) => chooseCase(comparisons.cases.find((c) => c.org === id)!.id);
  const preset = (index: number) => {
    const p = comparisons.presets[index];
    setCaseId(p.case);
    setA(p.a);
    setB(p.b);
  };

  const okA = isCompatible(a, labCase);
  const okB = isCompatible(b, labCase);
  const ratingsA = ratingsFor(labCase, a, audience);
  const ratingsB = ratingsFor(labCase, b, audience);
  const scoreA = ratingsA ? suitability(ratingsA, weights) : null;
  const scoreB = ratingsB ? suitability(ratingsB, weights) : null;
  const both = scoreA !== null && scoreB !== null && ratingsA && ratingsB;
  const result = both ? verdict(scoreA, scoreB) : null;
  const partsA = ratingsA ? breakdown(ratingsA, weights) : [];
  const partsB = ratingsB ? breakdown(ratingsB, weights) : [];
  const winner = result === 'a' ? a : result === 'b' ? b : null;
  const loser = result === 'a' ? b : result === 'b' ? a : null;
  const gap = both ? biggestGap(result === 'b' ? partsB : partsA, result === 'b' ? partsA : partsB) : null;
  const audienceInfo = comparisons.audiences.find((x) => x.id === audience)!;
  const activePreset = comparisons.presets.findIndex((p) => p.case === caseId && p.a === a && p.b === b);
  const allCharts = Object.keys(comparisons.charts);

  return (
    <>
      <PageHead kicker="Chart Comparison Lab" title="Two charts, the same data, one question"
        lede="Pick a business question, choose two ways to draw the answer, and see how each scores against a transparent rubric. Change the audience or the weights and the recommendation can change with them." />
      <p className="notice">{comparisons.disclaimer}</p>

      <section className="section" aria-labelledby="presets-title">
        <h2 id="presets-title">Start with a comparison</h2>
        <div className="row" role="group" aria-label="Preconfigured comparisons">
          {comparisons.presets.map((p, i) => (
            <button key={p.title} type="button" className="btn small" aria-pressed={i === activePreset} style={i === activePreset ? { borderColor: 'var(--accent)', background: 'var(--accent-wash)' } : undefined} onClick={() => preset(i)}>
              {p.title}
            </button>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="setup-title">
        <h2 id="setup-title">Or set up your own</h2>
        <div className="controls">
          <Select label="Fictional organization" value={org} options={organizations.filter((o) => comparisons.cases.some((c) => c.org === o.id)).map((o) => ({ value: o.id, label: o.name }))} onChange={chooseOrg} />
          <Select label="Dataset and business question" value={caseId} options={comparisons.cases.filter((c) => c.org === org).map((c) => ({ value: c.id, label: `${dataset(c.dataset).title.split(':')[0]}: ${c.question}` }))} onChange={chooseCase} />
          <Select label="Intended audience" value={audience} options={comparisons.audiences.map((x) => ({ value: x.id, label: x.name }))} onChange={setAudience} />
          <Select label="Visualization A" value={a} options={allCharts.map((id) => ({ value: id, label: `${chartName(id)}${isCompatible(id, labCase) ? '' : ' (does not fit this data)'}` }))} onChange={setA} />
          <Select label="Visualization B" value={b} options={allCharts.map((id) => ({ value: id, label: `${chartName(id)}${isCompatible(id, labCase) ? '' : ' (does not fit this data)'}` }))} onChange={setB} />
        </div>
        <div className="row small muted">
          <OrgTag id={org} /> <Synthetic />
          <span><b>Dataset:</b> {data.title} ({labCase.dataShape}).</span>
          <span><b>Audience:</b> {audienceInfo.description}</span>
        </div>
      </section>

      <section className="section" aria-labelledby="question-title">
        <span className="kicker">The business question</span>
        <h2 id="question-title">{labCase.question}</h2>
        <div className="two-col">
          {([['A', a, okA], ['B', b, okB]] as const).map(([side, chart, ok]) => ok ? (
            <LabChart key={`${side}-${chart}-${caseId}`} chart={chart} labCase={labCase} title={`${side}: ${chartName(chart)}`} />
          ) : (
            <div key={side} className="callout warn" role="alert">
              <span className="callout-label">Visualization {side} does not fit this data</span>
              <p>{incompatibility(chart, labCase)}</p>
            </div>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>Both charts are drawn from the same dataset: {data.title}.</p>
      </section>

      {both && (
        <section className="section" aria-labelledby="result-title">
          <h2 id="result-title">The result</h2>
          <div className="callout lesson" role="status" aria-live="polite">
            <span className="callout-label">Recommendation for {audienceInfo.name.toLowerCase()} readers</span>
            {winner ? (
              <p>
                <b>{chartName(winner)}</b> scores {num(result === 'a' ? scoreA : scoreB, 1)} against {num(result === 'a' ? scoreB : scoreA, 1)} for {chartName(loser!).toLowerCase()}.
                {gap && gap.gap > 0 ? ` The largest part of the gap is ${gap.name.toLowerCase()}, worth ${num(gap.gap, 1)} points with these weights.` : ''} {labCase.candidates[winner].note}
              </p>
            ) : (
              <p><b>Too close to call.</b> The scores are {num(scoreA, 1)} and {num(scoreB, 1)}, within two points of each other. Choose by what this audience already knows how to read, or change the weights to reflect what matters more.</p>
            )}
            {loser && <p><b>When {chartName(loser).toLowerCase()} would be preferable:</b> when {comparisons.charts[loser].bestWhen}</p>}
            {!winner && <p><b>{chartName(a)}</b> is preferable when {comparisons.charts[a].bestWhen} <b>{chartName(b)}</b> is preferable when {comparisons.charts[b].bestWhen}</p>}
          </div>
          <div className="two-col" style={{ marginTop: 14 }}>
            <ScoreCard side="A" chart={a} labCase={labCase} parts={partsA} score={scoreA} recommended={result === 'a'} tied={result === 'tie'} />
            <ScoreCard side="B" chart={b} labCase={labCase} parts={partsB} score={scoreB} recommended={result === 'b'} tied={result === 'tie'} />
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="weights-title">
        <h2 id="weights-title">Scoring weights</h2>
        <p className="muted prose">{comparisons.formula} Edit any weight: they are normalized automatically, so they do not have to add up to 100.</p>
        <div className="table-wrap" style={{ maxHeight: 'none' }}>
          <table className="data">
            <thead>
              <tr><th scope="col">Criterion</th><th scope="col">What it asks</th><th scope="col" className="num">Your weight</th><th scope="col" className="num">Normalized</th></tr>
            </thead>
            <tbody>
              {criteria.map((c) => (
                <tr key={c.id}>
                  <th scope="row" style={{ position: 'static', background: 'none' }}>{c.name}</th>
                  <td className="small muted">{c.description}</td>
                  <td className="num">
                    <label className="sr-only" htmlFor={`w-${c.id}`}>Weight for {c.name}</label>
                    <input id={`w-${c.id}`} type="number" min={0} max={1000} step={5} value={weights[c.id]} style={{ width: 84, textAlign: 'right' }}
                      onChange={(e) => setWeights({ ...weights, [c.id]: Math.max(0, Number(e.target.value) || 0) })} />
                  </td>
                  <td className="num"><b>{num(share[c.id] * 100, 1)}%</b></td>
                </tr>
              ))}
              <tr>
                <th scope="row" style={{ position: 'static', background: 'none' }}>Total</th>
                <td className="small muted">{total === 100 ? 'Sums to 100.' : total === 0 ? 'All weights are zero, so every criterion counts equally.' : `Sums to ${num(total, 1)}; normalized to 100%.`}</td>
                <td className="num"><b>{num(total, 1)}</b></td>
                <td className="num"><b>100%</b></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={() => setWeights(defaultWeights())}>Reset to the default weights</button>
          <button type="button" className="btn" onClick={() => setWeights({ ...audienceInfo.weights })}>Use weights suggested for {audienceInfo.name.toLowerCase()} readers</button>
        </div>
        <div className="grid" style={{ marginTop: 16 }}>
          <div className="card flat">
            <h3>Rating rubric</h3>
            <ul className="small" style={{ listStyle: 'none', paddingLeft: 0, margin: 0 }}>
              {comparisons.rubric.map((r) => <li key={r.score}><b>{r.score}</b>: {r.label}</li>)}
            </ul>
          </div>
          <div className="card flat">
            <h3>Why ratings change with the audience</h3>
            <p className="small muted" style={{ margin: 0 }}>The same chart is easier or harder for different readers. A multivariate scatter rates 4 for ease with analysts and 2 with executives. The data, the question and the rubric stay the same.</p>
          </div>
          <div className="card flat">
            <h3>What a score is not</h3>
            <p className="small muted" style={{ margin: 0 }}>It is not a law. It records one set of judgments so that you can see them, disagree with them and change them.</p>
          </div>
        </div>
      </section>
    </>
  );
}
