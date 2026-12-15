import { describe, expect, it } from 'vitest';
import { buildPaxml } from './paxml-export';
import { calculateObBreakdown, calculatePerDiem } from './salary-calculation';

const assignment = (actual_start: string, actual_stop: string) => ({ actual_start, actual_stop, assigned_driver_id: 'a' });
const perDiemRates = [{ active: true, min_hours: 3, amount: 100 }, { active: true, min_hours: 8, amount: 250 }];
const xml = (assignments: ReturnType<typeof assignment>[]) => buildPaxml({
  assignments, periodStart: new Date(2026, 11, 1), periodEnd: new Date(2026, 11, 31),
  drivers: [{ id: 'a', full_name: 'Förare' }], compensations: [], obRates: [], perDiemRates,
});

describe('Tidrapport och löneexport', () => {
  it('ger en gemensam traktamentesnivå för flera körningar samma dag i PAXml och rapport', () => {
    const jobs = [assignment('2026-12-15T07:00Z', '2026-12-15T11:00Z'), assignment('2026-12-15T12:00Z', '2026-12-15T16:00Z')];
    expect(calculatePerDiem(jobs, perDiemRates)).toBe(250);
    const output = xml(jobs);
    expect(output.match(/<salarycode>TRAKT<\/salarycode>/g)).toHaveLength(1);
    expect(output).toContain('<price>250.00</price>');
  });

  it('fördelar nattkörningar på respektive svensk kalenderdag', () => {
    const jobs = [assignment('2026-12-15T20:00Z', '2026-12-16T02:00Z')];
    expect(calculatePerDiem(jobs, perDiemRates)).toBe(200);
    const output = xml(jobs);
    expect(output.match(/<price>100.00<\/price>/g)).toHaveLength(2);
    expect(output).toContain('<date>2026-12-15</date>');
    expect(output).toContain('<date>2026-12-16</date>');
  });

  it('räknar den upprepade timmen vid vintertid två gånger och hoppar över den vid sommartid', () => {
    const rates = [{ active: true, start_time: '02:00', end_time: '03:00', rate_per_hour: 60, applies_to_sundays: true, applies_to_weekdays: false, applies_to_saturdays: false }];
    expect(calculateObBreakdown([assignment('2026-10-24T23:30Z', '2026-10-25T02:30Z')], rates)).toEqual({ hours: 2, amount: 120 });
    expect(calculateObBreakdown([assignment('2026-03-28T23:30Z', '2026-03-29T02:30Z')], rates)).toEqual({ hours: 0, amount: 0 });
  });
});
