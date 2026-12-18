import { describe, it, expect } from 'vitest';
import { suggestDriver, type DispatchAssignment } from './dispatch-utils';
import { needsBillingReview } from '../invoicing/billing-followup';

const now = Date.parse('2026-12-18T07:00:00Z');
const job = {
  id: '1',
  status: 'pending',
  scheduled_start: '2026-12-18T09:00:00Z',
  scheduled_end: '2026-12-18T10:00:00Z',
};
const drivers = [
  { id: 'a', full_name: 'Anna', is_available: true },
  { id: 'b', full_name: 'Bella', is_available: true },
];
const other = { ...job, id: '2', assigned_driver_id: 'a' };
const suggest = (jobs: DispatchAssignment[]) => suggestDriver(jobs, ['1'], drivers, now);
describe('Förarval', () => {
  it('väljer en markerad förare utan tidskrock', () => {
    expect(suggest([job, other])?.driver.id).toBe('b');
    expect(suggest([job, other, { ...other, id: '3', assigned_driver_id: 'b' }])).toBeNull();
  });
  it('prioriterar färre befintliga uppdrag och godtar angränsande tider', () => {
    const earlier = { ...other, scheduled_start: '2026-12-18T08:00:00Z', scheduled_end: job.scheduled_start };
    expect(suggest([job, earlier])?.driver.id).toBe('b');
    expect(suggestDriver([job, earlier], ['1'], drivers.slice(0, 1), now)?.planned).toBe(1);
  });
  it('avstår vid tomt, ändrat eller krockande urval', () => {
    expect(suggest([])).toBeNull();
    expect(suggest([{ ...job, status: 'cancelled' }])).toBeNull();
    expect(suggestDriver([job, other], ['1', '2'], drivers, now)).toBeNull();
  });
  it('avstår vid okänd tillgänglighet, saknade tider och passerat startdatum', () => {
    expect(
      suggestDriver(
        [job],
        ['1'],
        drivers.map((d) => ({ ...d, is_available: null })),
        now,
      ),
    ).toBeNull();
    expect(suggest([{ ...job, scheduled_end: null }])).toBeNull();
    expect(suggestDriver([job], ['1'], drivers, Date.parse(job.scheduled_end))).toBeNull();
    expect(suggest([job, { ...other, scheduled_end: null }])?.driver.id).toBe('b');
  });
  it('utesluter pågående uppdrag som saknar ett tillförlitligt slut', () => {
    const late = {
      ...other,
      status: 'active',
      scheduled_start: '2026-12-18T05:00:00Z',
      scheduled_end: '2026-12-18T06:00:00Z',
    };
    expect(suggest([job, late])?.driver.id).toBe('b');
  });
});
describe('Ofakturerade uppdrag', () => {
  const finished = { status: 'completed', invoiced: false, actual_stop: '2026-12-11T07:00:00Z' };
  it('fångar uppdrag efter sju hela dygn', () => {
    expect(needsBillingReview(finished, now)).toBe(true);
    expect(needsBillingReview(finished, now - 1)).toBe(false);
  });
  it.each([{ actual_stop: null }, { actual_stop: 'x' }, { status: 'active' }, { invoiced: true }])(
    'hoppar över %o',
    (change) => {
      expect(needsBillingReview({ ...finished, ...change }, now)).toBe(false);
    },
  );
});
