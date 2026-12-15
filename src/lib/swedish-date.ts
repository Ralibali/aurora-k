import { formatStockholmTime, getStockholmDateKey } from '@/features/dispatch/dispatch-utils';

/** Validate calendar dates without Date's overflow and two-digit year coercions. */
export function isSwedishDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isSwedishTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/** Resolve Swedish wall time without consulting the browser's timezone.
 * CET and CEST are both checked by round trip. A skipped spring hour
 * fails validation; in the repeated autumn hour the first occurrence wins.
 */
export function stockholmIso(date: string, time: string): string | null {
  if (!isSwedishDate(date) || !isSwedishTime(time)) return null;
  const wall = Date.parse(`${date}T${time}:00Z`);
  for (const offset of [2, 1]) {
    const instant = new Date(wall - offset * 3_600_000);
    if (getStockholmDateKey(instant) === date && formatStockholmTime(instant) === time) return instant.toISOString();
  }
  return null;
}

export function stockholmDateTimeIso(value: string) {
  if (value.length !== 16 || value[10] !== 'T') return null;
  return stockholmIso(value.slice(0, 10), value.slice(11));
}

export function isSwedishDateTime(value: string) {
  return stockholmDateTimeIso(value) !== null;
}

export function stockholmInputValue(instant: string) {
  const day = getStockholmDateKey(instant);
  return day ? day + 'T' + formatStockholmTime(instant) : '';
}
