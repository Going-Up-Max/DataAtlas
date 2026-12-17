/**
 * Single entry point for all bundled data. Data lives in JSON beside this file
 * and is never edited by UI code. Nothing here is fetched over the network.
 */
import countriesJson from './countries/countries.json';
import worldJson from './geography/world.json';
import recordsJson from './geography/records.json';
import planetsJson from './astronomy/planets.json';
import discoveriesJson from './discoveries/discoveries.json';
import type { CountryRow, DatasetMeta, Discovery, Planet, RecordCategory } from '../types';

export const countryDatasets = countriesJson.datasets as Record<string, DatasetMeta>;
export const countryRows = countriesJson.countries as CountryRow[];
export const world = worldJson;
export const worldMeta = worldJson.dataset as DatasetMeta;
export const recordCategories = recordsJson.categories as RecordCategory[];
export const planets = planetsJson.planets as Planet[];
export const planetsMeta = planetsJson.dataset as DatasetMeta;
export const discoveries = discoveriesJson.discoveries as Discovery[];
export const discoveriesMeta = discoveriesJson.dataset as DatasetMeta;

/** Every dataset's provenance, used by the Data Sources page. */
export const allDatasetMeta: DatasetMeta[] = [
  ...Object.values(countryDatasets),
  worldMeta,
  planetsMeta,
  discoveriesMeta,
];

export function getDiscovery(id: string): Discovery | undefined {
  return discoveries.find((d) => d.id === id);
}
