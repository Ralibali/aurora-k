import { describe, expect, it } from 'vitest';
import { computeSalary, workedHours } from '@/lib/salary-calculation';
import { formatHours, reportJobs, reportPeriod, reviewTime } from './report-period';

const today = new Date('2026-12-15T10:00:00Z');
const week = reportPeriod('week', 0, today);
const job = {
  status: 'completed', assigned_driver_id: 'driver',
  scheduled_start: '2026-11-25T10:00:00Z',
  actual_start: '2026-12-15T08:30:00Z',
  actual_stop: '2026-12-15T10:00:00Z',
};

describe('Svenska tidrapporter', () => {
  it('visar svenska veckor och månadsnamn med måndag som veckostart', () => {
    expect(week).toMatchObject({ start: '2026-12-14', end: '2026-12-20' });
    expect(week.label).toMatch(/^Vecka 51, 14 dec.*20 dec.*2026$/);
    expect(reportPeriod('month', 1, today).label).toBe('Januari 2027');
    expect(reportPeriod('month', 0, new Date('2026-12-31T23:10:00Z')).start).toBe('2027-01-01');
  });

  it('räknar slutförda körningar från verklig start i svensk tid även om planeringen låg i en annan månad', () => {
    const monday = { ...job, actual_start: '2026-12-13T23:15:00Z', actual_stop: '2026-12-14T01:15:00Z' };
    const nextWeek = { ...job, actual_start: '2026-12-20T23:00:00Z', actual_stop: '2026-12-21T01:00:00Z' };
    const { timed } = reportJobs([job, monday, nextWeek, { ...job, status: 'active' }], week);
    expect(timed).toEqual([monday, job]);
    expect(workedHours(timed)).toBe(3.5);
    expect(formatHours(workedHours(timed))).toBe('3,5 h');
    const salary = computeSalary(timed, [{ id: 'driver', full_name: 'Förare' }],
      [{ driver_id: 'driver', compensation_type: 'hourly', hourly_rate: 200 }], [], [], 'week');
    expect(salary.totalGross).toBe(700);
  });

  it('särredovisar uppskattad stopptid och undviker att använda den i löneunderlag', () => {
    const missingStop = { ...job, actual_stop: null };
    const missingStart = { ...job, actual_start: null };
    const invalid = { ...job, actual_stop: '2026-12-15T07:30:00Z' };
    const { timed, incomplete } = reportJobs([missingStop, missingStart, invalid], week);
    expect(timed).toEqual([]);
    expect(incomplete).toEqual([missingStop, missingStart, invalid]);
    expect(reviewTime(missingStop, job.actual_stop)).toBe('Uppskattad tid från körstart till Klar: 1,5 h');
    expect(reviewTime(missingStop)).toBe('Stopptid saknas');
    expect(reviewTime(missingStart, job.actual_stop)).toBe('Körstart saknas');
    expect(reviewTime(invalid, job.actual_stop)).toBe('Kontrollera start och stopp');
    expect(workedHours(incomplete)).toBe(0);
  });

  it('visar korta körningar utan att avrunda dem till noll', () => {
    expect(formatHours(1 / 3600)).toBe('under 1 min');
    expect(formatHours(2 / 60)).toBe('2 min');
  });
});
