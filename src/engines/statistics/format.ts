/** Number formatting helpers. Pure functions with no dependencies, so they can be unit-tested directly. */

const COMPACT: [number, string][] = [
  [1e15, 'quadrillion'],
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
];

/** 1,234,567 → "1,234,567". Rounds to the given digits. */
export function formatFull(n: number, maxFractionDigits = 0): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { maximumFractionDigits: maxFractionDigits });
}

/** Significant-digit rounding that never uses exponent notation for ordinary values. */
export function roundSig(n: number, sig = 3): number {
  if (n === 0 || !Number.isFinite(n)) return n;
  const p = Math.pow(10, sig - Math.ceil(Math.log10(Math.abs(n))));
  return Math.round(n * p) / p;
}

/** 1_428_600_000 → "1.43B". 8849 → "8.85K". 18.4 → "18.4". */
export function formatCompact(n: number, sig = 3): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  const units: [number, string][] = [
    [1e15, 'Q'],
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (const [limit, suffix] of units) {
    if (abs >= limit) return `${trimZeros(roundSig(n / limit, sig))}${suffix}`;
  }
  if (abs >= 100) return formatFull(Math.round(n));
  if (abs >= 1) return trimZeros(roundSig(n, sig));
  if (abs === 0) return '0';
  return trimZeros(roundSig(n, 2));
}

function trimZeros(n: number): string {
  return String(n);
}

/** Plain-language scale: 3.4e9 → "3.4 billion". */
export function formatWords(n: number, sig = 3): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  for (const [limit, word] of COMPACT) {
    if (abs >= limit) return `${trimZeros(roundSig(n / limit, sig))} ${word}`;
  }
  return formatFull(n, abs < 10 ? 2 : 0);
}

export function formatPercent(n: number, fractionDigits = 0): string {
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('en-US', { maximumFractionDigits: fractionDigits })}%`;
}

/** 1.5 → "1.5×", 1234 → "1,234×". */
export function formatRatio(r: number): string {
  if (!Number.isFinite(r)) return '—';
  if (r >= 100) return `${formatFull(Math.round(r))}×`;
  if (r >= 10) return `${roundSig(r, 3)}×`;
  return `${roundSig(r, 2)}×`;
}

/** Human duration from seconds, e.g. 31.7 years. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const YEAR = 31_556_952; // 365.2425 days
  const table: [number, string][] = [
    [YEAR, 'years'],
    [86400, 'days'],
    [3600, 'hours'],
    [60, 'minutes'],
    [1, 'seconds'],
  ];
  for (const [size, name] of table) {
    if (seconds >= size) {
      const v = seconds / size;
      const singular = name.endsWith('s') ? name.slice(0, -1) : name;
      if (name === 'years' && v >= 1e6) return `${formatWords(v)} years`;
      const shown = v >= 100 ? formatFull(Math.round(v)) : String(roundSig(v, 3));
      return `${shown} ${shown === '1' ? singular : name}`;
    }
  }
  return `${roundSig(seconds, 2)} seconds`;
}
