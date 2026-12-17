/** Days since the Unix epoch in the visitor's local calendar, so the "daily" pick changes at local midnight. */
export function localDayNumber(date: Date = new Date()): number {
  return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86_400_000);
}

/** Deterministic index for today's pick from a list of `length` items. */
export function dailyIndex(length: number, date: Date = new Date()): number {
  if (length <= 0) return 0;
  return localDayNumber(date) % length;
}
