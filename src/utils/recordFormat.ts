import type { RecordCategory } from '../types';
import { formatCompact, formatFull } from '../engines/statistics/format';

/** Short display value for a record row, e.g. "1.43B", "8,849", "0.44". */
export function formatRecordValue(cat: Pick<RecordCategory, 'unit'>, v: number): string {
  if (cat.unit === 'people') return formatCompact(v);
  if (cat.unit === 'people per km²') return formatFull(v, v < 10 ? 1 : 0);
  if (cat.unit === 'million km²') return formatFull(v, 2);
  return formatFull(v, v < 10 ? 2 : v < 100 ? 1 : 0);
}

/** Value plus unit, e.g. "8,848.86 m". */
export function formatRecordLong(cat: Pick<RecordCategory, 'unit'>, v: number): string {
  if (cat.unit === 'people') return `${formatFull(Math.round(v))} people`;
  return `${formatRecordValue(cat, v)} ${cat.unit}`;
}
