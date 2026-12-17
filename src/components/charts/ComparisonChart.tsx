import { useEffect, useState } from 'react';

export interface PairItem {
  id: string;
  label: string;
  original: number;
  modified: number;
  displayOriginal: string;
  displayModified: string;
}

interface Props {
  items: PairItem[];
  ariaLabel: string;
  originalLabel?: string;
  modifiedLabel?: string;
  scale?: 'linear' | 'log';
}

function pct(v: number, max: number, scale: 'linear' | 'log'): number {
  if (max <= 0 || v <= 0) return 0.8;
  const raw = scale === 'log' ? Math.log10(1 + v) / Math.log10(1 + max) : v / max;
  return Math.max(0.8, Math.min(100, raw * 100));
}

/** Paired bars: the original value (muted) and the modified value (accent) on a shared scale. */
export function ComparisonChart({ items, ariaLabel, originalLabel = 'Today', modifiedLabel = 'After', scale = 'linear' }: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const max = items.reduce((m, i) => Math.max(m, i.original, i.modified), 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm" style={{ background: 'rgb(var(--c-muted) / 0.6)' }} /> {originalLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-accent" /> {modifiedLabel}
        </span>
      </div>
      <ul role="list" aria-label={ariaLabel} className="space-y-3">
        {items.map((it) => (
          <li key={it.id} title={`${it.label}: ${originalLabel} ${it.displayOriginal}, ${modifiedLabel} ${it.displayModified}`}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{it.label}</span>
              <span className="tabular-nums text-muted">
                {it.displayOriginal} → <strong className="text-accent">{it.displayModified}</strong>
              </span>
            </div>
            <div className="space-y-1" aria-hidden="true">
              <div className="h-2.5 overflow-hidden rounded bg-line/10">
                <div className="bar-fill h-full rounded" style={{ width: ready ? `${pct(it.original, max, scale)}%` : '0%', background: 'rgb(var(--c-muted) / 0.6)' }} />
              </div>
              <div className="h-2.5 overflow-hidden rounded bg-line/10">
                <div className="bar-fill h-full rounded bg-accent" style={{ width: ready ? `${pct(it.modified, max, scale)}%` : '0%' }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
