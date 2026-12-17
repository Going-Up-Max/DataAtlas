/**
 * What If Engine — pure arithmetic over the bundled datasets.
 *
 * Every function here is a hypothetical calculation. None of them forecasts
 * anything, and each returns its own plain-language assumptions so the UI can
 * show them next to the numbers.
 */
import referenceJson from '../../data/geography/reference-areas.json';
import { world } from '../../data';
import { countries, type Country } from '../comparison/metrics';
import { formatCompact, formatFull, roundSig } from '../statistics/format';

export type ScenarioId = 'double' | 'equal-density' | 'one-city' | 'equal-area' | 'redistribute';

export interface SimRow {
  id: string;
  name: string;
  original: number;
  modified: number;
}

export interface SimResult {
  scenarioId: ScenarioId;
  title: string;
  /** What the rows measure. */
  metric: 'population' | 'density';
  unit: string;
  rows: SimRow[];
  /** One sentence that sums up the outcome. */
  headline: string;
  facts: { label: string; value: string }[];
  calculation: string[];
  assumptions: string[];
}

export interface ReferenceArea {
  id: string;
  name: string;
  areaKm2: number;
  population: number;
}
export const referenceAreas = referenceJson.areas as ReferenceArea[];

export interface ScenarioInfo {
  id: ScenarioId;
  title: string;
  question: string;
  blurb: string;
}

export const scenarios: ScenarioInfo[] = [
  { id: 'double', title: 'Population multiplier', question: 'What if every country’s population doubled?', blurb: 'Scale every country’s population by one factor and see totals and densities.' },
  { id: 'equal-density', title: 'Equal density', question: 'What if every country had the same population density?', blurb: 'Keep each country’s area and the total population, but spread people evenly per km².' },
  { id: 'one-city', title: 'One city', question: 'What if the entire world lived in one city?', blurb: 'Put everyone inside one reference area and compare the density with today.' },
  { id: 'equal-area', title: 'Equal land area', question: 'What if all countries had equal land area?', blurb: 'Give every country the same area and see how crowded each would become.' },
  { id: 'redistribute', title: 'Redistribute people', question: 'What if the world’s population were distributed differently?', blurb: 'Blend today’s distribution toward an equal share per country.' },
];

export function isScenarioId(v: string | null | undefined): v is ScenarioId {
  return scenarios.some((s) => s.id === v);
}

