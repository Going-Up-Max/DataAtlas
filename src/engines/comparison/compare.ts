import { countries, metricValue, type Country } from './metrics';
import type { MetricKey } from '../../types';

export interface CompareEntry {
  country: Country;
  value: number | null;
  /** 1 = highest value among the selected countries; null when there is no data. */
  rank: number | null;
  /** value / max(value) among selected countries, 0..1; null when there is no data. */
  shareOfMax: number | null;
}

/** Ranks the selected countries on one metric. Countries without data stay in the list with null values. */
export function compareCountries(selected: Country[], key: MetricKey): CompareEntry[] {
  const withData = selected
    .map((c) => ({ c, v: metricValue(c, key) }))
    .filter((x): x is { c: Country; v: number } => x.v != null)
    .sort((a, b) => b.v - a.v);
  const max = withData.length ? withData[0].v : 0;
  const rankOf = new Map(withData.map((x, i) => [x.c.id, i + 1]));
  return selected.map((c) => {
    const v = metricValue(c, key);
    return {
      country: c,
      value: v,
      rank: v == null ? null : rankOf.get(c.id) ?? null,
      shareOfMax: v == null || max <= 0 ? null : v / max,
    };
  });
}

export interface Difference {
  /** a / b. null when either side has no data or b is zero. */
  ratio: number | null;
  /** (a - b) / b * 100. null when not computable. */
  percent: number | null;
  /** a - b in the metric's own unit. */
  absolute: number | null;
}

export function difference(a: number | null, b: number | null): Difference {
  if (a == null || b == null) return { ratio: null, percent: null, absolute: null };
  return {
    ratio: b === 0 ? null : a / b,
    percent: b === 0 ? null : ((a - b) / b) * 100,
    absolute: a - b,
  };
}

/**
 * Percentile (0–100) of `value` among all countries with data for the metric.
 * Used by the radar chart so that metrics with wildly different scales share one axis.
 * The percentile is relative to the countries bundled in DataAtlas, not to every country on Earth.
 */
export function percentileInDataset(value: number | null, key: MetricKey, pool: Country[] = countries): number | null {
  if (value == null) return null;
  const all = pool.map((c) => metricValue(c, key)).filter((v): v is number => v != null);
  if (all.length === 0) return null;
  const below = all.filter((v) => v < value).length;
  const equal = all.filter((v) => v === value).length;
  // Mid-rank percentile: ties share the average position.
  return ((below + (equal - 1) / 2) / Math.max(1, all.length - 1)) * 100;
}

export interface RadarSeries {
  country: Country;
  /** One percentile per axis, null where the country has no data. */
  values: (number | null)[];
}

export function radarData(selected: Country[], axes: MetricKey[], pool: Country[] = countries): RadarSeries[] {
  return selected.map((country) => ({
    country,
    values: axes.map((k) => percentileInDataset(metricValue(country, k), k, pool)),
  }));
}

/** Plain-English one-liner such as "India has 1.0× the population of China (+0.2%)." */
export function describeDifference(aName: string, bName: string, label: string, d: Difference): string {
  if (d.ratio == null || d.percent == null) return `Not enough data to compare ${label.toLowerCase()} for ${aName} and ${bName}.`;
  if (Math.abs(d.percent) < 0.5) return `${aName} and ${bName} are practically equal on ${label.toLowerCase()}.`;
  const more = d.ratio > 1;
  const times = more ? d.ratio : 1 / d.ratio;
  const timesText = times >= 10 ? Math.round(times).toLocaleString('en-US') : times.toFixed(2).replace(/\.?0+$/, '');
  return `${aName} is ${timesText}× ${more ? 'higher' : 'lower'} than ${bName} on ${label.toLowerCase()} (${d.percent > 0 ? '+' : ''}${Math.abs(d.percent) >= 100 ? Math.round(d.percent).toLocaleString('en-US') : d.percent.toFixed(1)}%).`;
}
