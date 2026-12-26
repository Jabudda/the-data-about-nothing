/** Small, accessible building blocks: controls, metric tiles, code blocks, icons. */
import { useState, type ReactNode } from 'react';
import { icons, orgById, type Org } from '../data/registry';
import { downloadText } from '../visualizations/core';

// --- Controls ----------------------------------------------------------------
export function Controls({ children, label = 'Chart controls' }: { children: ReactNode; label?: string }) {
  return (
    <div className="controls" role="group" aria-label={label}>
      {children}
    </div>
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  // NoInfer: the option type comes from `value`, so a union-typed state setter fits `onChange`.
  options: readonly (NoInfer<T> | { value: NoInfer<T>; label: string })[];
  // A property (not a method) so the type is inferred from `value`, not from the setter.
  onChange: (value: NoInfer<T>) => void;
}

export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

/** A row of buttons where exactly one is pressed. */
export function Segmented<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <div className="field">
      <span id={`seg-${label.replace(/\W+/g, '-')}`}>{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange(value: number): void;
}

export function Range({ label, value, min, max, step = 1, format = String, onChange }: RangeProps) {
  return (
    <label className="field">
      <span>
        {label}: <b style={{ color: 'var(--text)' }}>{format(value)}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange(checked: boolean): void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange(value: number): void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        style={{ width: 110 }}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, Math.round(next))));
        }}
      />
    </label>
  );
}

// --- Metrics -----------------------------------------------------------------
export interface MetricItem {
  label: string;
  value: string;
  note?: string;
}

export function Metrics({ items }: { items: MetricItem[] }) {
  return (
    <dl className="metrics" aria-label="Key metrics">
      {items.map((item) => (
        <div className="metric" key={item.label}>
          <dt className="metric-label">{item.label}</dt>
          <dd className="metric-value" style={{ margin: 0 }}>
            {item.value}
          </dd>
          {item.note && <div className="metric-note">{item.note}</div>}
        </div>
      ))}
    </dl>
  );
}

// --- Callouts ----------------------------------------------------------------
export function Joke({ children, label = 'The joke' }: { children: ReactNode; label?: string }) {
  return (
    <aside className="callout joke">
      <span className="callout-label">{label}</span>
      <p>{children}</p>
    </aside>
  );
}

export function Lesson({ children, label = 'The real lesson' }: { children: ReactNode; label?: string }) {
  return (
    <aside className="callout lesson">
      <span className="callout-label">{label}</span>
      <p>{children}</p>
    </aside>
  );
}

// --- Code --------------------------------------------------------------------
const KEYWORDS = /\b(def|class|return|import|from|as|for|in|if|else|elif|while|with|lambda|not|and|or|None|True|False|try|except|raise|global|nonlocal|pass|yield|is)\b/g;

/** Enough Python highlighting to be readable: comments, strings, keywords, numbers. */
function highlight(source: string): string {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pattern = /("""[\s\S]*?"""|'''[\s\S]*?'''|#[^\n]*|f?"(?:\\.|[^"\\\n])*"|f?'(?:\\.|[^'\\\n])*')/g;
  let out = '';
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    out += plain(source.slice(last, match.index));
    const token = match[0];
    out += `<span class="${token.startsWith('#') ? 'tok-c' : token.startsWith('"""') || token.startsWith("'''") ? 'tok-c' : 'tok-s'}">${escape(token)}</span>`;
    last = match.index! + token.length;
  }
  return out + plain(source.slice(last));

  function plain(text: string) {
    return escape(text)
      .replace(KEYWORDS, '<span class="tok-k">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-n">$1</span>');
  }
}

export function CodeBlock({ code, filename, language = 'python' }: { code: string; filename: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement('textarea');
      area.value = code;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="code">
      <div className="code-bar">
        <span>{filename}</span>
        <span className="spacer" />
        <button type="button" className="btn small" onClick={copy} aria-live="polite">
          {copied ? 'Copied' : 'Copy code'}
        </button>
        <button type="button" className="btn small" onClick={() => downloadText(code, filename.split('/').pop() ?? 'code.py', 'text/x-python')}>
          Download
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${language} source: ${filename}`}>
        <code dangerouslySetInnerHTML={{ __html: language === 'python' ? highlight(code) : code.replace(/&/g, '&amp;').replace(/</g, '&lt;') }} />
      </pre>
    </div>
  );
}

// --- Icons and organization marks ---------------------------------------------
export function Icon({ name, size = 22, strokeWidth, title }: { name: string; size?: number; strokeWidth?: number; title?: string }) {
  const icon = icons.icons[name];
  if (!icon) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${icons.grid} ${icons.grid}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? icons.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ flex: 'none' }}
    >
      {icon.paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

const ORG_ICON: Record<string, string> = {
  'latte-larry': 'clipboard',
  'mocha-joe': 'cup',
  'chemical-bank': 'columns',
  'vandelay-industries': 'crate',
  'kra-america': 'bulb',
};
const ORG_COLOR: Record<string, string> = {
  gold: 'var(--gold)',
  emerald: 'var(--series-1)',
  blue: 'var(--series-2)',
  violet: 'var(--series-5)',
  coral: 'var(--series-6)',
};

export const orgColor = (org: Org | undefined) => (org ? ORG_COLOR[org.color] : 'var(--text-2)');
export const orgIcon = (id: string) => ORG_ICON[id] ?? 'target';

/** The original logo mark for a fictional organization. */
export function OrgMark({ id, size = 44 }: { id: string; size?: number }) {
  const org = orgById(id);
  return (
    <span className="org-mark" style={{ color: orgColor(org), width: size, height: size }} aria-hidden="true">
      <Icon name={orgIcon(id)} size={size * 0.6} />
    </span>
  );
}

export function OrgTag({ id }: { id: string }) {
  const org = orgById(id);
  if (!org) return <span className="tag">All organizations</span>;
  return (
    <span className="tag" style={{ color: orgColor(org), borderColor: 'currentColor' }}>
      <Icon name={orgIcon(id)} size={13} />
      <span style={{ color: 'var(--text)' }}>{org.name}</span>
    </span>
  );
}

export function Synthetic() {
  return <span className="tag">Synthetic data</span>;
}
