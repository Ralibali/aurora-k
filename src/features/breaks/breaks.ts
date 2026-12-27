import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';

export type DriverBreak = { id: string; driver_id: string; started_at: string; ended_at: string | null };

export const breakMinutes = (rest: DriverBreak) => rest.ended_at
  ? Math.floor((Date.parse(rest.ended_at) - Date.parse(rest.started_at)) / 60_000) : 0;

/** Turns a Swedish clock time into a moment, also when the phone is set to another zone. */
export function stockholmMoment(date: string, time: string): Date {
  const utc = new Date(`${date}T${time}:00Z`);
  const shown = new Date(utc.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }).replace(' ', 'T') + 'Z');
  return new Date(utc.getTime() * 2 - shown.getTime());
}

type Day = { driverId: string; date: string; start: string; stop: string };

/**
 * Gives every break to one row in the report. A break after midnight belongs to the
 * shift it was taken in, otherwise to the calendar day.
 */
export function breaksByDay(breaks: DriverBreak[], days: Map<string, Day>) {
  const result = new Map<string, DriverBreak[]>();
  for (const rest of breaks) {
    const at = Date.parse(rest.started_at);
    const own = [...days].filter(([, day]) => day.driverId === rest.driver_id);
    const match = own.find(([, day]) => at >= Date.parse(day.start) && at <= Date.parse(day.stop))
      ?? own.find(([, day]) => day.date === getStockholmDateKey(rest.started_at));
    if (match) result.set(match[0], [...(result.get(match[0]) ?? []), rest]);
  }
  return result;
}
