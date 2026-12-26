/** Find the Right Chart, Chart Crimes and the Data About Nothing generator. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PageHead } from '../components/Layout';
import { Joke, Lesson, OrgTag, Select, Synthetic } from '../components/ui';
import { num } from '../data/format';
import { mulberry32 } from '../data/prng';
import { crimes, insights, refTarget, wizard } from '../data/registry';
import { CRIME_CHARTS } from '../quiz/crimeCharts';
import { accuracy, currentTitle, earned, empty, load, record, save, type Progress } from '../quiz/progress';
import { Link } from '../router';
import { Frame } from '../visualizations/core';
import { recommend, type Answers } from '../wizard';

// --- Find the Right Chart ----------------------------------------------------------
export function Wizard() {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const questions = wizard.questions;
  const done = step >= questions.length;
  const results = useMemo(() => (done ? recommend(answers) : []), [done, answers]);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  const question = questions[Math.min(step, questions.length - 1)];
  const choose = (value: string) => {
    setAnswers({ ...answers, [question.id]: value });
    setStep(step + 1);
  };
  const labelFor = (id: string, value?: string) => questions.find((q) => q.id === id)?.options.find((o) => o.id === value)?.label ?? 'Not answered';
  return (
    <>
      <PageHead kicker="Find the Right Chart" title="Six questions, three recommendations" lede={wizard.intro} />
      <div className="progress" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={Math.min(step, questions.length)}>
        <i style={{ width: `${(Math.min(step, questions.length) / questions.length) * 100}%` }} />
      </div>
      {!done ? (
        <section className="section" style={{ marginTop: 20 }}>
          <p className="small muted">Question {step + 1} of {questions.length}</p>
          <h2 ref={heading} tabIndex={-1} style={{ outline: 'none' }}>{question.text}</h2>
          <p className="muted">{question.help}</p>
          <div className="options" role="group" aria-label={question.text} style={{ maxWidth: 720 }}>
            {question.options.map((option) => (
              <button key={option.id} type="button" className="option" aria-pressed={answers[question.id as keyof Answers] === option.id} onClick={() => choose(option.id)}>
                <span>
                  {option.label}
                  {option.example && <small>For example: {option.example}</small>}
                </span>
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 16 }}>
            <button type="button" className="btn" onClick={() => setStep(step - 1)} disabled={step === 0}>← Back</button>
            {answers[question.id as keyof Answers] && <button type="button" className="btn" onClick={() => setStep(step + 1)}>Keep this answer →</button>}
          </div>
        </section>
      ) : (
        <section className="section" style={{ marginTop: 20 }}>
          <h2 ref={heading} tabIndex={-1} style={{ outline: 'none' }}>Three charts that fit</h2>
          <p className="muted prose">For: {labelFor('goal', answers.goal)}</p>
          <div className="grid wide">
            {results.map((r, i) => {
              const target = r.chart.scenario ? { to: `/district/scenario/${r.chart.scenario}`, label: 'the scenario that uses it' } : refTarget(r.chart.ref);
              return (
                <article className="card" key={r.chart.id} style={i === 0 ? { borderColor: 'var(--accent)', borderWidth: 2 } : undefined}>
                  <div className="row"><span className="tag accent">{['Best fit', 'Second choice', 'Third choice'][i]}</span><span className="tag">Fit score {r.score}</span></div>
                  <h3 style={{ marginTop: 8 }}>{r.chart.name}</h3>
                  <p className="small">{r.chart.why}</p>
                  {r.reasons.length > 0 && <ul className="small">{r.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
                  {r.cautions.length > 0 && (
                    <p className="small" style={{ color: 'var(--serious)' }}><b>Watch for:</b> {r.cautions.join(' ')}</p>
                  )}
                  <Link to={target.to} className="btn primary small">See {target.label}</Link>
                </article>
              );
            })}
          </div>
          {results.length === 0 && <p className="muted">No chart in the catalog fits those answers. Try a different business question.</p>}
          <details className="disclose" style={{ marginTop: 16 }} open>
            <summary>Your answers</summary>
            <dl className="small" style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 2fr', gap: '4px 12px', maxWidth: 720 }}>
              {questions.map((q, i) => (
                <div key={q.id} style={{ display: 'contents' }}>
                  <dt className="muted">{q.text}</dt>
                  <dd style={{ margin: 0 }}>{labelFor(q.id, answers[q.id as keyof Answers])} <button type="button" className="btn small ghost" onClick={() => setStep(i)}>Change</button></dd>
                </div>
              ))}
            </dl>
          </details>
          <p className="small muted prose" style={{ marginTop: 12 }}>{wizard.method}</p>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => { setAnswers({}); setStep(0); }}>Start again</button>
            <Link to="/compare" className="btn">Compare two charts in the lab</Link>
          </div>
        </section>
      )}
    </>
  );
}

// --- Chart Crimes ------------------------------------------------------------------
export function Crimes() {
  const [progress, setProgress] = useState<Progress>(() => load());
  const [index, setIndex] = useState(() => {
    const saved = load();
    const unsolved = crimes.items.findIndex((c) => !saved.solved.includes(c.id));
    return unsolved < 0 ? 0 : unsolved;
  });
  const [picked, setPicked] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  const crime = crimes.items[index];
  const charts = useMemo(() => CRIME_CHARTS[crime.id](), [crime.id]);
  const answered = picked !== null;
  const correct = picked === crime.answer;
  const titles = earned(progress);

  useEffect(() => save(progress), [progress]);
  useEffect(() => {
    if (answered) feedback.current?.focus();
  }, [answered]);

  const answer = (choice: number) => {
    if (answered) return;
    setPicked(choice);
    setProgress(record(progress, crime.id, choice === crime.answer));
  };
  const go = (next: number) => {
    setIndex((next + crimes.items.length) % crimes.items.length);
    setPicked(null);
  };
  return (
    <>
      <PageHead kicker="Chart Crimes" title="Thirteen charts. Each one is lying a little." lede={crimes.intro} />
      <section aria-label="Your progress" className="card flat">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="small muted">Current title</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{currentTitle(progress)}</div>
          </div>
          <div className="small muted" style={{ maxWidth: 300 }}>Progress is stored in this browser only. Nothing is sent anywhere and no personal information is collected.</div>
        </div>
        <dl className="metrics">
          <div className="metric"><dt className="metric-label">Chart crimes solved</dt><dd className="metric-value" style={{ margin: 0 }}>{progress.solved.length} of {crimes.items.length}</dd></div>
          <div className="metric"><dt className="metric-label">Questions attempted</dt><dd className="metric-value" style={{ margin: 0 }}>{progress.attempts}</dd></div>
          <div className="metric"><dt className="metric-label">Correct answers</dt><dd className="metric-value" style={{ margin: 0 }}>{progress.attempts ? `${num(accuracy(progress), 0)}%` : '—'}</dd></div>
          <div className="metric"><dt className="metric-label">Current streak</dt><dd className="metric-value" style={{ margin: 0 }}>{progress.streak}</dd></div>
          <div className="metric"><dt className="metric-label">Personal best</dt><dd className="metric-value" style={{ margin: 0 }}>{progress.best}</dd></div>
        </dl>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
          {crimes.achievements.map((a) => {
            const has = titles.includes(a);
            return (
              <div className="badge" key={a.id} data-earned={has}>
                <span aria-hidden="true" style={{ fontSize: '1.2rem' }}>{has ? '★' : '☆'}</span>
                <span><b>{a.title}</b><br /><span className="small">{has ? 'Earned' : `Locked: ${a.description}`}</span></span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="case-title">
        <div className="row">
          <span className="tag id">Case {index + 1} of {crimes.items.length}</span>
          {crime.org === 'all' ? <span className="tag">All five organizations</span> : <OrgTag id={crime.org} />}
          <Synthetic />
          {progress.solved.includes(crime.id) && <span className="tag accent">✓ Solved</span>}
        </div>
        <h2 id="case-title" style={{ marginTop: 10 }}>{crime.title}</h2>
        <div className="two-col">
          <Frame title={`“${crime.claim}”`} subtitle="Deliberately misleading example. The chart is wrong on purpose." legend={charts.misleading.legend} name={`chart-crime-${crime.id}-misleading`} table={answered ? charts.misleading.table : undefined} downloads={false}>
            {charts.misleading.render}
          </Frame>
          <div>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 10 }}>{crime.question}</legend>
              <div className="options">
                {crime.options.map((option, i) => {
                  const state = !answered ? undefined : i === crime.answer ? 'correct' : i === picked ? 'wrong' : undefined;
                  return (
                    <button key={option} type="button" className="option" data-state={state} disabled={answered} onClick={() => answer(i)}>
                      <span aria-hidden="true" style={{ fontWeight: 800, minWidth: 18 }}>{state === 'correct' ? '✓' : state === 'wrong' ? '✕' : String.fromCharCode(65 + i)}</span>
                      <span>{option}{state === 'correct' && <span className="sr-only"> (correct answer)</span>}{state === 'wrong' && <span className="sr-only"> (your answer, incorrect)</span>}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {answered && (
              <div ref={feedback} tabIndex={-1} role="status" style={{ marginTop: 14, outline: 'none' }} className={`callout ${correct ? 'lesson' : 'warn'}`}>
                <span className="callout-label">{correct ? 'Correct' : 'Not quite'} · the offense: {crime.crime}</span>
                <p>{crime.explanation}</p>
              </div>
            )}
          </div>
        </div>
        {answered && (
          <div className="two-col" style={{ marginTop: 16 }}>
            <Frame title="The corrected chart" subtitle={crime.corrected} legend={charts.corrected.legend} table={charts.corrected.table} name={`chart-crime-${crime.id}-corrected`}>
              {charts.corrected.render}
            </Frame>
            <div className="stack">
              <Lesson label="Takeaway">{crime.takeaway}</Lesson>
              <div className="row">
                <button type="button" className="btn primary" onClick={() => go(index + 1)}>Next case →</button>
                {!correct && <button type="button" className="btn" onClick={() => setPicked(null)}>Try this one again</button>}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="files-title">
        <h2 id="files-title">Case files</h2>
        <div className="row" role="group" aria-label="Choose a case">
          {crimes.items.map((c, i) => (
            <button key={c.id} type="button" className="btn small" aria-pressed={i === index} style={i === index ? { borderColor: 'var(--accent)', background: 'var(--accent-wash)' } : undefined} onClick={() => go(i)}>
              {progress.solved.includes(c.id) ? '✓ ' : ''}{i + 1}. {c.title}
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 18 }}>
          {!confirmReset ? (
            <button type="button" className="btn ghost small" onClick={() => setConfirmReset(true)}>Reset my progress</button>
          ) : (
            <>
              <span className="small">Erase your progress and achievements in this browser?</span>
              <button type="button" className="btn small" onClick={() => { setProgress(empty()); setConfirmReset(false); go(0); }}>Yes, reset</button>
              <button type="button" className="btn small ghost" onClick={() => setConfirmReset(false)}>Keep it</button>
            </>
          )}
        </div>
      </section>
    </>
  );
}

// --- Data About Nothing ------------------------------------------------------------
const principles = [...new Set(insights.map((i) => i.principle))].sort();

export function Nothing() {
  const [seed, setSeed] = useState(1989);
  const [count, setCount] = useState(0);
  const [principle, setPrinciple] = useState('all');
  const [copied, setCopied] = useState(false);
  const pool = insights.filter((i) => principle === 'all' || i.principle === principle);
  // The same seed and the same number of clicks always give the same observation.
  const order = useMemo(() => {
    const rng = mulberry32(seed);
    const indexes = pool.map((_, i) => i);
    for (let i = indexes.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng.next() * (i + 1));
      [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
    }
    return indexes;
  }, [seed, principle]);  // eslint-disable-line react-hooks/exhaustive-deps
  const insight = pool[order[count % order.length]];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${insight.joke}\n\nThe real lesson (${insight.principle}): ${insight.takeaway}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <>
      <PageHead kicker="Data About Nothing" title="An insight generator for organizations that have none"
        lede="Every observation below is invented. Every lesson attached to it is real, and the two are kept in separate boxes so nobody confuses them." />
      <div className="controls">
        <button type="button" className="btn primary" onClick={() => setCount(count + 1)}>Generate another observation</button>
        <Select label="Analytical principle" value={principle} options={[{ value: 'all', label: 'Any principle' }, ...principles.map((p) => ({ value: p, label: p }))]} onChange={(p) => { setPrinciple(p); setCount(0); }} />
        <label className="field">
          <span>Seed</span>
          <input type="number" value={seed} min={1} max={99999} style={{ width: 110 }} onChange={(e) => { setSeed(Math.max(1, Math.round(Number(e.target.value) || 1))); setCount(0); }} />
        </label>
        <button type="button" className="btn" onClick={() => { setSeed(1989); setCount(0); setPrinciple('all'); }}>Reset</button>
      </div>
      <section aria-live="polite" aria-atomic="true" className="stack" style={{ maxWidth: 820 }}>
        <div className="row">
          <span className="tag id">Observation {(count % order.length) + 1} of {order.length}</span>
          <OrgTag id={insight.org} />
          <span className="tag accent">{insight.principle}</span>
        </div>
        <Joke label="The joke (fictional)">
          <span style={{ fontSize: '1.3rem', lineHeight: 1.4, display: 'block' }}>{insight.joke}</span>
        </Joke>
        <Lesson label={`The real lesson: ${insight.principle}`}>{insight.takeaway}</Lesson>
        <div className="row">
          <button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy the observation and its lesson'}</button>
          <span className="small muted">Seed {seed}, click {count + 1}: the same seed always gives the same sequence.</span>
        </div>
      </section>
      <section className="section">
        <h2>The principles behind the jokes</h2>
        <div className="row">
          {principles.map((p) => (
            <button key={p} type="button" className="btn small" aria-pressed={p === principle} onClick={() => { setPrinciple(p); setCount(0); }}>
              {p} ({insights.filter((i) => i.principle === p).length})
            </button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Want to see these mistakes as charts? Try <Link to="/crimes">Chart Crimes</Link>.
        </p>
      </section>
    </>
  );
}
