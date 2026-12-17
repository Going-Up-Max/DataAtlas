import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatCompact, formatDuration, formatFull, formatRatio, formatWords, roundSig } from '../src/engines/statistics/format';
import { parseNumber, dotGrid, comparisons, formatBytes } from '../src/engines/visualization/numberEngine';
import { countries, getCountry, formatMetric } from '../src/engines/comparison/metrics';
import { compareCountries, difference, percentileInDataset, describeDifference, radarData } from '../src/engines/comparison/compare';
import {
  simulateMultiplier, simulateEqualDensity, simulateEqualArea, simulateRedistribute, simulateOneCity, referenceAreas, usable,
} from '../src/engines/simulation/scenarios';
import { search, detectIntent, resolveCountryId } from '../src/engines/search';
import { allRecordCategories } from '../src/engines/statistics/records';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} !≈ ${b}`);
const c = (id: string) => {
  const x = getCountry(id);
  assert.ok(x, `missing country ${id}`);
  return x;
};

test('formatting', () => {
  assert.equal(formatCompact(1_428_600_000), '1.43B');
  assert.equal(formatCompact(8849), '8.85K');
  assert.equal(formatCompact(0), '0');
  assert.equal(formatFull(1234567), '1,234,567');
  assert.equal(formatWords(3.4e9), '3.4 billion');
  assert.equal(roundSig(1234.5, 2), 1200);
  assert.equal(formatRatio(1.4999), '1.5×');
  assert.equal(formatDuration(1e9), '31.7 years');
  assert.equal(formatDuration(1e6), '11.6 days');
  assert.equal(formatDuration(1e12), '31,689 years');
  assert.equal(formatDuration(1e15), '31.7 million years');
  assert.equal(formatDuration(1), '1 second');
});

test('parseNumber accepts the forms people actually type', () => {
  assert.equal(parseNumber('1,000,000'), 1e6);
  assert.equal(parseNumber('1e9'), 1e9);
  assert.equal(parseNumber('2.5 billion'), 2.5e9);
  assert.equal(parseNumber('one trillion'), 1e12);
  assert.equal(parseNumber('what is one trillion?'), 1e12);
  assert.equal(parseNumber('3m'), 3e6);
  assert.equal(parseNumber('10 thousand'), 1e4);
  assert.equal(parseNumber('trillion'), 1e12);
  assert.equal(parseNumber('42'), 42);
});

test('parseNumber rejects nonsense, zero and negatives', () => {
  for (const bad of ['', 'abc', '-5', '0', '1e999', 'five bananas', 'm']) assert.equal(parseNumber(bad), null, bad);
});

test('dotGrid keeps the grid fixed and scales dots', () => {
  assert.deepEqual(dotGrid(500), { cells: 10000, perCell: 1, filled: 500, exact: true });
  const g = dotGrid(1e9);
  assert.equal(g.filled, 10000);
  assert.equal(g.perCell, 1e5);
  assert.equal(dotGrid(0.4).filled, 0);
});

test('number comparisons use stated constants', () => {
  const km = comparisons(384400, 'km');
  assert.match(km.find((x) => x.label.startsWith('Earth–Moon'))!.value, /^1/);
  assert.match(km.find((x) => x.label.startsWith('Times around'))!.value, /^9\.59/);
  const sec = comparisons(1e9, 'seconds');
  assert.equal(sec[0].value, '31.7 years');
  assert.equal(formatBytes(3e9), '3 GB');
  assert.equal(comparisons(8.0453e9, 'count')[0].value.startsWith('1×') || comparisons(8.0453e9, 'count')[0].value.includes('everyone'), true);
});

test('derived density is population divided by area', () => {
  const india = c('in');
  near(india.density!, (1428.6e6) / 3_290_000);
  const monaco = c('mc');
  near(monaco.density!, 36500 / 2.02);
  assert.equal(formatMetric('population', 1428.6e6), '1.43B');
  assert.equal(formatMetric('gdp', null), 'No data');
});

test('compareCountries ranks and handles missing data', () => {
  const res = compareCountries([c('in'), c('cn'), c('us'), c('pk')], 'internetPct');
  const byId = Object.fromEntries(res.map((r) => [r.country.id, r]));
  assert.equal(byId['us'].rank, 1);
  assert.equal(byId['cn'].rank, 2);
  assert.equal(byId['in'].rank, 3);
  assert.equal(byId['pk'].value, null);
  assert.equal(byId['pk'].rank, null);
  near(byId['us'].shareOfMax!, 1);
});

test('difference and its sentence', () => {
  const d = difference(200, 100);
  assert.deepEqual(d, { ratio: 2, percent: 100, absolute: 100 });
  assert.deepEqual(difference(null, 5), { ratio: null, percent: null, absolute: null });
  assert.equal(difference(5, 0).ratio, null);
  assert.match(describeDifference('A', 'B', 'Population', d), /A is 2× higher than B on population \(\+100%\)/);
  assert.match(describeDifference('A', 'B', 'Population', difference(100, 100.1)), /practically equal/);
});

test('percentile: extremes and ties', () => {
  const key = 'population' as const;
  const top = [...countries].sort((a, b) => b.population! - a.population!)[0];
  assert.equal(percentileInDataset(top.population, key), 100);
  const lowest = [...countries].sort((a, b) => a.population! - b.population!)[0];
  assert.equal(percentileInDataset(lowest.population, key), 0);
  assert.equal(percentileInDataset(null, key), null);
  const r = radarData([c('us')], ['population', 'gdp']);
  assert.equal(r[0].values.length, 2);
});

test('simulation: multiplier scales totals and nothing else', () => {
  const r = simulateMultiplier(countries, 2);
  for (const row of r.rows) near(row.modified, row.original * 2);
  const before = r.rows.reduce((a, x) => a + x.original, 0);
  const after = r.rows.reduce((a, x) => a + x.modified, 0);
  near(after, before * 2);
});

test('simulation: equal density conserves people and equalises density', () => {
  const r = simulateEqualDensity(countries);
  const u = usable(countries);
  const areaById = new Map(u.map((x) => [x.id, x.area]));
  const before = r.rows.reduce((a, x) => a + x.original, 0);
  const after = r.rows.reduce((a, x) => a + x.modified, 0);
  near(after, before);
  const densities = r.rows.map((x) => x.modified / areaById.get(x.id)!);
  for (const d of densities) near(d, densities[0]);
});

test('simulation: equal area conserves area', () => {
  const r = simulateEqualArea(countries);
  const u = usable(countries);
  const totalArea = u.reduce((a, x) => a + x.area, 0);
  const equal = totalArea / u.length;
  for (const row of r.rows) {
    const country = c(row.id);
    near(row.modified, country.population! / equal);
  }
});

test('simulation: redistribute blends between today and equal shares', () => {
  const none = simulateRedistribute(countries, 0);
  for (const row of none.rows) near(row.modified, row.original);
  const all = simulateRedistribute(countries, 1);
  for (const row of all.rows) near(row.modified, all.rows[0].modified);
  const half = simulateRedistribute(countries, 0.5);
  near(half.rows.reduce((a, x) => a + x.modified, 0), half.rows.reduce((a, x) => a + x.original, 0));
  // out-of-range input is clamped, not trusted
  const clamped = simulateRedistribute(countries, 7);
  near(clamped.rows[0].modified, all.rows[0].modified);
});

test('simulation: whole world in Texas gives about 86 m² each', () => {
  const texas = referenceAreas.find((a) => a.id === 'texas')!;
  const r = simulateOneCity(texas);
  const m2 = r.facts.find((f) => f.label === 'Space per person')!.value;
  assert.match(m2, /^86\.\d m²$/);
  near(r.rows[0].modified, 8_045_300_000 / 695_662);
  for (const f of r.assumptions) assert.ok(f.length > 10);
});

test('every scenario states assumptions and a calculation', () => {
  const results = [
    simulateMultiplier(countries, 2), simulateEqualDensity(countries), simulateEqualArea(countries),
    simulateRedistribute(countries, 0.3), simulateOneCity(referenceAreas[0]),
  ];
  for (const r of results) {
    assert.ok(r.assumptions.length >= 2, r.scenarioId);
    assert.ok(r.calculation.length >= 1, r.scenarioId);
    assert.ok(r.headline.length > 10);
    for (const row of r.rows) assert.ok(Number.isFinite(row.modified) && Number.isFinite(row.original));
  }
});

test('empty pool does not crash multiplier or throw NaN rows', () => {
  const r = simulateMultiplier([], 2);
  assert.equal(r.rows.length, 0);
});

test('search: countries, aliases and accents', () => {
  const r = search('turkey');
  assert.equal(r.groups[0].kind, 'Country');
  assert.equal(r.groups[0].items[0].title, 'Türkiye');
  assert.equal(search('usa').groups[0].items[0].title, 'United States');
  assert.equal(resolveCountryId('UK'), 'gb');
  assert.equal(resolveCountryId('the united states'), 'us');
});

test('search: intents', () => {
  const i = detectIntent('India vs Japan')!;
  assert.equal(i.kind, 'compare');
  assert.equal(i.to, '/compare?c=in,jp&m=population');
  const n = detectIntent('What is one trillion?')!;
  assert.equal(n.kind, 'number');
  assert.equal(n.to, '/big-numbers?n=1000000000000');
  assert.equal(detectIntent('India vs Narnia'), null);
  assert.equal(detectIntent('population density'), null);
});

test('search: rankings, discoveries and empty queries', () => {
  const rec = search('largest');
  assert.ok(rec.groups.some((g) => g.kind === 'Record'));
  assert.ok(search('pacific').groups.some((g) => g.kind === 'Discovery'));
  assert.equal(search('').total, 0);
  assert.equal(search('zzzzqqq').total, 0);
});

test('records: derived rankings are sorted and scoped', () => {
  const cats = allRecordCategories();
  const largest = cats.find((x) => x.id === 'largest-countries')!;
  assert.equal(largest.entries[0].name, 'Russia');
  assert.equal(largest.entries.length, 10);
  assert.ok(largest.scopeNote);
  for (let i = 1; i < largest.entries.length; i++) assert.ok(largest.entries[i - 1].value >= largest.entries[i].value);
  const pop = cats.find((x) => x.id === 'most-populous')!;
  assert.deepEqual(pop.entries.slice(0, 2).map((e) => e.name), ['India', 'China']);
  const dense = cats.find((x) => x.id === 'densest')!;
  assert.equal(dense.entries[0].name, 'Monaco');
  const ids = cats.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, 'record ids are unique');
});
