import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { allDatasetMeta, countryRows, discoveries, world, recordCategories, planets } from '../src/data';
import { modules } from '../src/data/modules';
import { getCountry } from '../src/engines/comparison/metrics';

const near = (a: number, b: number, relTol: number) => assert.ok(Math.abs(a - b) <= relTol * Math.abs(b), `${a} !≈ ${b} (±${relTol * 100}%)`);

test('every dataset has complete provenance', () => {
  const required = ['id', 'name', 'description', 'sourceName', 'sourceUrl', 'license', 'dataYear', 'unit', 'methodology', 'missingValueHandling', 'status'] as const;
  for (const m of allDatasetMeta) {
    for (const k of required) assert.ok(m[k] !== undefined && m[k] !== '', `${m.id} is missing ${k}`);
    assert.match(m.sourceUrl, /^https:\/\//, `${m.id} url`);
    assert.ok('lastVerified' in m, `${m.id} lastVerified field`);
    assert.ok(m.status === 'provisional' || m.status === 'verified');
    // A dataset may only claim 'verified' if someone recorded when it was checked.
    if (m.status === 'verified') assert.ok(m.lastVerified, `${m.id} is verified but has no lastVerified date`);
  }
});

test('country rows are sane', () => {
  const ids = new Set<string>();
  for (const r of countryRows) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`);
    ids.add(r.id);
    assert.ok(r.population != null && r.population > 0, `${r.id} population`);
    assert.ok(r.area != null && r.area > 0, `${r.id} area`);
    for (const p of [r.urbanPct, r.internetPct]) if (p != null) assert.ok(p >= 0 && p <= 100, `${r.id} percentage`);
    assert.ok(r.lat >= -90 && r.lat <= 90 && r.lng >= -180 && r.lng <= 180, `${r.id} coordinates`);
    if (r.gdp != null) assert.ok(r.gdp > 0);
  }
  // Big, well-known anchors: catches a typo of a few orders of magnitude.
  near(getCountry('in')!.population!, 1.4286e9, 0.01);
  near(getCountry('us')!.area!, 9.83e6, 0.02);
  near(getCountry('ru')!.area!, 1.71e7, 0.02);
});

test('world population is consistent with the country rows', () => {
  const total = countryRows.reduce((a, r) => a + (r.population ?? 0), 0);
  assert.ok(total < world.populationMillions, 'the bundled countries are a subset of the world');
  assert.ok(total / world.populationMillions > 0.5, 'the subset still covers most people');
  near(world.landAreaKm2 + world.waterAreaKm2, world.surfaceAreaKm2, 0.001);
});

test('discoveries are well-formed and their links point at real things', () => {
  const ids = new Set(discoveries.map((d) => d.id));
  assert.equal(ids.size, discoveries.length, 'unique ids');
  const records = new Set(['largest-countries', 'most-populous', 'densest', ...recordCategories.map((r) => r.id)]);
  const validPaths = new Set(modules.map((m) => m.path));
  for (const d of discoveries) {
    assert.ok(d.headline && d.summary && d.value && d.valueLabel, d.id);
    assert.match(d.source.url, /^https:\/\//, d.id);
    for (const rel of d.related) assert.ok(ids.has(rel), `${d.id} relates to missing ${rel}`);
    const [path, qs] = d.cta.to.split('?');
    assert.ok(validPaths.has(path), `${d.id} cta path ${path}`);
    const params = new URLSearchParams(qs ?? '');
    if (path === '/records') assert.ok(records.has(params.get('c') ?? ''), `${d.id} cta record`);
    if (path === '/compare') for (const cid of (params.get('c') ?? '').split(',')) assert.ok(getCountry(cid), `${d.id} cta country ${cid}`);
    if (d.visual.type === 'bars') for (const it of d.visual.items) assert.ok(it.value > 0);
  }
});

test('derived discovery claims still hold against the data', () => {
  const d = (id: string) => discoveries.find((x) => x.id === id)!;
  // Monaco vs Mongolia: "about 8,300 times"
  const ratio = getCountry('mc')!.density! / getCountry('mn')!.density!;
  assert.ok(ratio > 8200 && ratio < 8400, `ratio ${ratio}`);
  assert.ok(d('monaco-vs-mongolia-density').headline.includes('8,300'));
  // India + China share: "about 35%"
  const share = (getCountry('in')!.population! + getCountry('cn')!.population!) / (world.populationMillions * 1e6);
  assert.ok(share > 0.345 && share < 0.36, `share ${share}`);
  // Pluto surface vs Russia: Pluto is larger by roughly 4%
  const plutoR = 1188.3;
  const pluto = 4 * Math.PI * plutoR * plutoR;
  assert.ok(pluto > getCountry('ru')!.area!);
  near(pluto / getCountry('ru')!.area!, 1.04, 0.01);
  // Pacific is bigger than all land and is about 32% of the surface
  const pac = recordCategories.find((r) => r.id === 'oceans')!.entries[0].value * 1e6;
  assert.ok(pac > world.landAreaKm2);
  near(pac / world.surfaceAreaKm2, 0.324, 0.01);
  // Moon distance is about 9.6 Earth circumferences
  near(world.moonDistanceKm / world.earthEquatorialCircumferenceKm, 9.6, 0.01);
  // Light needs about 499 s from the Sun
  near(world.sunDistanceKm / world.speedOfLightKmPerS, 499, 0.001);
  // Whole world in Texas: ~86 m² each, ~11,565 per km²
  near((695_662 * 1e6) / (world.populationMillions * 1e6), 86.5, 0.01);
  near((world.populationMillions * 1e6) / 695_662, 11565, 0.001);
  // Vatican vs Central Park: nearly 8×
  near(3.41 / 0.44, 7.75, 0.01);
  // Greenland vs New Guinea ≈ 2.7×
  const isl = recordCategories.find((r) => r.id === 'islands')!.entries;
  near(isl[0].value / isl[1].value, 2.71, 0.01);
  // Challenger Deep is deeper than Everest is tall
  const mtn = recordCategories.find((r) => r.id === 'mountains')!.entries[0].value;
  assert.ok(10900 > mtn);
});

test('record categories are sorted descending and have definitions', () => {
  for (const r of recordCategories) {
    assert.ok(r.definitionNote.length > 20, r.id);
    assert.match(r.source.url, /^https:\/\//);
    const asc = r.id === 'smallest-countries';
    for (let i = 1; i < r.entries.length; i++) {
      assert.ok(asc ? r.entries[i - 1].value <= r.entries[i].value : r.entries[i - 1].value >= r.entries[i].value, `${r.id} order at ${i}`);
    }
  }
});

test('planet table is complete', () => {
  assert.equal(planets.length, 8);
  near(planets.find((p) => p.id === 'earth')!.gravityMs2, 9.8, 0.01);
});

test('module paths are unique and every live module has a route entry', () => {
  const paths = modules.map((m) => m.path);
  assert.equal(new Set(paths).size, paths.length);
  const meta = JSON.parse(readFileSync(new URL('../src/router/routes.meta.json', import.meta.url), 'utf8')) as { path: string }[];
  const metaPaths = new Set(meta.map((m) => m.path));
  for (const m of modules) assert.ok(metaPaths.has(m.path), `routes.meta.json is missing ${m.path}`);
});
