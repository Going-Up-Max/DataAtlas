import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { absoluteUrl, useQueryState } from '../../router';
import { countries, getCountry, getMetric, formatMetric, formatMetricLong, isMetricKey, metricSources, metrics, metricValue, type Country } from '../../engines/comparison/metrics';
import { compareCountries, describeDifference, difference, radarData } from '../../engines/comparison/compare';
import { formatRatio } from '../../engines/statistics/format';
import type { MetricKey } from '../../types';
import { PageHeader } from '../../components/common/PageHeader';
import { ShareButton } from '../../components/common/ShareButton';
import { SourceCitation } from '../../components/common/SourceCitation';
import { EmptyState, UnavailableState } from '../../components/common/States';
import { AnimatedBarChart, SERIES_COLORS } from '../../components/charts/AnimatedBarChart';
import { RadarChart } from '../../components/charts/RadarChart';
import { CountryPicker } from '../../components/search/CountryPicker';

const MAX = 5;
const PRESETS: { label: string; ids: string[]; metric: MetricKey }[] = [
  { label: 'India vs China', ids: ['in', 'cn'], metric: 'population' },
  { label: 'Monaco vs Mongolia', ids: ['mc', 'mn'], metric: 'density' },
  { label: 'USA vs Japan vs Germany', ids: ['us', 'jp', 'de'], metric: 'gdp' },
  { label: 'Five big countries', ids: ['ru', 'ca', 'cn', 'us', 'br'], metric: 'area' },
];

function parseIds(raw: string | null): string[] {
  if (raw == null) return ['in', 'cn'];
  const out: string[] = [];
  for (const id of raw.split(',')) if (getCountry(id) && !out.includes(id)) out.push(id);
  return out.slice(0, MAX);
}

