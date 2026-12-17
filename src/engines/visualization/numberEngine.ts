/**
 * Reusable "number engine": parses what a person types, decides how to draw it,
 * and translates it into things people can picture. Pure functions only.
 */
import { world } from '../../data';
import { formatCompact, formatDuration, formatFull, formatPercent, roundSig } from '../statistics/format';

export type UnitId = 'count' | 'seconds' | 'km' | 'km2' | 'bytes';

export const units: { id: UnitId; label: string; noun: string }[] = [
  { id: 'count', label: 'Things (people, coins, grains…)', noun: 'items' },
  { id: 'seconds', label: 'Seconds', noun: 'seconds' },
  { id: 'km', label: 'Kilometres', noun: 'km' },
  { id: 'km2', label: 'Square kilometres', noun: 'km²' },
  { id: 'bytes', label: 'Bytes of data', noun: 'bytes' },
];

export function isUnitId(v: string | null | undefined): v is UnitId {
  return units.some((u) => u.id === v);
}

const SCALE_WORDS: Record<string, number> = {
  thousand: 1e3, k: 1e3,
  million: 1e6, mn: 1e6, mm: 1e6, m: 1e6,
  billion: 1e9, bn: 1e9, b: 1e9,
  trillion: 1e12, tn: 1e12, t: 1e12,
  quadrillion: 1e15,
};
const SMALL_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, twenty: 20, fifty: 50, hundred: 100,
};
const PLAIN = /^[+]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/;

/**
 * Parses "1,000,000", "1e9", "2.5 billion", "one trillion", "3m", "trillion".
 * Returns null for anything that is not a positive, finite number.
 */