/** Countries that have both population and area, the minimum all scenarios need. */
export function usable(pool: Country[] = countries): (Country & { population: number; area: number })[] {
  return pool.filter((c): c is Country & { population: number; area: number } => c.population != null && c.area != null && c.area > 0);
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const WORLD_POP = world.populationMillions * 1e6;
const WORLD_LAND = world.landAreaKm2;

export function simulateMultiplier(pool: Country[], factor: number): SimResult {
  const rows = usable(pool).map((c) => ({ id: c.id, name: c.name, original: c.population, modified: c.population * factor }));
  const total = sum(rows.map((r) => r.original));
  const worldDensity = WORLD_POP / WORLD_LAND;
  return {
    scenarioId: 'double',
    title: `Every country × ${roundSig(factor, 3)}`,
    metric: 'population',
    unit: 'people',
    rows,
    headline: `The ${rows.length} countries in DataAtlas would grow from ${formatCompact(total)} to ${formatCompact(total * factor)} people.`,
    facts: [
      { label: 'Countries in the calculation', value: String(rows.length) },
      { label: 'Their combined population now', value: formatCompact(total) },
      { label: 'Their combined population after', value: formatCompact(total * factor) },
      { label: 'World total if everywhere scaled the same', value: formatCompact(WORLD_POP * factor) },
      { label: 'World average density now → after', value: `${formatFull(worldDensity, 1)} → ${formatFull(worldDensity * factor, 1)} people per km² of land` },
    ],
    calculation: [
      'new population = current population × multiplier, applied to each country separately.',
      'Density scales by the same multiplier because areas do not change.',
      `World total = ${formatFull(world.populationMillions, 1)} million × multiplier. Land density uses ${formatCompact(WORLD_LAND)} km² of land.`,
    ],
    assumptions: [
      'Area stays fixed; only the number of people changes.',
      'Every country is multiplied by the same factor, with no migration, resource limits or timeline.',
      'This is a thought experiment, not a forecast.',
    ],
  };
}

export function simulateEqualDensity(pool: Country[]): SimResult {
  const list = usable(pool);
  const totalPop = sum(list.map((c) => c.population));
  const totalArea = sum(list.map((c) => c.area));
  const d = totalPop / totalArea;
  const rows = list.map((c) => ({ id: c.id, name: c.name, original: c.population, modified: c.area * d }));
  const biggestGain = rows.reduce((a, b) => (b.modified / b.original > a.modified / a.original ? b : a));
  const biggestLoss = rows.reduce((a, b) => (b.modified / b.original < a.modified / a.original ? b : a));
  return {
    scenarioId: 'equal-density',
    title: 'Equal density',
    metric: 'population',
    unit: 'people',
    rows,
    headline: `Every country would have about ${formatFull(d, 1)} people per km².`,
    facts: [
      { label: 'Shared density', value: `${formatFull(d, 1)} people per km²` },
      { label: 'Total population (unchanged)', value: formatCompact(totalPop) },
      { label: 'Biggest increase', value: `${biggestGain.name}: ${formatCompact(biggestGain.original)} → ${formatCompact(biggestGain.modified)}` },
      { label: 'Biggest decrease', value: `${biggestLoss.name}: ${formatCompact(biggestLoss.original)} → ${formatCompact(biggestLoss.modified)}` },
    ],
    calculation: [
      'shared density = total population ÷ total area of the countries in the calculation.',
      'new population = country area × shared density.',
      'The sum of all new populations equals the sum of the old ones, so nobody is created or lost.',
    ],
    assumptions: [
      'Only the countries bundled in DataAtlas take part, so the density is that group’s average, not the world’s.',
      'Borders and areas stay the same; people are simply relocated.',
      'Habitability (deserts, ice, mountains) is ignored. This is arithmetic, not a plan.',
    ],
  };
}

export function simulateEqualArea(pool: Country[]): SimResult {
  const list = usable(pool);
  const totalArea = sum(list.map((c) => c.area));
  const a = totalArea / list.length;
  const rows = list.map((c) => ({ id: c.id, name: c.name, original: c.population / c.area, modified: c.population / a }));
  const top = rows.reduce((x, y) => (y.modified > x.modified ? y : x));
  return {
    scenarioId: 'equal-area',
    title: 'Equal land area',
    metric: 'density',
    unit: 'people per km²',
    rows,
    headline: `Each country would have ${formatCompact(a)} km², and ${top.name} would be the most crowded at ${formatFull(top.modified, 0)} people per km².`,
    facts: [
      { label: 'Area per country', value: `${formatFull(a, 0)} km²` },
      { label: 'Countries in the calculation', value: String(list.length) },
      { label: 'Most crowded afterwards', value: `${top.name}: ${formatFull(top.modified, 0)} per km²` },
      { label: 'Total area (unchanged)', value: `${formatCompact(totalArea)} km²` },
    ],
    calculation: [
      'equal area = total area of the countries in the calculation ÷ number of countries.',
      'new density = current population ÷ equal area.',
    ],
    assumptions: [
      'Populations stay as they are; only borders move.',
      'Only the countries bundled in DataAtlas take part.',
      'The shape and habitability of the land are ignored.',
    ],
  };
}

export function simulateRedistribute(pool: Country[], blend: number): SimResult {
  const b = Math.min(1, Math.max(0, blend));
  const list = usable(pool);
  const total = sum(list.map((c) => c.population));
  const share = total / list.length;
  const rows = list.map((c) => ({ id: c.id, name: c.name, original: c.population, modified: (1 - b) * c.population + b * share }));
  const topNow = rows.reduce((x, y) => (y.original > x.original ? y : x));
  const topAfter = rows.reduce((x, y) => (y.modified > x.modified ? y : x));
  return {
    scenarioId: 'redistribute',
    title: `Blend ${Math.round(b * 100)}% toward equal shares`,
    metric: 'population',
    unit: 'people',
    rows,
    headline:
      b === 0
        ? 'At 0% nothing changes: this is today’s distribution.'
        : `Each country would hold between ${formatCompact(Math.min(...rows.map((r) => r.modified)))} and ${formatCompact(Math.max(...rows.map((r) => r.modified)))} people.`,
    facts: [
      { label: 'Equal share per country (100%)', value: formatCompact(share) },
      { label: 'Largest country now', value: `${topNow.name}: ${formatCompact(topNow.original)}` },
      { label: 'Largest country after', value: `${topAfter.name}: ${formatCompact(topAfter.modified)}` },
      { label: 'Total population (unchanged)', value: formatCompact(total) },
    ],
    calculation: [
      'equal share = total population ÷ number of countries.',
      'new population = (1 − blend) × current population + blend × equal share.',
      'blend 0% is today; blend 100% gives every country the same number of people.',
    ],
    assumptions: [
      'The total number of people is fixed.',
      '"Equal per country" is only one possible alternative distribution and says nothing about what would be fair or feasible.',
      'Only the countries bundled in DataAtlas take part.',
    ],
  };
}

export function simulateOneCity(ref: ReferenceArea): SimResult {
  const worldPop = WORLD_POP;
  const density = worldPop / ref.areaKm2;
  const today = ref.population / ref.areaKm2;
  const m2PerPerson = (ref.areaKm2 * 1e6) / worldPop;
  const monaco = countries.find((c) => c.id === 'mc');
  const singapore = countries.find((c) => c.id === 'sg');
  const rows: SimRow[] = [{ id: ref.id, name: ref.name, original: today, modified: density }];
  return {
    scenarioId: 'one-city',
    title: `The whole world in ${ref.name}`,
    metric: 'density',
    unit: 'people per km²',
    rows,
    headline: `Everyone would get about ${formatFull(m2PerPerson, 0)} m² each: ${formatFull(density, 0)} people per km², about ${roundSig(density / today, 3)}× today's density of ${ref.name}.`,
    facts: [
      { label: 'Area available', value: `${formatFull(ref.areaKm2)} km²` },
      { label: 'Space per person', value: `${formatFull(m2PerPerson, 1)} m²` },
      { label: 'Density with everyone inside', value: `${formatFull(density, 0)} people per km²` },
      { label: `Density of ${ref.name} today`, value: `${formatFull(today, 0)} people per km²` },
      ...(monaco?.density ? [{ label: 'For comparison: Monaco today', value: `${formatFull(monaco.density, 0)} people per km²` }] : []),
      ...(singapore?.density ? [{ label: 'For comparison: Singapore today', value: `${formatFull(singapore.density, 0)} people per km²` }] : []),
    ],
    calculation: [
      `density = world population (${formatFull(world.populationMillions, 1)} million) ÷ area of ${ref.name} (${formatFull(ref.areaKm2)} km²).`,
      'space per person = area in m² ÷ world population.',
      `today's density = ${formatFull(ref.population)} residents ÷ ${formatFull(ref.areaKm2)} km² (census count).`,
    ],
    assumptions: [
      'Only the reference area’s land area is used; buildings, height, food, water and energy are ignored.',
      'The world population is the UN 2023 estimate; the reference area’s own population is from a census year, so the two are not the same date.',
      'This is a scale illustration, not a proposal or a forecast.',
    ],
  };
}
