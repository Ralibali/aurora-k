import { addMonths, addWeeks, endOfMonth, endOfWeek, format, getISOWeek, startOfMonth, startOfWeek } from 'date-fns';
import { sv } from 'date-fns/locale';
import { getStockholmDateKey, sentenceCaseDateLabel } from '@/features/dispatch/dispatch-utils';
import type { SalaryPeriodMode } from '@/lib/salary-calculation';

type Job = {
  status: string;
  scheduled_start: string;
  actual_start: string | null;
  actual_stop: string | null;
};

/** Use Swedish calendar days even on a device with a different locale or zone. */
export function reportPeriod(mode: SalaryPeriodMode, offset = 0, today = new Date()) {
  const localDay = new Date(`${getStockholmDateKey(today)}T12:00:00`);
  const date = mode === 'week' ? addWeeks(localDay, offset) : addMonths(localDay, offset);
  const start = mode === 'week' ? startOfWeek(date, { weekStartsOn: 1 }) : startOfMonth(date);
  const end = mode === 'week' ? endOfWeek(date, { weekStartsOn: 1 }) : endOfMonth(date);
  const label = mode === 'week'
    ? `Vecka ${getISOWeek(start)}, ${format(start, 'd MMM', { locale: sv })}–${format(end, 'd MMM yyyy', { locale: sv })}`
    : sentenceCaseDateLabel(format(date, 'MMMM yyyy', { locale: sv }));
  return { start: format(start, 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd'), label };
}

export function reportJobs<T extends Job>(jobs: T[], period: { start: string; end: string }) {
  const timed: T[] = [];
  const incomplete: T[] = [];
  for (const job of jobs) {
    if (job.status !== 'completed') continue;
    const start = job.actual_start && getStockholmDateKey(job.actual_start);
    // Fallback dates only locate a missing-time warning, never supply hours.
    const day = start || (job.actual_stop && getStockholmDateKey(job.actual_stop)) || getStockholmDateKey(job.scheduled_start);
    if (day < period.start || day > period.end) continue;
    if (start && job.actual_stop && Date.parse(job.actual_stop) > Date.parse(job.actual_start!)) timed.push(job);
    else incomplete.push(job);
  }
  timed.sort((a, b) => Date.parse(a.actual_start!) - Date.parse(b.actual_start!));
  return { timed, incomplete };
}

/** A status log captures the time someone clicked Klar, not a payroll stop. */
export function reviewTime(job: Job, loggedCompletion?: string) {
  if (!job.actual_start || !Number.isFinite(Date.parse(job.actual_start))) return 'Körstart saknas';
  if (job.actual_stop) return 'Kontrollera start och stopp';
  if (!loggedCompletion) return 'Stopptid saknas';
  const elapsed = Date.parse(loggedCompletion) - Date.parse(job.actual_start);
  if (!(elapsed > 0)) return 'Kontrollera start och sluttid';
  return `Uppskattad tid från körstart till Klar: ${formatHours(elapsed / 3_600_000)}`;
}

export function formatHours(hours: number) {
  if (hours > 0 && hours < 1 / 60) return 'under 1 min';
  if (hours > 0 && hours < 1) return `${Math.floor(hours * 60)} min`;
  return `${hours.toLocaleString('sv-SE', { maximumFractionDigits: 2 })} h`;
}

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short', year: 'numeric',
});

export const reportDate = (date: string) => dateFormatter.format(new Date(date));