export default function WorldCompare() {
  const [params, setParams] = useQueryState();
  const ids = useMemo(() => parseIds(params.get('c')), [params]);
  const mParam = params.get('m');
  const metric: MetricKey = isMetricKey(mParam) ? mParam : 'population';
  const [logScale, setLogScale] = useState(false);

  const selected = ids.map((id) => getCountry(id)).filter((c): c is Country => !!c);
  const colorOf = (id: string) => SERIES_COLORS[ids.indexOf(id) % SERIES_COLORS.length];
  const def = getMetric(metric)!;

  const setIds = (next: string[]) => setParams({ c: next.join(',') || 'none' });
  const entries = useMemo(() => compareCountries(selected, metric), [selected, metric]);
  const sorted = [...entries].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  const hasData = entries.some((e) => e.value != null);
  const values = entries.map((e) => e.value).filter((v): v is number => v != null && v > 0);
  const spread = values.length > 1 ? Math.max(...values) / Math.min(...values) : 1;

  const radarAxes: MetricKey[] = ['population', 'area', 'density', 'urbanPct', 'internetPct', 'gdp'];
  const radar = useMemo(() => radarData(selected, radarAxes), [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const base = selected[0];

  return (
    <>
      <PageHeader
        eyebrow="Module 1 · World Compare"
        title="Compare countries side by side"
        actions={
          <ShareButton
            mode="copy"
            title="DataAtlas comparison"
            text={`${selected.map((c) => c.name).join(' vs ')} on DataAtlas`}
            getUrl={() => absoluteUrl(`/compare?c=${ids.join(',')}&m=${metric}`)}
            label="Copy link to this comparison"
          />
        }
      >
        Choose up to five countries and switch between measures. Every number shows its unit, year and source, and the link you copy reproduces exactly what you see.
      </PageHeader>

      <div className="container-x space-y-8">
        {/* Selection */}
        <section aria-labelledby="sel-title" className="glass p-5">
          <h2 id="sel-title" className="sr-only">
            Choose countries
          </h2>
          <div className="flex flex-wrap items-end gap-4">
            <CountryPicker selected={ids} max={MAX} onAdd={(id) => setIds([...ids, id])} />
            <ul className="flex flex-wrap gap-2" role="list" aria-label="Selected countries">
              {selected.map((c) => (
                <li key={c.id}>
                  <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium" style={{ borderColor: colorOf(c.id) }}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(c.id) }} aria-hidden="true" />
                    {c.name}
                    <button type="button" className="-mr-1 rounded-full p-1 text-muted hover:text-warm" onClick={() => setIds(ids.filter((x) => x !== c.id))} aria-label={`Remove ${c.name}`}>
                      <X size={14} aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Try</span>
            {PRESETS.map((p) => (
              <button key={p.label} type="button" className="chip" onClick={() => setParams({ c: p.ids.join(','), m: p.metric })}>
                {p.label}
              </button>
            ))}
          </div>
        </section>

        {selected.length === 0 ? (
          <EmptyState title="No countries selected" action={<button type="button" className="btn-primary" onClick={() => setParams({ c: 'in,cn', m: 'population' })}>Compare India and China</button>}>
            Pick a country above or start from one of the examples.
          </EmptyState>
        ) : (
          <>
            {/* Metric tabs */}
            <section aria-labelledby="metric-title">
              <h2 id="metric-title" className="sr-only">
                Measure
              </h2>
              <div role="tablist" aria-label="Comparison measure" className="flex flex-wrap gap-2">
                {metrics.map((m) => (
                  <button key={m.key} role="tab" id={`mt-${m.key}`} aria-selected={m.key === metric} aria-controls="metric-panel" className="chip !px-4" onClick={() => setParams({ m: m.key })}>
                    {m.label}
                  </button>
                ))}
              </div>
            </section>

            <section id="metric-panel" role="tabpanel" aria-labelledby={`mt-${metric}`} className="glass p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">{def.label}</h2>
                  <p className="text-sm text-muted">
                    {def.description} Unit: {def.unit}.
                  </p>
                </div>
                {spread > 100 && (
                  <button type="button" className="chip" aria-pressed={logScale} onClick={() => setLogScale((v) => !v)}>
                    Log scale {logScale ? 'on' : 'off'}
                  </button>
                )}
              </div>

              {!hasData ? (
                <UnavailableState what={`${def.label} for the selected countries`} />
              ) : (
                <AnimatedBarChart
                  ariaLabel={`${def.label} of ${selected.map((c) => c.name).join(', ')}`}
                  scale={logScale ? 'log' : 'linear'}
                  items={sorted.map((e) => ({
                    id: e.country.id,
                    label: e.country.name,
                    sublabel: e.rank ? `#${e.rank} of ${selected.length}` : undefined,
                    value: e.value,
                    display: formatMetric(metric, e.value),
                    detail: formatMetricLong(metric, e.value),
                    color: colorOf(e.country.id),
                  }))}
                />
              )}
              {logScale && <p className="mt-3 text-xs text-warm">Log scale: bar lengths are not proportional to values. Use it only to see very small and very large values together.</p>}

              {/* Differences */}
              {selected.length > 1 && hasData && base && (
                <div className="mt-6 border-t border-line/10 pt-5">
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">How {base.name} compares</h3>
                  <ul className="grid gap-3 md:grid-cols-2" role="list">
                    {selected.slice(1).map((o) => {
                      const d = difference(metricValue(base, metric), metricValue(o, metric));
                      return (
                        <li key={o.id} className="rounded-xl border border-line/15 bg-elev/50 p-4">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-semibold">
                              {base.name} vs {o.name}
                            </span>
                            <span className="font-display text-xl font-extrabold text-accent">{d.ratio == null ? '—' : formatRatio(d.ratio)}</span>
                          </div>
                          <p className="mt-1 text-sm text-muted">{describeDifference(base.name, o.name, def.label, d)}</p>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-2 text-xs text-muted">Percent difference is relative to the second country. The first country you chose is the baseline.</p>
                </div>
              )}

              <div className="mt-5">
                <SourceCitation datasets={metricSources(metric)} />
                {def.derived && <p className="mt-1 text-xs text-muted">Density is derived: population divided by total area, so it inherits the year and definition differences of both datasets.</p>}
              </div>
            </section>

            {/* Country cards */}
            <section aria-labelledby="cards-title">
              <h2 id="cards-title" className="mb-4 text-2xl font-bold">
                Country cards
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
                {selected.map((c) => (
                  <li key={c.id} className="glass p-5" style={{ borderTop: `3px solid ${colorOf(c.id)}` }}>
                    <h3 className="text-lg font-bold">{c.name}</h3>
                    <p className="mb-3 text-xs text-muted">{c.continent}</p>
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                      {metrics.map((m) => (
                        <div key={m.key}>
                          <dt className="text-[11px] uppercase tracking-wide text-muted">{m.label}</dt>
                          <dd className="font-semibold tabular-nums">{formatMetric(m.key, metricValue(c, m.key))}</dd>
                        </div>
                      ))}
                    </dl>
                    {c.note && <p className="mt-3 text-xs text-muted">{c.note}</p>}
                  </li>
                ))}
              </ul>
            </section>

            {/* Radar */}
            {selected.length >= 1 && (
              <section aria-labelledby="radar-title" className="glass p-5 sm:p-6">
                <h2 id="radar-title" className="text-2xl font-bold">
                  The big picture
                </h2>
                <p className="mb-4 max-w-2xl text-sm text-muted">
                  Each axis shows where a country ranks among the {countries.length} countries bundled in DataAtlas (100 = highest). It is a percentile, not a raw value, so very different units can share one chart. Hollow dots at the centre mean there is no data for that axis.
                </p>
                <RadarChart
                  ariaLabel={`Radar chart of percentile rank for ${selected.map((c) => c.name).join(', ')} across ${radarAxes.length} measures`}
                  axes={radarAxes.map((k) => getMetric(k)!.label)}
                  series={radar.map((r) => ({ id: r.country.id, name: r.country.name, color: colorOf(r.country.id), values: r.values }))}
                />
              </section>
            )}

            {/* Table (keyboard / screen-reader friendly alternative to the charts) */}
            <section aria-labelledby="table-title">
              <h2 id="table-title" className="mb-3 text-2xl font-bold">
                All values
              </h2>
              <div className="glass overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <caption className="sr-only">Every measure for the selected countries, with units and data years</caption>
                  <thead>
                    <tr className="border-b border-line/15 text-xs uppercase tracking-wider text-muted">
                      <th scope="col" className="px-4 py-3">Measure</th>
                      {selected.map((c) => (
                        <th key={c.id} scope="col" className="px-4 py-3" style={{ color: colorOf(c.id) }}>
                          {c.name}
                        </th>
                      ))}
                      <th scope="col" className="px-4 py-3">Data year</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map((m) => (
                      <tr key={m.key} className="border-b border-line/10 last:border-0">
                        <th scope="row" className="px-4 py-3 font-medium">
                          {m.label}
                          <span className="block text-xs font-normal text-muted">{m.unit}</span>
                        </th>
                        {selected.map((c) => (
                          <td key={c.id} className="px-4 py-3 tabular-nums">
                            {formatMetricLong(m.key, metricValue(c, m.key))}
                          </td>
                        ))}
                        <td className="px-4 py-3 text-muted">{metricSources(m.key).map((s) => s.dataYear).join(' / ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3">
                <SourceCitation datasets={metrics.flatMap((m) => metricSources(m.key)).filter((d, i, a) => a.findIndex((x) => x.id === d.id) === i)} />
              </div>
              <p className="mt-3 text-xs text-muted">Historical comparison needs time-series data that is not bundled yet; it will arrive with the Time Machine.</p>
            </section>
          </>
        )}
      </div>
    </>
  );
}
