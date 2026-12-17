import { useEffect, useState } from 'react';

/** Series colours: distinguishable on both themes and for most colour-vision types. */
export const SERIES_COLORS = ['#22d3ee', '#ff9f2e', '#a78bfa', '#34d399', '#f472b6'];

export interface BarItem {
  id: string;
  label: string;
  /** null = no data; rendered as an explicit "No data" row, never as zero. */
  value: number | null;
  /** Text shown at the end of the bar. */
  display: string;
  /** Longer text for the tooltip and screen readers. */
  detail?: string;
  color?: string;
  sublabel?: string;
}

interface Props {
  items: BarItem[];
  ariaLabel: string;
  scale?: 'linear' | 'log';
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Row height class; defaults to a comfortable touch size. */
  compact?: boolean;
}

function widthPct(v: number, max: number, scale: 'linear' | 'log'): number {
  if (max <= 0) return 0;
  const raw = scale === 'log' ? Math.log10(1 + v) / Math.log10(1 + max) : v / max;
  return Math.max(0.8, Math.min(100, raw * 100));
}

/** Horizontal animated bar chart. Keyboard accessible when `onSelect` is given. */
export function AnimatedBarChart({ items, ariaLabel, scale = 'linear', selectedId, onSelect, compact }: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const max = items.reduce((m, i) => (i.value != null && i.value > m ? i.value : m), 0);

  return (
    <ul role="list" aria-label={ariaLabel} className="space-y-2">
      {items.map((it, idx) => {
        const color = it.color ?? SERIES_COLORS[idx % SERIES_COLORS.length];
        const selected = selectedId === it.id;
        const body = (
          <>
            <span className="w-28 shrink-0 truncate text-left text-sm font-medium sm:w-36" title={it.label}>
              {it.label}
              {it.sublabel && <span className="block truncate text-[11px] font-normal text-muted">{it.sublabel}</span>}
            </span>
            <span className={`relative flex-1 overflow-hidden rounded-md bg-line/10 ${compact ? 'h-5' : 'h-7'}`} aria-hidden="true">
              {it.value == null ? (
                <span className="absolute inset-0 opacity-60" style={{ background: 'repeating-linear-gradient(135deg, transparent 0 6px, rgb(var(--c-line) / 0.15) 6px 8px)' }} />
              ) : (
                <span
                  className="bar-fill absolute inset-y-0 left-0 rounded-md"
                  style={{ width: ready ? `${widthPct(it.value, max, scale)}%` : '0%', background: color, opacity: selectedId && !selected ? 0.55 : 1 }}
                />
              )}
            </span>
            <span className={`w-20 shrink-0 text-right text-sm tabular-nums sm:w-24 ${it.value == null ? 'text-muted' : 'font-semibold'}`}>{it.value == null ? 'No data' : it.display}</span>
          </>
        );
        const label = `${it.label}: ${it.value == null ? 'no data' : it.detail ?? it.display}`;
        return (
          <li key={it.id}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(it.id)}
                aria-pressed={selected}
                aria-label={label}
                title={it.detail ?? it.display}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-accent/10 ${selected ? 'bg-accent/10' : ''}`}
              >
                {body}
              </button>
            ) : (
              <div className="flex items-center gap-3 px-2 py-1" title={it.detail ?? it.display} aria-label={label} role="group">
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
