import { ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { DatasetMeta } from '../../types';

export function StatusBadge({ meta }: { meta: Pick<DatasetMeta, 'status' | 'lastVerified'> }) {
  const verified = meta.status === 'verified';
  const Icon = verified ? ShieldCheck : ShieldAlert;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        verified ? 'border-accent/50 text-accent' : 'border-warm/50 text-warm'
      }`}
      title={
        verified
          ? `Checked against the source on ${meta.lastVerified}`
          : 'Values were transcribed and rounded but have not yet been checked line by line against the source. Verify before relying on them.'
      }
    >
      <Icon size={12} aria-hidden="true" />
      {verified ? 'Verified' : 'Provisional'}
    </span>
  );
}

/** Source, data year, licence and verification status for one or more datasets. */
export function SourceCitation({ datasets, className = '' }: { datasets: DatasetMeta[]; className?: string }) {
  if (datasets.length === 0) return null;
  return (
    <details className={`group text-xs text-muted ${className}`}>
      <summary className="cursor-pointer select-none list-none py-1 hover:text-accent">
        <span className="underline decoration-dotted underline-offset-4">
          Sources &amp; data year: {datasets.map((d) => `${d.sourceName.split(' (')[0]}, ${d.dataYear}`).join(' · ')}
        </span>
      </summary>
      <ul className="mt-2 space-y-3 border-l border-line/20 pl-3">
        {datasets.map((d) => (
          <li key={d.id}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{d.name}</span>
              <StatusBadge meta={d} />
            </div>
            <div>
              <a className="inline-flex items-center gap-1 text-accent underline underline-offset-2" href={d.sourceUrl} target="_blank" rel="noopener noreferrer">
                {d.sourceName}
                <ExternalLink size={11} aria-hidden="true" />
              </a>{' '}
              · data year {d.dataYear} · unit: {d.unit}
            </div>
            <div>Licence: {d.license}</div>
            <div className="mt-1">Method: {d.methodology}</div>
            <div>Missing values: {d.missingValueHandling}</div>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** One-line citation for a source that is not a full dataset (e.g. a discovery). */
export function SourceLine({ name, url, year }: { name: string; url: string; year?: number | string }) {
  return (
    <p className="text-xs text-muted">
      Source:{' '}
      <a className="inline-flex items-center gap-1 text-accent underline underline-offset-2" href={url} target="_blank" rel="noopener noreferrer">
        {name}
        <ExternalLink size={11} aria-hidden="true" />
      </a>
      {year ? ` · ${year}` : ''}
    </p>
  );
}
