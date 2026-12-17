import { countryDatasets, recordCategories } from '../../data';
import { countries, metricValue } from '../comparison/metrics';
import type { MetricKey, RecordCategory, RecordEntry } from '../../types';

function derived(
  id: string,
  title: string,
  description: string,
  key: MetricKey,
  unit: string,
  ascending: boolean,
  definitionNote: string,
  sourceIds: string[],
): RecordCategory {
  const ranked = countries
    .map((c) => ({ c, v: metricValue(c, key) }))
    .filter((x): x is { c: (typeof countries)[number]; v: number } => x.v != null)
    .sort((a, b) => (ascending ? a.v - b.v : b.v - a.v))
    .slice(0, 10);
  const entries: RecordEntry[] = ranked.map(({ c, v }) => ({
    name: c.name,
    value: key === 'population' ? v : key === 'density' ? Math.round(v * 10) / 10 : v,
    location: c.continent,
    note: c.note,
  }));
  const src = sourceIds.map((i) => countryDatasets[i]);
  return {
    id,
    title,
    description,
    unit,
    definitionNote,
    derived: true,
    scopeNote: `Ranked among the ${countries.length} countries bundled in DataAtlas, which is not every country on Earth.`,
    source: {
      name: src.map((s) => s.sourceName).join('; '),
      url: src[0].sourceUrl,
      license: src.map((s) => s.license).join('; '),
    },
    dataYear: 2023,
    entries,
  };
}

/** Curated geography records plus rankings computed from the bundled country dataset. */
export function allRecordCategories(): RecordCategory[] {
  return [
    derived('largest-countries', 'Largest countries', 'Countries ranked by total area.', 'area', 'km²', false,
      'Total area includes inland water. Sources differ slightly on disputed territory and overseas regions.', ['area']),
    derived('most-populous', 'Most populous countries', 'Countries ranked by number of residents.', 'population', 'people', false,
      'Mid-year 2023 estimates from the UN; they are estimates, not census counts.', ['population']),
    derived('densest', 'Most densely populated', 'Countries ranked by people per km² of total area.', 'density', 'people per km²', false,
      'Density mixes population (2023) and area (2022) from different datasets. Microstates dominate this list; rankings that require a minimum population or exclude city-states will look different.', ['population', 'area']),
    ...recordCategories,
  ];
}

export function getRecordCategory(id: string | null | undefined): RecordCategory | undefined {
  return allRecordCategories().find((c) => c.id === id);
}
