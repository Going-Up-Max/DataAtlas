import { useMemo, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { absoluteUrl, useQueryState } from '../../router';
import { countries, getCountry } from '../../engines/comparison/metrics';
import {
  isScenarioId, referenceAreas, scenarios, simulateEqualArea, simulateEqualDensity, simulateMultiplier, simulateOneCity, simulateRedistribute,
  type ScenarioId, type SimResult,
} from '../../engines/simulation/scenarios';
import { formatCompact, formatFull, formatRatio } from '../../engines/statistics/format';
import { countryDatasets, worldMeta } from '../../data';
import { PageHeader, HypotheticalNotice } from '../../components/common/PageHeader';
import { ShareButton } from '../../components/common/ShareButton';
import { SourceCitation } from '../../components/common/SourceCitation';
import { SimulationSlider } from '../../components/charts/SimulationSlider';
import { ComparisonChart } from '../../components/charts/ComparisonChart';
import { AnimatedBarChart } from '../../components/charts/AnimatedBarChart';
import { CountryPicker } from '../../components/search/CountryPicker';
import referenceMeta from '../../data/geography/reference-areas.json';
import type { DatasetMeta } from '../../types';

const DEFAULT_SHOWN = ['in', 'cn', 'us', 'ru', 'jp', 'mc', 'sg', 'mn'];
const MAX_SHOWN = 10;

function clampNum(raw: string | null, min: number, max: number, fallback: number): number {
  const n = raw == null ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function fmt(metric: SimResult['metric'], v: number): string {
  return metric === 'population' ? formatCompact(v) : formatFull(v, v < 10 ? 1 : 0);
}

export default function WhatIf() {
  const [params, setParams] = useQueryState();
  const sParam = params.get('s');
  const scenario: ScenarioId = isScenarioId(sParam) ? sParam : 'double';
  const factor = clampNum(params.get('k'), 0.5, 5, 2);
  const blend = clampNum(params.get('b'), 0, 1, 0.5);
  const refId = params.get('ref') ?? 'texas';
  const ref = referenceAreas.find((a) => a.id === refId) ?? referenceAreas[0];
  const shownRaw = params.get('show');
  const shown = useMemo(() => (shownRaw == null ? DEFAULT_SHOWN : shownRaw.split(',').filter((id) => !!getCountry(id)).slice(0, MAX_SHOWN)), [shownRaw]);
  const [logScale, setLogScale] = useState(false);

  const result: SimResult = useMemo(() => {
    switch (scenario) {
      case 'double':
        return simulateMultiplier(countries, factor);
      case 'equal-density':
        return simulateEqualDensity(countries);
      case 'equal-area':
        return simulateEqualArea(countries);
      case 'redistribute':
        return simulateRedistribute(countries, blend);
      case 'one-city':
        return simulateOneCity(ref);
    }
  }, [scenario, factor, blend, ref]);

  const info = scenarios.find((s) => s.id === scenario)!;
  const rows = scenario === 'one-city' ? [] : result.rows.filter((r) => shown.includes(r.id)).sort((a, b) => b.original - a.original);
  const spread = rows.length > 1 ? Math.max(...rows.flatMap((r) => [r.original, r.modified])) / Math.max(1e-9, Math.min(...rows.flatMap((r) => [r.original, r.modified]).filter((v) => v > 0))) : 1;
  const isDefault = scenario === 'double' && factor === 2 && blend === 0.5 && refId === 'texas' && shownRaw == null;

  const monaco = getCountry('mc')?.density ?? 0;
  const singapore = getCountry('sg')?.density ?? 0;

  const sources: DatasetMeta[] = [countryDatasets.population, countryDatasets.area, worldMeta, ...(scenario === 'one-city' ? [referenceMeta.dataset as DatasetMeta] : [])];

  return (
    <>
      <PageHeader
        eyebrow="Module 2 · What If Engine"
        title="Run a thought experiment on the world"
        actions={
          <>
            <ShareButton
              mode="copy"
              title="DataAtlas What If experiment"
              text={info.question}
              getUrl={() => absoluteUrl(`/what-if${window.location.search}`)}
              label="Copy link to this experiment"
            />
            <button type="button" className="btn-ghost" onClick={() => setParams({ s: null, k: null, b: null, ref: null, show: null })} disabled={isDefault}>
              <RotateCcw size={16} aria-hidden="true" /> Reset all
            </button>
          </>
        }
      >
        Five simple calculations that change one thing at a time. Each shows the maths and its assumptions next to the answer.
      </PageHeader>

      <div className="container-x space-y-8">
        <HypotheticalNotice>These are arithmetic scenarios over the countries bundled in DataAtlas. Nothing here predicts what will happen, and none of it is advice.</HypotheticalNotice>

        {/* Scenario selector */}
        <section aria-labelledby="scn-title">
          <h2 id="scn-title" className="sr-only">
            Choose an experiment
          </h2>
          <div role="tablist" aria-label="Experiments" className="grid gap-2 md:grid-cols-2 xl:grid-cols-5">
            {scenarios.map((s) => (
              <button
                key={s.id}
                role="tab"
                id={`sc-${s.id}`}
                aria-selected={s.id === scenario}
                aria-controls="sc-panel"
                onClick={() => setParams({ s: s.id })}
                className={`glass-flat p-4 text-left transition-colors hover:border-accent/50 ${s.id === scenario ? '!border-accent bg-accent/10' : ''}`}
              >
                <span className="block text-sm font-bold leading-snug">{s.question}</span>
                <span className="mt-1 block text-xs text-muted">{s.blurb}</span>
              </button>
            ))}
          </div>
        </section>

        <div id="sc-panel" role="tabpanel" aria-labelledby={`sc-${scenario}`} className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Controls */}
          <aside aria-label="Controls" className="space-y-4">
            {scenario === 'double' && (
              <SimulationSlider label="Population multiplier" value={factor} min={0.5} max={5} step={0.1} defaultValue={2} onChange={(v) => setParams({ k: String(Math.round(v * 10) / 10) })} format={(v) => `${formatFull(v, 1)}×`} hint="2× = doubling" />
            )}
            {scenario === 'redistribute' && (
              <SimulationSlider label="Blend toward equal shares" value={blend} min={0} max={1} step={0.05} defaultValue={0.5} onChange={(v) => setParams({ b: String(Math.round(v * 100) / 100) })} format={(v) => `${Math.round(v * 100)}%`} hint="0% = today" />
            )}
            {scenario === 'one-city' && (
              <div className="glass-flat p-4">
                <label htmlFor="ref-select" className="text-sm font-semibold">
                  Where does everyone live?
                </label>
                <select id="ref-select" value={ref.id} onChange={(e) => setParams({ ref: e.target.value })} className="mt-2 min-h-[44px] w-full rounded-lg border border-line/25 bg-elev px-3 text-sm">
                  {referenceAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatFull(a.areaKm2)} km²)
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-muted">Land area of the administrative unit, not the wider metro area.</p>
              </div>
            )}
            {(scenario === 'equal-density' || scenario === 'equal-area') && (
              <div className="glass-flat p-4 text-sm text-muted">This experiment has no slider: the result follows from the data alone.</div>
            )}

            {scenario !== 'one-city' && (
              <div className="glass-flat p-4">
                <CountryPicker selected={shown} max={MAX_SHOWN} onAdd={(id) => setParams({ show: [...shown, id].join(',') })} label="Countries shown" />
                <ul className="mt-3 flex flex-wrap gap-2" role="list" aria-label="Countries shown in the chart">
                  {shown.map((id) => (
                    <li key={id}>
                      <span className="chip">
                        {getCountry(id)?.name}
                        <button type="button" className="-mr-1 p-0.5 hover:text-warm" onClick={() => setParams({ show: shown.filter((x) => x !== id).join(',') || 'none' })} aria-label={`Hide ${getCountry(id)?.name}`}>
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted">The calculation always uses all {countries.length} countries; this only chooses which ones appear in the chart.</p>
              </div>
            )}
          </aside>

          {/* Results */}
          <div className="space-y-6">
            <section aria-labelledby="res-title" className="glass p-5 sm:p-6" aria-live="polite">
              <p className="eyebrow mb-1">{info.title}</p>
              <h2 id="res-title" className="text-2xl font-bold leading-snug">
                {result.headline}
              </h2>

              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {result.facts.map((f) => (
                  <div key={f.label} className="rounded-xl border border-line/15 bg-elev/50 p-3">
                    <dt className="text-xs text-muted">{f.label}</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums">{f.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
                    {scenario === 'one-city' ? 'People per km²' : result.metric === 'population' ? 'Population: today and after' : 'People per km²: today and after'}
                  </h3>
                  {scenario !== 'one-city' && spread > 100 && (
                    <button type="button" className="chip" aria-pressed={logScale} onClick={() => setLogScale((v) => !v)}>
                      Log scale {logScale ? 'on' : 'off'}
                    </button>
                  )}
                </div>

                {scenario === 'one-city' ? (
                  <AnimatedBarChart
                    ariaLabel="Population density comparison"
                    scale="log"
                    items={[
                      { id: 'ref-today', label: `${ref.name} today`, value: result.rows[0].original, display: formatFull(result.rows[0].original), detail: `${formatFull(result.rows[0].original)} people per km²` },
                      { id: 'sg', label: 'Singapore today', value: singapore, display: formatFull(singapore), detail: `${formatFull(singapore)} people per km²` },
                      { id: 'mc', label: 'Monaco today', value: monaco, display: formatFull(monaco), detail: `${formatFull(monaco)} people per km²` },
                      { id: 'world-in', label: `World in ${ref.name}`, value: result.rows[0].modified, display: formatFull(result.rows[0].modified), detail: `${formatFull(result.rows[0].modified)} people per km²`, color: '#ff9f2e' },
                    ]}
                  />
                ) : rows.length === 0 ? (
                  <p className="text-sm text-muted">No countries are shown. Add some from “Countries shown”.</p>
                ) : (
                  <ComparisonChart
                    ariaLabel={`${info.title}: values before and after`}
                    scale={logScale ? 'log' : 'linear'}
                    items={rows.map((r) => ({ id: r.id, label: getCountry(r.id)?.name ?? r.name, original: r.original, modified: r.modified, displayOriginal: fmt(result.metric, r.original), displayModified: fmt(result.metric, r.modified) }))}
                  />
                )}
                {scenario === 'one-city' && <p className="mt-2 text-xs text-muted">This chart uses a log scale because the values span several orders of magnitude.</p>}
              </div>

              {scenario !== 'one-city' && rows.length > 0 && (
                <details className="mt-5">
                  <summary className="cursor-pointer text-sm text-accent">Show the numbers as a table</summary>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <caption className="sr-only">Original and modified values for the countries shown</caption>
                      <thead>
                        <tr className="border-b border-line/15 text-xs uppercase tracking-wider text-muted">
                          <th scope="col" className="py-2 pr-3">Country</th>
                          <th scope="col" className="py-2 pr-3">Today</th>
                          <th scope="col" className="py-2 pr-3">After</th>
                          <th scope="col" className="py-2">Change</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.id} className="border-b border-line/10 last:border-0">
                            <th scope="row" className="py-2 pr-3 font-medium">{getCountry(r.id)?.name}</th>
                            <td className="py-2 pr-3 tabular-nums">{fmt(result.metric, r.original)}</td>
                            <td className="py-2 pr-3 tabular-nums">{fmt(result.metric, r.modified)}</td>
                            <td className="py-2 tabular-nums">{r.original > 0 ? formatRatio(r.modified / r.original) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section aria-labelledby="calc-title" className="glass-flat p-5">
                <h3 id="calc-title" className="mb-2 font-bold">
                  How it is calculated
                </h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {result.calculation.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="assume-title" className="glass-flat border-warm/30 p-5">
                <h3 id="assume-title" className="mb-2 font-bold text-warm">
                  Assumptions
                </h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {result.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </section>
            </div>
            <SourceCitation datasets={sources} />
          </div>
        </div>
      </div>
    </>
  );
}
