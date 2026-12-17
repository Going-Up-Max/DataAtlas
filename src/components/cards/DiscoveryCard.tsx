import { ArrowRight, Star } from 'lucide-react';
import type { Discovery } from '../../types';
import { Link, absoluteUrl } from '../../router';
import { useFavorites } from '../../hooks/useFavorites';
import { formatFull } from '../../engines/statistics/format';
import { AnimatedBarChart } from '../charts/AnimatedBarChart';
import { ShareButton } from '../common/ShareButton';
import { SourceLine } from '../common/SourceCitation';

/** The small visual that accompanies a discovery: bars for comparisons, a list for milestones. */
export function DiscoveryVisual({ d }: { d: Discovery }) {
  const v = d.visual;
  if (v.type === 'bars') {
    return (
      <AnimatedBarChart
        compact
        ariaLabel={`Comparison in ${v.unit}`}
        items={v.items.map((it) => ({
          id: it.label,
          label: it.label,
          value: it.value,
          display: formatFull(it.value, it.value < 10 ? 2 : it.value < 1000 ? 1 : 0),
          detail: `${formatFull(it.value, it.value < 10 ? 3 : 1)} ${v.unit}`,
        }))}
      />
    );
  }
  return (
    <ol className="space-y-2" aria-label="Milestones">
      {v.items.map((it) => (
        <li key={it.label} className="flex items-center justify-between gap-3 rounded-lg border border-line/15 bg-elev/50 px-3 py-2 text-sm">
          <span className="text-muted">{it.label}</span>
          <span className="font-semibold tabular-nums text-accent">{it.value}</span>
        </li>
      ))}
    </ol>
  );
}

interface Props {
  d: Discovery;
  /** 'feature' is the large layout, 'compact' omits the visual. */
  variant?: 'feature' | 'compact';
  headingLevel?: 'h2' | 'h3';
}

export function DiscoveryCard({ d, variant = 'feature', headingLevel = 'h3' }: Props) {
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(d.id);
  const Heading = headingLevel;

  return (
    <article className="glass flex h-full flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="eyebrow">{d.category}</span>
        <button
          type="button"
          onClick={() => toggle(d.id)}
          aria-pressed={fav}
          aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
          className={`btn-ghost !min-h-[40px] !px-3 ${fav ? '!border-warm/60 !text-warm' : ''}`}
        >
          <Star size={16} fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className="hidden sm:inline">{fav ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <Heading className="text-2xl font-bold leading-tight sm:text-[1.7rem]">{d.headline}</Heading>

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-4xl font-extrabold text-warm">{d.value}</span>
        <span className="text-sm text-muted">{d.valueLabel}</span>
      </div>

      <p className="leading-relaxed text-muted">{d.summary}</p>

      {variant === 'feature' && <DiscoveryVisual d={d} />}

      <div className="mt-auto space-y-3 pt-2">
        <SourceLine name={d.source.name} url={d.source.url} year={d.dataYear} />
        <div className="flex flex-wrap gap-2">
          <Link to={d.cta.to} className="btn-primary">
            {d.cta.label} <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to={`/discovery/${d.id}`} className="btn-ghost">
            Open page
          </Link>
          <ShareButton title={d.headline} text={d.summary} getUrl={() => absoluteUrl(`/discovery/${d.id}`)} />
        </div>
      </div>
    </article>
  );
}
