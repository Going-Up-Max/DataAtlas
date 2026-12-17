import { useEffect, useMemo, useState } from 'react';
import { absoluteUrl, useQueryState } from '../../router';
import { comparisons, isUnitId, parseNumber, secondsLadder, units, type UnitId } from '../../engines/visualization/numberEngine';
import { formatFull, formatWords } from '../../engines/statistics/format';
import { PageHeader } from '../../components/common/PageHeader';
import { ShareButton } from '../../components/common/ShareButton';
import { NumberVisualizer } from '../../components/charts/NumberVisualizer';
import { AnimatedBarChart } from '../../components/charts/AnimatedBarChart';
import { worldMeta } from '../../data';
import { SourceCitation } from '../../components/common/SourceCitation';

const PRESETS: { label: string; n: number; u: UnitId }[] = [
  { label: '1 thousand', n: 1e3, u: 'count' },
  { label: '1 million', n: 1e6, u: 'count' },
  { label: '1 billion', n: 1e9, u: 'count' },
  { label: '1 trillion', n: 1e12, u: 'count' },
  { label: 'World population', n: 8.0453e9, u: 'count' },
  { label: 'Earth to Moon (km)', n: 384400, u: 'km' },
  { label: 'Earth to Sun (km)', n: 149597870.7, u: 'km' },
  { label: 'Texas (km²)', n: 695662, u: 'km2' },
];

const DEFAULT_N = 1e9;

