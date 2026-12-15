import { describe, expect, it } from 'vitest';
import { canReschedule, formatPlan, moveEnd, planInstant } from './reschedule';
import { stockholmIso } from '@/lib/swedish-date';

const job = {
  id: 'one',
  status: 'pending',
  scheduled_start: '2026-03-28T07:30:00Z',
  scheduled_end: '2026-03-28T09:30:00Z',
};

describe('reschedule in Swedish local time', () => {
  it('accepts planned items only, never started, finished or invoiced work', () => {
    expect(canReschedule(job)).toBe(true);
    expect(canReschedule({ ...job, status: 'unassigned' })).toBe(true);
    for (const status of ['completed', 'active', 'cancelled']) {
      expect(canReschedule({ ...job, status })).toBe(false);
    }
    expect(canReschedule({ ...job, actual_start: job.scheduled_start })).toBe(false);
    expect(canReschedule({ ...job, actual_stop: job.scheduled_end })).toBe(false);
    expect(canReschedule({ ...job, invoiced: true })).toBe(false);
  });

  it('rejects invalid years, dates, times and missing spring hour', () => {
    expect(stockholmIso('202609-12-15', '08:00')).toBeNull();
    expect(stockholmIso('2026-02-29', '08:00')).toBeNull();
    expect(stockholmIso('2026-02-28', '24:00')).toBeNull();
    expect(stockholmIso('2026-03-29', '02:30')).toBeNull();
    expect(stockholmIso('2026-03-29', '03:30')).toBe('2026-03-29T01:30:00.000Z');
  });

  it('keeps elapsed time and Swedish start across spring DST and overnight', () => {
    const start = stockholmIso('2026-03-29', '08:30');
    expect(start).toBe('2026-03-29T06:30:00.000Z');
    expect(moveEnd(job, start)).toBe('2026-03-29T08:30:00.000Z');
    expect(moveEnd({ ...job, scheduled_end: null }, start)).toBeNull();
    const night = stockholmIso('2026-12-31', '23:30');
    expect(formatPlan({ scheduled_start: night, scheduled_end: moveEnd(job, night) })).toBe('2026-12-31 23:30 – 2027-01-01 01:30');
  });

  it('preserves an existing second autumn hour, including seconds, on driver edits', () => {
    const repeated = '2026-10-25T01:30:14Z';
    expect(stockholmIso('2026-10-25', '02:30')).toBe('2026-10-25T00:30:00.000Z');
    expect(planInstant('2026-10-25', '02:30', repeated)).toBe(repeated);
  });
});
