import type { ReactNode } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { Link } from '../../router';
import type { ModuleDef } from '../../data/modules';

/** Hand-built SVG previews, one per module. They are illustrations, not data. */
const stroke = 'rgb(var(--c-accent))';
const warm = 'rgb(var(--c-warm))';
const faint = 'rgb(var(--c-line) / 0.35)';

const previews: Record<string, ReactNode> = {
  compare: (
    <>
      <rect x="14" y="14" width="70" height="9" rx="4" fill={stroke} />
      <rect x="14" y="30" width="52" height="9" rx="4" fill={warm} />
      <rect x="14" y="46" width="28" height="9" rx="4" fill={stroke} opacity="0.55" />
      <circle cx="116" cy="38" r="22" fill="none" stroke={faint} />
      <polygon points="116,22 133,34 128,54 104,54 99,34" fill={stroke} fillOpacity="0.2" stroke={stroke} />
    </>
  ),
  'what-if': (
    <>
      <line x1="14" y1="22" x2="130" y2="22" stroke={faint} strokeWidth="3" strokeLinecap="round" />
      <circle cx="92" cy="22" r="6" fill={stroke} />
      <line x1="14" y1="40" x2="130" y2="40" stroke={faint} strokeWidth="3" strokeLinecap="round" />
      <circle cx="46" cy="40" r="6" fill={warm} />
      <path d="M14 58h30l14-10 14 6 14-8 14 6 30-2" fill="none" stroke={stroke} strokeWidth="2" />
    </>
  ),
  'world-pulse': (
    <>
      <circle cx="72" cy="36" r="26" fill="none" stroke={faint} />
      <ellipse cx="72" cy="36" rx="11" ry="26" fill="none" stroke={faint} />
      <line x1="46" y1="36" x2="98" y2="36" stroke={faint} />
      <circle cx="84" cy="26" r="3.5" fill={warm} />
      <circle cx="62" cy="44" r="3.5" fill={stroke} />
      <circle cx="90" cy="46" r="2.5" fill={stroke} />
    </>
  ),
  'time-machine': (
    <>
      <path d="M12 56 C40 54 60 50 80 38 S120 12 134 10" fill="none" stroke={stroke} strokeWidth="2.5" />
      <line x1="12" y1="62" x2="134" y2="62" stroke={faint} />
      <circle cx="84" cy="36" r="5" fill={warm} />
      <line x1="84" y1="36" x2="84" y2="62" stroke={warm} strokeDasharray="3 3" />
    </>
  ),
  'big-numbers': (
    <>
      {Array.from({ length: 5 }).flatMap((_, r) =>
        Array.from({ length: 14 }).map((__, c) => (
          <circle key={`${r}-${c}`} cx={16 + c * 8.6} cy={14 + r * 11} r="2.6" fill={r * 14 + c < 42 ? stroke : faint} />
        )),
      )}
    </>
  ),
  records: (
    <>
      <path d="M14 58 L46 24 L62 42 L84 14 L112 58 Z" fill={stroke} fillOpacity="0.18" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="84" cy="14" r="4" fill={warm} />
      <line x1="10" y1="62" x2="134" y2="62" stroke={faint} />
    </>
  ),
  'human-story': (
    <>
      {[20, 38, 56, 74, 92, 110].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={26 - i * 1.5} r="4.5" fill={i % 2 ? warm : stroke} />
          <rect x={x - 4} y={32 - i * 1.5} width="8" height={26 + i * 1.5} rx="3" fill={i % 2 ? warm : stroke} opacity="0.7" />
        </g>
      ))}
    </>
  ),
  'earth-space': (
    <>
      <circle cx="40" cy="38" r="14" fill={stroke} fillOpacity="0.25" stroke={stroke} />
      <circle cx="78" cy="38" r="8" fill={warm} fillOpacity="0.3" stroke={warm} />
      <circle cx="104" cy="38" r="20" fill="none" stroke={faint} />
      <circle cx="104" cy="38" r="12" fill={stroke} fillOpacity="0.15" stroke={stroke} />
    </>
  ),
  'data-stories': (
    <>
      <path d="M72 14 C56 8 34 10 18 16 V58 C34 52 56 52 72 58 C88 52 110 52 126 58 V16 C110 10 88 8 72 14 Z" fill="none" stroke={stroke} strokeWidth="2" />
      <line x1="72" y1="14" x2="72" y2="58" stroke={stroke} />
      <line x1="28" y1="28" x2="60" y2="26" stroke={faint} strokeWidth="2" />
      <line x1="28" y1="38" x2="56" y2="36" stroke={faint} strokeWidth="2" />
      <polyline points="84,46 96,36 106,42 118,28" fill="none" stroke={warm} strokeWidth="2" />
    </>
  ),
};

export function WorldCard({ m }: { m: ModuleDef }) {
  const live = m.status === 'live';
  return (
    <Link
      to={m.path}
      className="group glass relative flex h-full flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-accent/50"
      aria-label={`${m.title}: ${live ? m.tagline : 'not built yet, see what is planned'}`}
    >
      <svg viewBox="0 0 144 72" className="h-24 w-full bg-elev/60" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        {previews[m.id]}
      </svg>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-tight">{m.title}</h3>
          <ArrowRight size={16} className="mt-0.5 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </div>
        <p className="text-xs text-muted">{m.tagline}</p>
        {!live && (
          <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full border border-warm/40 px-2 py-0.5 text-[10px] font-semibold text-warm">
            <Clock size={10} aria-hidden="true" /> Not built yet
          </span>
        )}
      </div>
    </Link>
  );
}