export function parseNumber(input: string): number | null {
  let s = input.trim().toLowerCase().replace(/[,_]/g, '').replace(/\s+/g, ' ');
  s = s.replace(/^(what is|what's|how big is|how much is|show me|visualize|visualise)\s+/, '').replace(/[?!.]+$/, '').trim();
  if (!s) return null;
  if (PLAIN.test(s)) return finite(Number(s));

  const m = s.match(/^(.*?)\s*([a-z]+)$/);
  if (!m) return null;
  const [, prefix, word] = m;
  const scale = SCALE_WORDS[word];
  if (scale === undefined) return null;
  if (prefix === '') return word.length === 1 && word !== 'k' ? null : scale; // bare "m"/"b"/"t" is ambiguous
  if (PLAIN.test(prefix)) return finite(Number(prefix) * scale);
  const small = SMALL_WORDS[prefix];
  return small === undefined ? null : finite(small * scale);
}

function finite(n: number): number | null {
  return Number.isFinite(n) && n > 0 ? n : null;
}

export interface DotGrid {
  /** Number of cells in the grid. */
  cells: number;
  /** How many real items each cell stands for (1 when the number fits). */
  perCell: number;
  /** Cells to paint. */
  filled: number;
  exact: boolean;
}

/** Decides how to draw `n` on a fixed grid so it never needs millions of DOM nodes. */
export function dotGrid(n: number, cells = 10_000): DotGrid {
  if (n <= cells) return { cells, perCell: 1, filled: Math.max(0, Math.floor(n)), exact: Number.isInteger(n) };
  return { cells, perCell: n / cells, filled: cells, exact: false };
}

/** million / billion / trillion ladder in seconds, the classic way to feel the gaps. */
export function secondsLadder(): { name: string; n: number; duration: string }[] {
  return [
    { name: 'One million', n: 1e6, duration: formatDuration(1e6) },
    { name: 'One billion', n: 1e9, duration: formatDuration(1e9) },
    { name: 'One trillion', n: 1e12, duration: formatDuration(1e12) },
  ];
}

export interface Comparison {
  label: string;
  value: string;
  detail?: string;
}

const WORLD_POP = world.populationMillions * 1e6;
const SECONDS_PER_YEAR = 31_556_952;

export function formatBytes(b: number): string {
  const steps: [number, string][] = [[1e18, 'EB'], [1e15, 'PB'], [1e12, 'TB'], [1e9, 'GB'], [1e6, 'MB'], [1e3, 'KB']];
  for (const [size, name] of steps) if (b >= size) return `${roundSig(b / size, 3)} ${name}`;
  return `${formatFull(b)} bytes`;
}

function times(n: number): string {
  if (n >= 1e6) return `${formatCompact(n)}×`;
  if (n >= 100) return `${formatFull(Math.round(n))}×`;
  return `${roundSig(n, 3)}×`;
}

/** Translates `n` of the given unit into familiar comparisons. Assumptions are stated in `detail`. */
export function comparisons(n: number, unit: UnitId): Comparison[] {
  switch (unit) {
    case 'count': {
      const share = n / WORLD_POP;
      const paperKm = n * 0.0001 / 1000; // 0.1 mm per sheet, converted to km
      return [
        {
          label: 'Compared with the world’s population',
          value: share >= 1 ? `${times(share)} everyone alive` : formatPercent(share * 100, share < 0.01 ? 4 : 2) + ' of humanity',
          detail: `World population: ${formatFull(world.populationMillions, 1)} million (UN, 2023).`,
        },
        { label: 'Counting one per second, non-stop', value: formatDuration(n), detail: 'No sleep, no breaks.' },
        {
          label: 'Stacked as sheets of paper',
          value: `${paperKm >= 1 ? formatCompact(paperKm) + ' km' : formatFull(paperKm * 1000, 1) + ' m'} tall`,
          detail: `Assumes 0.1 mm per sheet. Mount Everest is 8.85 km, so that is ${times(paperKm / 8.849)} Everest.`,
        },
      ];
    }
    case 'seconds':
      return [
        { label: 'As a duration', value: formatDuration(n) },
        { label: 'In 80-year lifetimes', value: `${roundSig(n / (80 * SECONDS_PER_YEAR), 3)}`, detail: 'Using a 365.2425-day year.' },
        {
          label: 'Share of the age of the universe',
          value: n / world.ageOfUniverseSeconds >= 1e-6 ? formatPercent((n / world.ageOfUniverseSeconds) * 100, 4) : '< 0.0001%',
          detail: 'About 13.8 billion years, a rounded scientific estimate.',
        },
      ];
    case 'km':
      return [
        { label: 'Times around Earth’s equator', value: times(n / world.earthEquatorialCircumferenceKm), detail: '40,075 km per lap.' },
        { label: 'Earth–Moon distances', value: times(n / world.moonDistanceKm), detail: 'Average distance 384,400 km.' },
        { label: 'In astronomical units (Earth–Sun)', value: `${roundSig(n / world.sunDistanceKm, 3)} AU`, detail: '1 AU ≈ 149.6 million km.' },
        { label: 'Light travel time', value: formatDuration(n / world.speedOfLightKmPerS), detail: 'Light moves about 299,792 km per second.' },
        { label: 'Flying in a jet at 900 km/h', value: formatDuration((n / 900) * 3600), detail: 'A typical airliner cruise speed.' },
      ];
    case 'km2': {
      return [
        { label: 'Vatican Cities', value: times(n / 0.44), detail: 'Vatican City is 0.44 km².' },
        { label: 'Texases', value: times(n / 695_662), detail: 'Texas is about 695,662 km².' },
        { label: 'Share of Earth’s land', value: formatPercent((n / world.landAreaKm2) * 100, 2), detail: 'About 148.94 million km² of land.' },
        { label: 'Share of Earth’s whole surface', value: formatPercent((n / world.surfaceAreaKm2) * 100, 2), detail: 'About 510.07 million km² in total.' },
      ];
    }
    case 'bytes':
      return [
        { label: 'As a storage size', value: formatBytes(n), detail: 'Decimal units: 1 KB = 1,000 bytes.' },
        { label: 'Phone photos', value: times(n / 3e6), detail: 'Assumes 3 MB per photo.' },
        { label: 'Songs', value: times(n / 3e6), detail: 'Assumes a 3-minute compressed song of about 3 MB.' },
        { label: 'Hours of HD video', value: times(n / 3e9), detail: 'Assumes about 3 GB per hour.' },
      ];
  }
}