export default function BigNumbers() {
  const [params, setParams] = useQueryState();
  const nParam = params.get('n');
  const parsedFromUrl = nParam ? parseNumber(nParam) : null;
  const n = parsedFromUrl ?? DEFAULT_N;
  const uParam = params.get('u');
  const unit: UnitId = isUnitId(uParam) ? uParam : 'count';
  const unitDef = units.find((u) => u.id === unit)!;

  const [text, setText] = useState(() => (nParam ? nParam : formatFull(DEFAULT_N)));
  const [error, setError] = useState<string | null>(null);

  // Keep the input in step when the URL changes from outside (a preset, a search result, the back button).
  useEffect(() => {
    if (parsedFromUrl != null && parseNumber(text) !== parsedFromUrl) setText(formatFull(parsedFromUrl, parsedFromUrl < 1000 ? 6 : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nParam]);

  const onText = (v: string) => {
    setText(v);
    if (v.trim() === '') return setError('Type a number, for example 1,000,000 or 2.5 billion.');
    const parsed = parseNumber(v);
    if (parsed == null) return setError('That is not a positive number I can read. Try 1,000,000, 2.5 billion, 1e12 or "one trillion".');
    setError(null);
    setParams({ n: String(parsed) });
  };

  const comps = useMemo(() => comparisons(n, unit), [n, unit]);
  const ladder = secondsLadder();

  return (
    <>
      <PageHeader
        eyebrow="Module 5 · Big Numbers Lab"
        title="What does a billion actually look like?"
        actions={<ShareButton mode="copy" title="DataAtlas Big Numbers Lab" text={`${formatWords(n)} ${unitDef.noun}`} getUrl={() => absoluteUrl(`/big-numbers?n=${n}&u=${unit}`)} label="Copy link to this number" />}
      >
        Type any positive number and turn it into dots, durations, distances and storage sizes. The grid always has 10,000 dots, so a billion is drawn the same way as a thousand: with each dot standing for more.
      </PageHeader>

      <div className="container-x space-y-8">
        <section aria-labelledby="input-title" className="glass p-5 sm:p-6">
          <h2 id="input-title" className="sr-only">
            Enter a number
          </h2>
          <div className="grid gap-4 md:grid-cols-[1fr_260px]">
            <div>
              <label htmlFor="num-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                Your number
              </label>
              <input
                id="num-input"
                inputMode="text"
                value={text}
                onChange={(e) => onText(e.target.value)}
                aria-invalid={error != null}
                aria-describedby="num-help"
                className="min-h-[48px] w-full rounded-xl border border-line/25 bg-elev/70 px-4 text-lg font-semibold tabular-nums focus:border-accent"
                autoComplete="off"
              />
              <p id="num-help" role={error ? 'alert' : undefined} className={`mt-1 text-xs ${error ? 'text-warm' : 'text-muted'}`}>
                {error ?? 'Accepts 1,000,000 · 2.5 billion · one trillion · 3m · 1e12'}
              </p>
            </div>
            <div>
              <label htmlFor="unit-select" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                What is it counting?
              </label>
              <select id="unit-select" value={unit} onChange={(e) => setParams({ u: e.target.value })} className="min-h-[48px] w-full rounded-xl border border-line/25 bg-elev px-3 text-sm">
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Examples</span>
            {PRESETS.map((p) => (
              <button key={p.label} type="button" className="chip" onClick={() => {
                setError(null);
                setText(formatFull(p.n, p.n < 1000 ? 6 : 0));
                setParams({ n: String(p.n), u: p.u });
              }}>
                {p.label}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="vis-title" className="grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div>
            <h2 id="vis-title" className="mb-1 text-2xl font-bold">
              {formatWords(n)} <span className="text-muted">{unitDef.noun}</span>
            </h2>
            <p className="mb-4 text-sm text-muted">{formatFull(n, n < 100 ? 4 : 0)} exactly as entered, drawn on a 100 × 100 grid.</p>
            <NumberVisualizer n={n} noun={unitDef.noun} />
          </div>

          <div>
            <h2 className="mb-3 text-2xl font-bold">What that equals</h2>
            <ul className="space-y-3" role="list">
              {comps.map((c) => (
                <li key={c.label} className="glass-flat p-4">
                  <div className="text-xs uppercase tracking-wider text-muted">{c.label}</div>
                  <div className="mt-0.5 font-display text-2xl font-extrabold text-accent">{c.value}</div>
                  {c.detail && <div className="mt-1 text-xs text-muted">{c.detail}</div>}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Comparisons use the constants shown beside each one. They are rounded and are for scale, not precision.</p>
            <div className="mt-2">
              <SourceCitation datasets={[worldMeta]} />
            </div>
          </div>
        </section>

        <section aria-labelledby="ladder-title" className="glass p-5 sm:p-6">
          <h2 id="ladder-title" className="text-2xl font-bold">
            Million vs billion vs trillion
          </h2>
          <p className="mb-5 max-w-2xl text-sm text-muted">Imagine counting one number every second without stopping. The bars use a log scale, because on a true scale a million would be invisible next to a trillion.</p>
          <ul className="mb-6 grid gap-3 md:grid-cols-3" role="list">
            {ladder.map((l) => (
              <li key={l.name} className="rounded-xl border border-line/15 bg-elev/50 p-4">
                <div className="text-sm text-muted">{l.name} seconds</div>
                <div className="font-display text-2xl font-extrabold text-warm">{l.duration}</div>
              </li>
            ))}
          </ul>
          <AnimatedBarChart
            scale="log"
            ariaLabel="Million, billion and trillion on a log scale"
            items={ladder.map((l) => ({ id: l.name, label: l.name, value: l.n, display: formatWords(l.n), detail: `${formatFull(l.n)} (${l.duration} at one per second)` }))}
          />
          <p className="mt-4 text-sm text-muted">
            Your number is <strong className="text-ink">{formatFull(n / 1e6, n / 1e6 < 10 ? 3 : 0)}</strong> million, <strong className="text-ink">{formatFull(n / 1e9, n / 1e9 < 10 ? 4 : 0)}</strong> billion and <strong className="text-ink">{formatFull(n / 1e12, n / 1e12 < 10 ? 6 : 0)}</strong> trillion.
          </p>
        </section>
      </div>
    </>
  );
}
