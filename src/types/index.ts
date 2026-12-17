export type DatasetStatus = 'provisional' | 'verified';

/** Provenance record stored with every dataset. */
export interface DatasetMeta {
  id: string;
  name: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
  license: string;
  dataYear: number | string;
  unit: string;
  /** ISO date when a human last checked the values against the source; null = not yet verified. */
  lastVerified: string | null;
  methodology: string;
  missingValueHandling: string;
  status: DatasetStatus;
}

/** Raw country row as stored in JSON. Units are documented in each dataset's `unit`. */
export interface CountryRow {
  id: string;
  name: string;
  continent: string;
  lat: number;
  lng: number;
  /** millions of people */
  population: number | null;
  /** km² */
  area: number | null;
  /** % */
  urbanPct: number | null;
  /** % */
  internetPct: number | null;
  /** billion US$ */
  gdp: number | null;
  note?: string;
}

export type MetricKey = 'population' | 'area' | 'density' | 'urbanPct' | 'internetPct' | 'gdp';

export interface MetricDef {
  key: MetricKey;
  label: string;
  /** Unit label for values in base units (persons, km², people/km², %, US$). */
  unit: string;
  description: string;
  /** Which dataset(s) the value comes from, for source citation. */
  datasetIds: string[];
  derived?: boolean;
}

export interface SourceRef {
  name: string;
  url: string;
}

export type DiscoveryVisual =
  | { type: 'bars'; unit: string; items: { label: string; value: number }[] }
  | { type: 'milestones'; items: { label: string; value: string }[] };

export interface Discovery {
  id: string;
  category: string;
  headline: string;
  summary: string;
  value: string;
  valueLabel: string;
  visual: DiscoveryVisual;
  source: SourceRef;
  dataYear: number;
  cta: { label: string; to: string };
  related: string[];
}

export interface RecordEntry {
  name: string;
  value: number;
  location?: string;
  note?: string;
}

export interface RecordCategory {
  id: string;
  title: string;
  description: string;
  unit: string;
  definitionNote: string;
  disputed?: boolean;
  /** True when the ranking is computed from the bundled country dataset. */
  derived?: boolean;
  /** Explains the ranking's scope, e.g. "among the 36 countries in DataAtlas". */
  scopeNote?: string;
  source: { name: string; url: string; license: string };
  dataYear: number;
  entries: RecordEntry[];
}

export interface Planet {
  id: string;
  name: string;
  radiusKm: number;
  gravityMs2: number;
  distanceAu: number;
}

export type SearchKind = 'Country' | 'Record' | 'Discovery' | 'Tool' | 'Concept';

export interface SearchItem {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  to: string;
  keywords: string[];
}
