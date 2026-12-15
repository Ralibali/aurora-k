import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createManually, legacyConflict, occurrences } from './manual-generation';

const mocks = vi.hoisted(() => ({ series: vi.fn(), existing: vi.fn(), insert: vi.fn(), filter: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: () => ({
    select: () => {
      const query = {
        eq: (key: string, value: string) => { mocks.filter(key, value); return query; },
        maybeSingle: mocks.series, in: mocks.existing,
      };
      return query;
    },
    insert: mocks.insert,
  }),
} }));
const now = new Date('2026-12-14T23:10:00Z');
const series = {
  id: 'a', company_id: 'our', active: true, updated_at: 'revision', created_at: 'date',
  customer_id: 'c', customer: { id: 'c', company_id: 'our' },
  assigned_driver_id: 'd', driver: { id: 'd', company_id: 'our', role: 'driver' },
  vehicle_id: null, vehicle: null, address: 'Test', title: 'Runda', instructions: null,
  scheduled_time: '13:45:00', duration_minutes: 60, priority: 'normal', weekdays: [2],
  frequency: 'daily', day_of_month: null, start_date: '2026-12-15', end_date: '2026-12-17',
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.series.mockResolvedValue({ data: series });
  mocks.existing.mockResolvedValue({ data: [{ series_date: '2026-12-16' }] });
  mocks.insert.mockReturnValue({ select: async () => ({ data: [{ id: '1' }, { id: '2' }] }) });
});

describe('explicit manual generation', () => {
  it('only accepts the legacy conflict after a server error', () => {
    const body = { error: 'there is no unique or exclusion constraint matching the ON CONFLICT specification' };
    expect(legacyConflict(500, body)).toBe(true);
    expect(legacyConflict(403, body)).toBe(false);
    expect(legacyConflict(500, { error: 'timeout' })).toBe(false);
    expect(legacyConflict(500, null)).toBe(false);
  });
  it('uses the Swedish date, weekly days, a 14-day window and end-of-month clamping', () => {
    const weekly = occurrences({ ...series, end_date: null, frequency: 'weekly' }, now);
    expect(weekly.map(j => j.series_date)).toEqual(['2026-12-15', '2026-12-22']);
    const monthly = occurrences({ ...series, frequency: 'monthly', day_of_month: 31, end_date: null }, new Date('2027-02-25'));
    expect(monthly.map(j => j.series_date)).toEqual(['2027-02-28']);
  });
  it('sends one atomic batch only for missing dates and keeps the original series identity', async () => {
    expect(await createManually(series, now)).toEqual({ message: '2 uppdrag skapades manuellt.' });
    expect(mocks.filter).toHaveBeenCalledWith('updated_at', 'revision');
    expect(mocks.filter).toHaveBeenCalledWith('company_id', 'our');
    expect(mocks.filter).toHaveBeenCalledWith('series_id', 'a');
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.insert.mock.calls[0][0]).toMatchObject([
      { series_id: 'a', series_date: '2026-12-15', scheduled_start: '2026-12-15T12:45:00.000Z', scheduled_end: '2026-12-15T13:45:00.000Z' },
      { series_id: 'a', series_date: '2026-12-17', company_id: 'our' },
    ]);
  });
  it.each([{ active: false }, { updated_at: 'changed' }, { company_id: 'other' },
    { driver: null }, { customer: { id: 'c', company_id: 'other' } }, { vehicle_id: 'v', vehicle: null }])(
    'blocks missing or changed references %j', async patch => {
      mocks.series.mockResolvedValue({ data: { ...series, ...patch } });
      expect((await createManually(series, now)).error).toBeTruthy();
      expect(mocks.insert).not.toHaveBeenCalled();
    },
  );
  it('does not insert if the duplicate lookup fails or all jobs already exist', async () => {
    mocks.existing.mockResolvedValueOnce({ error: { code: '42501' } });
    expect((await createManually(series, now)).error).toBeTruthy();
    mocks.existing.mockResolvedValueOnce({ data: occurrences(series, now) });
    expect((await createManually(series, now)).message).toContain('finns redan');
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it('never retries an insert after a conflict with another writer', async () => {
    mocks.insert.mockReturnValue({ select: async () => ({ error: { code: '23505' } }) });
    expect((await createManually(series, now)).error).toContain('hann före');
    expect(mocks.insert).toHaveBeenCalledTimes(1);
  });
});
