import { countryDatasets, countryRows } from '../../data';
import type { CountryRow, DatasetMeta, MetricDef, MetricKey } from '../../types';
import { formatCompact, formatFull, formatPercent } from '../statistics/format';

/** A country with all metrics converted to base units (persons, km², people/km², %, US$). */
export interface Country {
  id: string;
  name: string;
  continent: string;
  lat: number;
  lng: number;
  note?: string;
  population: number | null;
  area: number | null;
  density: number | null;
  urbanPct: number | null;
  internetPct: number | null;
  gdp: number | null;
}

export function toCountry(r: CountryRow): Country {
  const population = r.population == null ? null : r.population * 1e6;
  const area = r.area;
  return {
    id: r.id,
    name: r.name,
    continent: r.continent,
    lat: r.lat,
    lng: r.lng,
    note: r.note,
    population,
    area,
    density: population != null && area != null && area > 0 ? population / area : null,
    urbanPct: r.urbanPct,
    internetPct: r.internetPct,
    gdp: r.gdp == null ? null : r.gdp * 1e9,
  };
}

export const countries: Country[] = countryRows.map(toCountry);

const byId = new Map(countries.map((c) => [c.id, c]));
export function getCountry(id: string): Country | undefined {
  return byId.get(id);
}

export const metrics: MetricDef[] = [
  { key: 'population', label: 'Population', unit: 'people', description: 'Total number of residents.', datasetIds: ['population'] },
  { key: 'area', label: 'Land area', unit: 'km²', description: 'Total area including inland water.', datasetIds: ['area'] },
  { key: 'density', label: 'Population density', unit: 'people per km²', description: 'Population divided by total area.', datasetIds: ['population', 'area'], derived: true },
  { key: 'urbanPct', label: 'Urbanization', unit: '% urban', description: 'Share of people living in urban areas.', datasetIds: ['urbanPct'] },
  { key: 'internetPct', label: 'Internet usage', unit: '% of people', description: 'Share of individuals using the Internet.', datasetIds: ['internetPct'] },
  { key: 'gdp', label: 'GDP (nominal)', unit: 'US$', description: 'Gross domestic product at market exchange rates.', datasetIds: ['gdp'] },
];

const metricByKey = new Map(metrics.map((m) => [m.key, m]));
export function getMetric(key: string): MetricDef | undefined {
  return metricByKey.get(key as MetricKey);
}
export function isMetricKey(key: string | null | undefined): key is MetricKey {
  return !!key && metricByKey.has(key as MetricKey);
}

export function metricValue(c: Country, key: MetricKey): number | null {
  return c[key];
}

export function formatMetric(key: MetricKey, v: number | null): string {
  if (v == null) return 'No data';
  switch (key) {
    case 'population':
      return formatCompact(v);
    case 'area':
      return `${v < 100 ? formatFull(v, 2) : formatCompact(v)} km²`;
    case 'density':
      return `${v < 10 ? formatFull(v, 1) : formatFull(Math.round(v))} /km²`;
    case 'urbanPct':
    case 'internetPct':
      return formatPercent(v);
    case 'gdp':
      return `$${formatCompact(v)}`;
  }
}

/** Full-precision label for tooltips and tables. */
export function formatMetricLong(key: MetricKey, v: number | null): string {
  if (v == null) return 'No data';
  switch (key) {
    case 'population':
      return `${formatFull(Math.round(v))} people`;
    case 'area':
      return `${formatFull(v, v < 100 ? 2 : 0)} km²`;
    case 'density':
      return `${formatFull(v, v < 10 ? 1 : 0)} people per km²`;
    case 'urbanPct':
    case 'internetPct':
      return formatPercent(v);
    case 'gdp':
      return `US$ ${formatFull(Math.round(v / 1e9))} billion`;
  }
}

/** Dataset provenance behind a metric, for source citations. */
export function metricSources(key: MetricKey): DatasetMeta[] {
  const m = metricByKey.get(key);
  if (!m) return [];
  return m.datasetIds.map((id) => countryDatasets[id]).filter(Boolean);
}
