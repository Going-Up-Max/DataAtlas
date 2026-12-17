import { useState } from 'react';
import { curveLinearClosed, lineRadial } from 'd3-shape';

export interface RadarSeriesView {
  id: string;
  name: string;
  color: string;
  /** 0–100 per axis; null = no data on that axis (drawn at the centre with a hollow marker). */
  values: (number | null)[];
}

interface Props {
  axes: string[];
  series: RadarSeriesView[];
  ariaLabel: string;
}

const SIZE = 360;
const R = 128;
const CX = SIZE / 2;
const CY = SIZE / 2;

/** Radar chart with a legend that doubles as keyboard-accessible highlight buttons. */
export function RadarChart({ axes, series, ariaLabel }: Props) {
  const [focus, setFocus] = useState<string | null>(null);
  const n = axes.length;
  if (n < 3) return null;

  const angle = (i: number) => (i / n) * Math.PI * 2;
  const point = (i: number, r: number) => [CX + Math.sin(angle(i)) * r, CY - Math.cos(angle(i)) * r] as const;
  const path = lineRadial<number>()
    .angle((_, i) => angle(i))
    .radius((d) => d)
    .curve(curveLinearClosed);

  return (
    <figure className="flex flex-col items-center gap-4">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={ariaLabel} className="h-auto w-full max-w-[420px]">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon
            key={f}
            points={axes.map((_, i) => point(i, R * f).join(',')).join(' ')}
            fill="none"
            stroke="rgb(var(--c-line) / 0.18)"
            strokeWidth={1}
          />
        ))}
        {axes.map((a, i) => {
          const [x, y] = point(i, R);
          const [lx, ly] = point(i, R + 22);
          return (
            <g key={a}>
              <line x1={CX} y1={CY} x2={x} y2={y} stroke="rgb(var(--c-line) / 0.18)" />
              <text x={lx} y={ly} textAnchor={lx < CX - 4 ? 'end' : lx > CX + 4 ? 'start' : 'middle'} dominantBaseline="middle" fontSize="11" fill="rgb(var(--c-muted))">
                {a}
              </text>
            </g>
          );
        })}
        <g transform={`translate(${CX},${CY})`}>
          {series.map((s) => {
            const dim = focus != null && focus !== s.id;
            const radii = s.values.map((v) => ((v ?? 0) / 100) * R);
            return (
              <g key={s.id} opacity={dim ? 0.15 : 1} style={{ transition: 'opacity 200ms' }}>
                <path d={path(radii) ?? ''} fill={s.color} fillOpacity={0.16} stroke={s.color} strokeWidth={2} />
                {s.values.map((v, i) => {
                  const [x, y] = [Math.sin(angle(i)) * radii[i], -Math.cos(angle(i)) * radii[i]];
                  return v == null ? (
                    <circle key={i} cx={x} cy={y} r={3.5} fill="none" stroke={s.color} strokeWidth={1.5} />
                  ) : (
                    <circle key={i} cx={x} cy={y} r={3.5} fill={s.color}>
                      <title>{`${s.name} · ${axes[i]}: ${Math.round(v)}th percentile`}</title>
                    </circle>
                  );
                })}
              </g>
            );
          })}
        </g>
      </svg>

      <figcaption className="flex flex-wrap justify-center gap-2">
        {series.map((s) => (
          <button
            key={s.id}
            type="button"
            className="chip"
            aria-pressed={focus === s.id}
            onClick={() => setFocus((f) => (f === s.id ? null : s.id))}
            onMouseEnter={() => setFocus(s.id)}
            onMouseLeave={() => setFocus(null)}
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} aria-hidden="true" />
            {s.name}
          </button>
        ))}
      </figcaption>
    </figure>
  );
}
