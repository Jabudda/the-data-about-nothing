/** Number formatting used by every chart and table. */
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export const int = (value: number) => whole.format(value);

export const fixed = (value: number, digits = 1) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

/** Up to `digits` decimals, without trailing zeros. */
export const num = (value: number, digits = 1) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);

export const pct = (value: number, digits = 0) => `${fixed(value, digits)}%`;

export const usd = (value: number, digits = 0) => `$${fixed(value, digits)}`;

export function compact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${num(value / 1_000_000, 1)}M`;
  if (abs >= 10_000) return `${num(value / 1_000, 0)}K`;
  if (abs >= 1_000) return `${num(value / 1_000, 1)}K`;
  return num(value, 1);
}

/** Format a value with a KPI unit such as "%", "$", "min" or "count". */
export function withUnit(value: number, unit: string, decimals = 0): string {
  const text = decimals ? fixed(value, decimals) : int(value);
  if (unit === '%') return `${text}%`;
  if (unit === '$') return `$${text}`;
  if (unit === '$K') return `$${text}K`;
  if (unit === 'count') return text;
  return `${text} ${unit}`;
}

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const mean = (values: number[]) => (values.length ? sum(values) / values.length : 0);

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * q;
  const low = Math.floor(position);
  const high = Math.ceil(position);
  return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
}

export function correlation(x: number[], y: number[]): number {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < x.length; i += 1) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

/** Least-squares line: returns [slope, intercept]. */
export function fitLine(x: number[], y: number[]): [number, number] {
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < x.length; i += 1) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const slope = sxx ? sxy / sxx : 0;
  return [slope, my - slope * mx];
}

/** Correlation of x and y after removing the linear effect of z from both. */
export function partialCorrelation(x: number[], y: number[], z: number[]): number {
  const residuals = (v: number[]) => {
    const [slope, intercept] = fitLine(z, v);
    return v.map((value, i) => value - (slope * z[i] + intercept));
  };
  return correlation(residuals(x), residuals(y));
}
